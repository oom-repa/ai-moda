import { createHmac } from "node:crypto";
import { and, eq, notInArray, sql } from "drizzle-orm";
import { releaseAiCall, reserveAiCall } from "@/lib/ai-limit";
import { db } from "@/lib/db";
import { monthlyLimit, monthStart, type JobStatus } from "@/lib/fashion";
import { garments, monthlyUsage, personPhotos, tryonJobs, type TryonJob } from "@/lib/schema";
import { downloadUrl, newKey, putObject } from "@/lib/storage";
import { activeProvider, providerFor } from "@/lib/tryon";
import type { TryOnRequest, TryOnState } from "@/lib/tryon/provider";

// Fronta try-onů bez běžícího procesu: job se založí u providera a stav se uloží do tabulky.
// Dokončení přijde webhookem (Replicate) nebo se zjistí při dotazu klienta (mock, záloha).

const monthKey = (at = new Date()) => monthStart(at).toISOString().slice(0, 10);

/** Kolik generování uživatel tento měsíc spotřeboval (čítač; smazání zkoušky ho nesníží). */
export async function usedThisMonth(userId: string) {
  const [row] = await db()
    .select({ used: monthlyUsage.used })
    .from(monthlyUsage)
    .where(and(eq(monthlyUsage.userId, userId), eq(monthlyUsage.month, monthKey())));
  return row?.used ?? 0;
}

/** Připočte (+1 při spuštění) nebo vrátí (−1, když generování selže) jedno generování v měsíci spuštění. */
async function countUsage(userId: string, startedAt: Date, delta: 1 | -1) {
  await db()
    .insert(monthlyUsage)
    .values({ userId, month: monthKey(startedAt), used: delta })
    .onConflictDoUpdate({ target: [monthlyUsage.userId, monthlyUsage.month], set: { used: sql`${monthlyUsage.used} + ${delta}` } });
}

export async function usage(userId: string) {
  return { used: await usedThisMonth(userId), limit: monthlyLimit() };
}

export async function getOwnedJob(userId: string, jobId: string) {
  const [job] = await db().select().from(tryonJobs).where(and(eq(tryonJobs.id, jobId), eq(tryonJobs.userId, userId)));
  return job ?? null;
}

/** Podpis pro webhook URL – Replicate ho vrátí v dotazu a my ověříme, že webhook patří k jobu. */
export function webhookToken(jobId: string) {
  return createHmac("sha256", `${process.env.DATABASE_URL}:webhook`).update(jobId).digest("hex").slice(0, 32);
}

async function buildRequest(job: TryonJob, baseUrl = ""): Promise<TryOnRequest> {
  const [photo] = await db().select().from(personPhotos).where(eq(personPhotos.id, job.personPhotoId!));
  const [garment] = await db().select().from(garments).where(eq(garments.id, job.garmentId!));
  if (!photo || !garment) throw new Error("Fotka nebo kus oblečení byl smazán");
  return {
    type: "garment",
    personImageUrl: await downloadUrl(photo.storagePath, { expiresIn: 3600 }),
    garmentImageUrl: await downloadUrl(garment.storagePath, { expiresIn: 3600 }),
    category: garment.category,
    description: [garment.name, garment.note].filter(Boolean).join(", "),
    webhookUrl: `${baseUrl}/api/webhooks/replicate?job=${job.id}&token=${webhookToken(job.id)}`,
  };
}

/**
 * Založí job u aktivního providera. Při překročení limitu vyhodí chybu.
 * `limit` přepíše měsíční limit (návštěvník ukázkového e-shopu má menší), `garmentOwner` = čí kus oblečení
 * se zkouší (výchozí sám uživatel; návštěvník e-shopu zkouší produkty obchodu).
 */
