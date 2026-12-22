"use server";

import { and, count, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AI_LIMIT_MESSAGE } from "@/lib/ai-limit";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { resetDemoData } from "@/lib/demo-data";
import { saveFeedback } from "@/lib/feedback";
import { CATEGORIES, isCategory, MAX_PERSON_PHOTOS, type Category } from "@/lib/fashion";
import { clip, isRatingReason, type ClientContext } from "@/lib/feedback-format";
import { getOwnedJob, retryJob, startJob } from "@/lib/jobs";
import { aiUsage, favorites, feedback, garments, monthlyUsage, personPhotos, resultRatings, tryonJobs } from "@/lib/schema";
import { deleteObject, deletePrefix, downloadUrl, newKey, uploadUrl } from "@/lib/storage";
import { takeFeedbackSlot } from "@/lib/feedback-limit";

// Server actions. Každá ověří přihlášení a vlastnictví (náhrada RLS); cizí záznam = „nenalezeno“.

/** Presigned URL pro nahrání fotky přímo z prohlížeče do privátního bucketu. */
export async function prepareUpload(folder: "person" | "garments") {
  const user = await requireUser();
  const key = newKey(user.id, folder);
  return { key, url: await uploadUrl(key, "image/jpeg") };
}

function ownKey(userId: string, key: string, folder: string) {
  if (!key.startsWith(`${userId}/${folder}/`)) throw new Error("Neplatný soubor");
  return key;
}

// --- Moje postava ---

export async function addPersonPhoto(key: string) {
  const user = await requireUser();
  const [{ n }] = await db().select({ n: count() }).from(personPhotos).where(eq(personPhotos.userId, user.id));
  if (n >= MAX_PERSON_PHOTOS) throw new Error(`Nejvýš ${MAX_PERSON_PHOTOS} fotky`);
  await db()
    .insert(personPhotos)
    .values({ userId: user.id, storagePath: ownKey(user.id, key, "person"), active: n === 0 });
  revalidatePath("/postava");
}

export async function setActivePhoto(id: string) {
  const user = await requireUser();
  await db()
    .update(personPhotos)
    .set({ active: sql`${personPhotos.id} = ${id}` })
    .where(eq(personPhotos.userId, user.id));
  revalidatePath("/postava");
}

export async function deletePersonPhoto(id: string) {
  const user = await requireUser();
  const [photo] = await db()
    .delete(personPhotos)
    .where(and(eq(personPhotos.id, id), eq(personPhotos.userId, user.id)))
    .returning();
  if (!photo) return;
  await deleteObject(photo.storagePath);
  if (photo.active) {
    const [next] = await db().select().from(personPhotos).where(eq(personPhotos.userId, user.id)).limit(1);
    if (next) await db().update(personPhotos).set({ active: true }).where(eq(personPhotos.id, next.id));
  }
  revalidatePath("/postava");
}

// --- Šatník ---

export async function addGarment(key: string, form: FormData) {
  const user = await requireUser();
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const category = text("category");
  if (!isCategory(category)) throw new Error("Neznámá kategorie");
  await db()
    .insert(garments)
    .values({
      userId: user.id,
      category,
      name: text("name") || "Bez názvu",
      note: text("note") || null,
      shopUrl: text("shop_url") || null,
      storagePath: ownKey(user.id, key, "garments"),
    });
  revalidatePath("/satnik");
}

export async function deleteGarment(id: string) {
  const user = await requireUser();
  const [garment] = await db()
    .delete(garments)
    .where(and(eq(garments.id, id), eq(garments.userId, user.id)))
    .returning();
  if (garment) await deleteObject(garment.storagePath);
  revalidatePath("/satnik");
}

// --- Zkušebna ---

/** Adresa appky pro webhook (Replicate ji volá zvenku). */
async function baseUrl() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

export async function startTryOn(form: FormData) {
  const user = await requireUser();
  const jobId = await startJob(user.id, String(form.get("person_photo_id")), String(form.get("garment_id")), await baseUrl());
  revalidatePath("/");
  redirect(`/zkousky/${jobId}`);
}

/** Vrací `{ error }` při vyčerpaném denním stropu (text vyhozené chyby se v produkci ke klientovi nedostane). */
export async function retryTryOn(jobId: string) {
  const user = await requireUser();
  const job = await getOwnedJob(user.id, jobId);
  if (!job) throw new Error("Nenalezeno");
  try {
    await retryJob(job, await baseUrl());
  } catch (error) {
    if ((error as Error).message === AI_LIMIT_MESSAGE) return { error: AI_LIMIT_MESSAGE };
    throw error;
  }
}

// --- Galerie ---

