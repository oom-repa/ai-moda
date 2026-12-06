import { sql } from "drizzle-orm";
import { db } from "./db";

// Celkový denní strop generování za všechny uživatele (AI_DAILY_LIMIT_TOTAL, výchozí 300).
// Den podle Europe/Prague. Per-uživatelský limit tu drží měsíční monthly_usage.

export const AI_LIMIT_MESSAGE = "Dnešní limit AI je vyčerpaný, zkus to zítra";

const today = sql`(now() AT TIME ZONE 'Europe/Prague')::date`;

function totalLimit() {
  return Number(process.env.AI_DAILY_LIMIT_TOTAL) || 300;
}

async function totalToday(tx: Pick<ReturnType<typeof db>, "execute"> = db()) {
  const { rows } = await tx.execute<{ total: number }>(
    sql`SELECT coalesce(sum(count), 0)::int AS total FROM ai_usage WHERE day = ${today}`,
  );
  return rows[0].total;
}

/** Je dnešní celkový strop vyčerpaný? (pro UI) */
export async function aiLimitReached() {
  return (await totalToday()) >= totalLimit();
}

/** Zarezervuje jedno generování; při vyčerpaném dnešním stropu vyhodí chybu s AI_LIMIT_MESSAGE. */
export async function reserveAiCall(userId: string) {
  await db().transaction(async (tx) => {
    // Zámek do konce transakce: souběžné rezervace se seřadí, takže kontrola a přičtení jsou atomické.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(424242)`);
    if ((await totalToday(tx)) >= totalLimit()) throw new Error(AI_LIMIT_MESSAGE);
    await tx.execute(sql`
      INSERT INTO ai_usage (user_id, day, count) VALUES (${userId}, ${today}, 1)
      ON CONFLICT (user_id, day) DO UPDATE SET count = ai_usage.count + 1`);
  });
}

/** Vrátí rezervaci, když generování selhalo. */
export async function releaseAiCall(userId: string) {
  await db().execute(sql`
    UPDATE ai_usage SET count = count - 1 WHERE user_id = ${userId} AND day = ${today} AND count > 0`);
}
