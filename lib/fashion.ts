// Čistá logika bez závislostí (testovaná v tests/fashion.test.ts).

export const CATEGORIES = {
  top: "Top",
  saty: "Šaty",
  kalhoty_sukne: "Kalhoty / sukně",
  bunda: "Bunda",
} as const;

export type Category = keyof typeof CATEGORIES;

export const isCategory = (value: string): value is Category => value in CATEGORIES;

/** Kategorie oblečení → oblast těla, kterou try-on model přemalovává (IDM-VTON). */
export function bodyArea(category: string): "upper_body" | "lower_body" | "dresses" {
  if (category === "saty") return "dresses";
  if (category === "kalhoty_sukne") return "lower_body";
  return "upper_body";
}

export const MAX_PERSON_PHOTOS = 3;

export function monthlyLimit(env: string | undefined = process.env.MONTHLY_LIMIT) {
  const n = Number(env);
  return Number.isInteger(n) && n > 0 ? n : 20;
}

/** Začátek aktuálního kalendářního měsíce (UTC) – od něj se počítá limit generování. */
export function monthStart(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export type JobStatus = "queued" | "processing" | "done" | "failed";

export const STATUS_LABELS: Record<JobStatus, string> = {
  queued: "Ve frontě",
  processing: "Generuji",
  done: "Hotovo",
  failed: "Nepovedlo se",
};

/** Odhad průběhu v % podle uplynulého času a očekávané délky; nikdy 100 %, dokud job neskončí. */
export function progressPercent(status: JobStatus, elapsedMs: number, expectedMs: number) {
  if (status === "done") return 100;
  if (status === "failed") return 0;
  const ratio = elapsedMs / expectedMs;
  // Rychle k ~80 %, pak zpomaluje (asymptoticky k 95 %).
  return Math.round(Math.min(95, ratio < 1 ? ratio * 80 : 80 + 15 * (1 - 1 / ratio)));
}

export function secondsLeft(elapsedMs: number, expectedMs: number) {
  return Math.max(0, Math.ceil((expectedMs - elapsedMs) / 1000));
}
