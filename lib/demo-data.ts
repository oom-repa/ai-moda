import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import demoGarments from "../seed/satnik.json";
import { db } from "./db";
import { demoSeeded, garments } from "./schema";
import { newKey, putObject } from "./storage";

// Ukázkový šatník pro nového uživatele (stejný jako seed demo účtu: seed/satnik.json + ilustrace),
// ať po přihlášení nevidí prázdný šatník. Obrázky se nahrají pod jeho id jako jeho vlastní.

/** Založí uživateli ukázkové oblečení, pokud ještě žádné nedostal a nemá vlastní. Idempotentní. */
export async function ensureDemoData(userId: string) {
  try {
    const [done] = await db().select().from(demoSeeded).where(eq(demoSeeded.userId, userId));
    if (done) return;
    await db().transaction(async (tx) => {
      // Primární klíč demo_seeded: souběžný požadavek tu počká a pak nic nevloží.
      const marked = await tx.insert(demoSeeded).values({ userId }).onConflictDoNothing().returning();
      if (!marked.length) return;
      const [own] = await tx.select({ id: garments.id }).from(garments).where(eq(garments.userId, userId)).limit(1);
      if (own) return;

      for (const g of demoGarments) {
        const key = newKey(userId, "garments", "png");
        await putObject(key, await readFile(path.join(process.cwd(), "seed", g.file)), "image/png");
        await tx.insert(garments).values({ userId, category: g.category, name: g.name, note: g.note, storagePath: key });
      }
    });
  } catch (error) {
    console.error("Ukázková data se nepodařilo založit", error); // appka funguje i bez nich
  }
}
