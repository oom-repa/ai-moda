import { eq, inArray, like, or, sql, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import demoGarments from "../seed/satnik.json";
import { db } from "./db";
import { DEMO_EMAILS, demoAccountByEmail } from "./demo-account";
import { aiUsage, demoSeeded, favorites, garments, monthlyUsage, personPhotos, resultRatings, tryonJobs } from "./schema";
import { ensureShop, seedFile, SHOP_ID } from "./shop";
import { VISITOR_PREFIX } from "./shop-config";
import { deletePrefix, newKey, putObject } from "./storage";
import { daysAgo } from "./demo-dates";
import { composeMock } from "./tryon/mock";

// Ukázková data. Zákaznice Eva dostane celou výchozí sadu (postava, šatník, dva hotové výsledky v galerii),
// ostatní noví uživatelé jen ukázkový šatník, ať po přihlášení nevidí prázdno. Data jsou relativní k dnešku.
// „Přegenerovat demo data“ (resetDemoData) smaže data demo účtů, e-shopu a návštěvníků a nahraje sadu znovu.

type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];
type User = { id: string; email?: string | null };

/** Od kdy má demo zákaznice celou výchozí sadu (postava, šatník, výsledky); starší značka = přegenerovat. */
const CUSTOMER_SET_SINCE = new Date("2026-12-15T00:00:00Z");

const dataUri = (data: Buffer, type: string) => `data:${type};base64,${data.toString("base64")}`;

/** Založí uživateli ukázková data, pokud je ještě nedostal. Idempotentní (značka v demo_seeded). */
export async function ensureDemoData(user: User) {
  try {
    const role = demoAccountByEmail(user.email)?.role;
    const [done] = await db().select().from(demoSeeded).where(eq(demoSeeded.userId, user.id));
    // Demo zákaznice založená před zavedením celé výchozí sady dostane jednou čistou sadu.
    if (done && role === "zakaznice" && done.seededAt < CUSTOMER_SET_SINCE) await wipe([user.id], false);
    else if (done) return;
    await db().transaction(async (tx) => {
      // Primární klíč demo_seeded: souběžný požadavek tu počká a pak nic nevloží.
      const marked = await tx.insert(demoSeeded).values({ userId: user.id }).onConflictDoNothing().returning();
      if (!marked.length) return;
      if (role === "zakaznice") await seedCustomer(tx, user.id);
      else if (role !== "eshop") await seedWardrobe(tx, user.id);
    });
  } catch (error) {
    console.error("Ukázková data se nepodařilo založit", error); // appka funguje i bez nich
  }
}

/** Ukázkový šatník (seed/satnik.json) pro uživatele, který ještě nemá vlastní oblečení. */
async function seedWardrobe(tx: Tx, userId: string) {
  const [own] = await tx.select({ id: garments.id }).from(garments).where(eq(garments.userId, userId)).limit(1);
  if (own) return [];
  const created = [];
  for (const g of demoGarments) {
    const data = await seedFile(g.file);
    const key = newKey(userId, "garments", "png");
    await putObject(key, data, "image/png");
    const [row] = await tx
      .insert(garments)
      .values({ userId, category: g.category, name: g.name, note: g.note, storagePath: key })
      .returning();
    created.push({ row, data });
  }
  return created;
}

/** Výchozí sada zákaznice: ukázková postava, šatník a dva hotové výsledky (včera a před 3 dny). */
async function seedCustomer(tx: Tx, userId: string) {
  const personSvg = await seedFile("postava.svg");
  const personKey = newKey(userId, "person", "svg");
  await putObject(personKey, personSvg, "image/svg+xml");
  const [photo] = await tx.insert(personPhotos).values({ userId, storagePath: personKey, active: true }).returning();

  const wardrobe = await seedWardrobe(tx, userId);
  const results = [
    { name: "Pruhované tričko", days: 3, favorite: false, plausible: true },
    { name: "Puntíkované šaty", days: 1, favorite: true, plausible: null },
  ];
  for (const r of results) {
    const item = wardrobe.find((w) => w.row.name === r.name);
    if (!item) continue;
    const svg = composeMock(dataUri(personSvg, "image/svg+xml"), dataUri(item.data, "image/png"), item.row.category);
    const key = newKey(userId, "results", "svg");
    await putObject(key, Buffer.from(svg), "image/svg+xml");
    const startedAt = daysAgo(r.days);
    const [job] = await tx
      .insert(tryonJobs)
      .values({
        userId,
        personPhotoId: photo.id,
        garmentId: item.row.id,
        status: "done",
        provider: "mock",
        externalId: "ukazka",
        resultPath: key,
        startedAt,
        finishedAt: new Date(startedAt.getTime() + 8_000),
        createdAt: startedAt,
      })
      .returning();
    if (r.favorite) await tx.insert(favorites).values({ userId, jobId: job.id, createdAt: startedAt });
    if (r.plausible !== null) {
      await tx.insert(resultRatings).values({ jobId: job.id, userId, category: item.row.category, plausible: r.plausible });
    }
  }
}

/** Id demo účtů, které už v Neon Auth existují. */
async function demoUsers(): Promise<User[]> {
  const emails = sql.join(
    DEMO_EMAILS.map((e) => sql`${e}`),
    sql`, `,
  );
  const result = await db().execute(sql`select id::text as id, lower(email) as email from neon_auth."user" where lower(email) in (${emails})`);
  return result.rows as User[];
}

/**
 * Přegenerování dema: smaže všechna data demo účtů, ukázkového e-shopu a jeho návštěvníků (záznamy i soubory)
 * a hned nahraje výchozí sadu. Účty samotné zůstávají; data skutečných uživatelů a zpětná vazba se nemažou.
 */
export async function resetDemoData() {
  const users = await demoUsers();
  await wipe([...users.map((u) => u.id), SHOP_ID], true);
  await ensureShop();
  for (const user of users) await ensureDemoData(user);
}

/** Smaže záznamy i soubory daných vlastníků (a s `visitors` i všech návštěvníků e-shopu). */
async function wipe(owners: string[], visitors: boolean) {
  const owned = (column: PgColumn): SQL =>
    visitors ? or(inArray(column, owners), like(column, `${VISITOR_PREFIX}%`))! : inArray(column, owners);

  await Promise.all([...owners.map((id) => deletePrefix(`${id}/`)), ...(visitors ? [deletePrefix(VISITOR_PREFIX)] : [])]);
  await db().transaction(async (tx) => {
    const shopProducts = tx.select({ id: garments.id }).from(garments).where(eq(garments.userId, SHOP_ID));
    await tx
      .delete(tryonJobs)
      .where(owners.includes(SHOP_ID) ? or(owned(tryonJobs.userId), inArray(tryonJobs.garmentId, shopProducts)) : owned(tryonJobs.userId));
    await tx.delete(favorites).where(owned(favorites.userId));
    await tx.delete(resultRatings).where(owned(resultRatings.userId));
    await tx.delete(personPhotos).where(owned(personPhotos.userId));
    await tx.delete(garments).where(owned(garments.userId));
    await tx.delete(monthlyUsage).where(owned(monthlyUsage.userId));
    await tx.delete(aiUsage).where(owned(aiUsage.userId));
    await tx.delete(demoSeeded).where(owned(demoSeeded.userId));
  });
}
