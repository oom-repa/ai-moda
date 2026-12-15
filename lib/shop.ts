import { readFile } from "node:fs/promises";
import path from "node:path";
import { and, asc, eq } from "drizzle-orm";
import shopProducts from "../seed/obchod.json";
import { db } from "./db";
import { demoSeeded, garments } from "./schema";
import { newKey, putObject } from "./storage";
import { SHOP_ID, SAMPLE_PERSON_KEY } from "./shop-config";

export { SHOP_ID, SHOP_NAME, SAMPLE_PERSON_KEY, VISITOR_COOKIE, isVisitorId, visitorLimit } from "./shop-config";

// Ukázkový e-shop „Módní dům“: produkty jsou kusy oblečení (tabulka garments) s vlastníkem SHOP_ID,
// který není uživatel Neon Auth. Návštěvník bez přihlášení dostane id `host-…` v cookie a jeho fotky,
// zkoušky i limit se ukládají pod tímto id stejně jako u přihlášeného uživatele.

export const seedFile = (file: string) => readFile(path.join(process.cwd(), "seed", file));

/** Založí produkty e-shopu a ukázkovou postavu, pokud ještě nejsou. Idempotentní. */
export async function ensureShop() {
  const [done] = await db().select().from(demoSeeded).where(eq(demoSeeded.userId, SHOP_ID));
  if (done) return;
  await db().transaction(async (tx) => {
    // Primární klíč demo_seeded: souběžný požadavek tu počká a pak nic nevloží.
    const marked = await tx.insert(demoSeeded).values({ userId: SHOP_ID }).onConflictDoNothing().returning();
    if (!marked.length) return;
    await putObject(SAMPLE_PERSON_KEY, await seedFile("postava.svg"), "image/svg+xml");
    for (const p of shopProducts) {
      const key = newKey(SHOP_ID, "garments", "png");
      await putObject(key, await seedFile(p.file), "image/png");
      await tx.insert(garments).values({ userId: SHOP_ID, category: p.category, name: p.name, note: p.note, storagePath: key });
    }
  });
}

export async function listProducts() {
  await ensureShop();
  return db().select().from(garments).where(eq(garments.userId, SHOP_ID)).orderBy(asc(garments.createdAt), asc(garments.name));
}

export async function getProduct(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [product] = await db().select().from(garments).where(and(eq(garments.id, id), eq(garments.userId, SHOP_ID)));
  return product ?? null;
}