export async function startJob(
  userId: string,
  personPhotoId: string,
  garmentId: string,
  baseUrl: string,
  options: { limit?: number; garmentOwner?: string } = {},
) {
  const used = await usedThisMonth(userId);
  const limit = options.limit ?? monthlyLimit();
  if (used >= limit) throw new Error(`Měsíční limit ${limit} generování je vyčerpán.`);

  const [photo] = await db().select().from(personPhotos).where(and(eq(personPhotos.id, personPhotoId), eq(personPhotos.userId, userId)));
  const [garment] = await db()
    .select()
    .from(garments)
    .where(and(eq(garments.id, garmentId), eq(garments.userId, options.garmentOwner ?? userId)));
  if (!photo || !garment) throw new Error("Fotka nebo kus oblečení nenalezen");
  await reserveAiCall(userId);

  const provider = activeProvider();
  const [job] = await db().insert(tryonJobs).values({ userId, personPhotoId, garmentId, provider: provider.name }).returning();
  await countUsage(userId, job.startedAt, 1);
  await submit(job, baseUrl);
  return job.id;
}

/** Znovu spustí nepovedený job (počítá se do limitu jako nový pokus). */
export async function retryJob(job: TryonJob, baseUrl: string) {
  const { used, limit } = await usage(job.userId);
  if (used >= limit) throw new Error(`Měsíční limit ${limit} generování je vyčerpán.`);
  await reserveAiCall(job.userId);
  const provider = activeProvider();
  const [fresh] = await db()
    .update(tryonJobs)
    .set({ status: "queued", error: null, provider: provider.name, externalId: null, startedAt: new Date(), finishedAt: null })
    .where(eq(tryonJobs.id, job.id))
    .returning();
  await countUsage(fresh.userId, fresh.startedAt, 1);
  await submit(fresh, baseUrl);
}

async function submit(job: TryonJob, baseUrl: string) {
  try {
    const externalId = await providerFor(job.provider).start(await buildRequest(job, baseUrl));
    await db().update(tryonJobs).set({ externalId }).where(eq(tryonJobs.id, job.id));
  } catch (error) {
    await applyState(job, { status: "failed", error: String(error instanceof Error ? error.message : error) });
  }
}

/** Zeptá se providera na stav nedokončeného jobu a uloží ho. */
export async function refreshJob(job: TryonJob) {
  if (job.status === "done" || job.status === "failed" || !job.externalId) return job;
  try {
    const state = await providerFor(job.provider).check(job.externalId, await buildRequest(job), job.startedAt);
    return await applyState(job, state);
  } catch (error) {
    return await applyState(job, { status: "failed", error: String(error instanceof Error ? error.message : error) });
  }
}

const EXTENSIONS: Record<string, string> = { "image/png": "png", "image/webp": "webp", "image/svg+xml": "svg" };

/** Zapíše nový stav; hotový výsledek uloží do vlastního úložiště. Dokončený job už nemění. */
export async function applyState(job: TryonJob, state: TryOnState) {
  const open = and(eq(tryonJobs.id, job.id), notInArray(tryonJobs.status, ["done", "failed"]));
  let values: Partial<TryonJob>;

  if (state.status === "done") {
    let data: Buffer, contentType: string;
    if ("url" in state.image) {
      const response = await fetch(state.image.url);
      if (!response.ok) throw new Error(`Výsledek se nepodařilo stáhnout (${response.status})`);
      data = Buffer.from(await response.arrayBuffer());
      contentType = response.headers.get("content-type") ?? "image/png";
    } else {
      ({ data, contentType } = state.image);
    }
    const key = newKey(job.userId, "results", EXTENSIONS[contentType] ?? "jpg");
    await putObject(key, data, contentType);
    values = { status: "done", resultPath: key, finishedAt: new Date() };
  } else if (state.status === "failed") {
    values = { status: "failed", error: state.error, finishedAt: new Date() };
  } else {
    values = { status: state.status };
  }

  const [updated] = await db().update(tryonJobs).set(values).where(open).returning();
  if (updated?.status === "failed") {
    // nepovedené se nepočítají do měsíčního limitu ani do denního stropu
    await countUsage(updated.userId, updated.startedAt, -1);
    await releaseAiCall(updated.userId);
  }
  return updated ?? job;
}

/** Stav jobu pro klienta (stránka i polling API). */
export async function jobSnapshot(job: TryonJob) {
  return {
    status: job.status as JobStatus,
    error: job.error,
    elapsedMs: Date.now() - job.startedAt.getTime(),
    expectedMs: providerFor(job.provider).expectedMs,
    resultUrl: job.resultPath ? await downloadUrl(job.resultPath) : null,
  };
}