export async function toggleFavorite(jobId: string) {
  const user = await requireUser();
  if (!(await getOwnedJob(user.id, jobId))) return;
  const removed = await db()
    .delete(favorites)
    .where(and(eq(favorites.userId, user.id), eq(favorites.jobId, jobId)))
    .returning();
  if (removed.length === 0) await db().insert(favorites).values({ userId: user.id, jobId });
  revalidatePath("/galerie");
  revalidatePath(`/zkousky/${jobId}`);
}

export async function deleteTryOn(jobId: string) {
  const user = await requireUser();
  const job = await getOwnedJob(user.id, jobId);
  if (!job) return;
  if (job.resultPath) await deleteObject(job.resultPath);
  await db().delete(tryonJobs).where(eq(tryonJobs.id, job.id)); // oblíbené kaskádou
  revalidatePath("/galerie");
  redirect("/galerie");
}

// --- Hodnocení výsledku („Vypadá to věrohodně?“) ---

export type RatingInput = {
  plausible: boolean;
  reason?: string | null;
  comment?: string;
  author?: string;
  attachPhotos?: boolean;
  context?: ClientContext;
};

/**
 * Uloží/změní hodnocení výsledku. Když uživatel připíše větu nebo výslovně zaškrtne přiložení fotek,
 * jde to i jako zpětná vazba (DB + issue v soukromém repu). Fotky jen se souhlasem.
 */
export async function rateResult(jobId: string, input: RatingInput) {
  const user = await requireUser();
  const job = await getOwnedJob(user.id, jobId);
  if (!job || job.status !== "done") return;
  const reason = !input.plausible && isRatingReason(input.reason) ? input.reason : null;
  const [garment] = job.garmentId ? await db().select().from(garments).where(eq(garments.id, job.garmentId)) : [];
  const category = garment?.category ?? "neznama";
  await db()
    .insert(resultRatings)
    .values({ jobId: job.id, userId: user.id, category, plausible: input.plausible, reason })
    .onConflictDoUpdate({ target: resultRatings.jobId, set: { plausible: input.plausible, reason, updatedAt: new Date() } });

  const comment = clip(input.comment);
  // Hodnocení je uložené; nad limit se jen nezakládá issue.
  if ((comment || input.attachPhotos) && !(await takeFeedbackSlot(db(), await headers(), user.id))) {
    const week = 7 * 24 * 3600;
    const [photo] = job.personPhotoId ? await db().select().from(personPhotos).where(eq(personPhotos.id, job.personPhotoId)) : [];
    const photos = input.attachPhotos
      ? (
          await Promise.all([
            photo && { label: "Fotka postavy", key: photo.storagePath },
            garment && { label: "Oblečení", key: garment.storagePath },
            job.resultPath && { label: "Výsledek", key: job.resultPath },
          ].filter((p): p is { label: string; key: string } => Boolean(p)).map(async (p) => ({ label: p.label, url: await downloadUrl(p.key, { expiresIn: week }) })))
        )
      : undefined;
    await saveFeedback({
      kind: "hodnoceni",
      message: comment,
      author: input.author,
      context: input.context,
      jobId: job.id,
      rating: { plausible: input.plausible, reason, category: CATEGORIES[category as Category] ?? category },
      photos,
    });
  }
  revalidatePath("/galerie");
  revalidatePath(`/zkousky/${jobId}`);
}

// --- Demo ---

/** „Přegenerovat demo data“ – jen přihlášený uživatel; mění jen data demo účtů, ukázkového e-shopu a návštěvníků. */
export async function regenerateDemo() {
  await requireUser();
  await resetDemoData();
  revalidatePath("/", "layout");
}

// --- Účet ---

/** Smazání účtu = smazání všech fotek, záznamů a nakonec uživatele v Neon Auth. */
export async function deleteAccount() {
  const user = await requireUser();
  await deletePrefix(`${user.id}/`);
  await db().delete(tryonJobs).where(eq(tryonJobs.userId, user.id));
  await db().delete(favorites).where(eq(favorites.userId, user.id));
  await db().delete(garments).where(eq(garments.userId, user.id));
  await db().delete(personPhotos).where(eq(personPhotos.userId, user.id));
  await db().delete(monthlyUsage).where(eq(monthlyUsage.userId, user.id));
  await db().delete(aiUsage).where(eq(aiUsage.userId, user.id));
  await db().delete(resultRatings).where(eq(resultRatings.userId, user.id));
  await db().delete(feedback).where(eq(feedback.userId, user.id));
  await db().transaction(async (tx) => {
    for (const table of ["session", "account", "member"]) {
      await tx.execute(sql`delete from ${sql.identifier("neon_auth")}.${sql.identifier(table)} where "userId"::text = ${user.id}`);
    }
    await tx.execute(sql`delete from neon_auth."user" where id::text = ${user.id}`);
  });
}
