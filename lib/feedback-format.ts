// Čistá logika zpětné vazby bez závislostí (testovaná v tests/feedback.test.ts).

export const FEEDBACK_KINDS = { chyba: "Chyba", napad: "Nápad", dojem: "Dojem", hodnoceni: "Hodnocení výsledku" } as const;
export type FeedbackKind = keyof typeof FEEDBACK_KINDS;
export const isFeedbackKind = (value: unknown): value is FeedbackKind => typeof value === "string" && value in FEEDBACK_KINDS;

/** Důvod palce dolů u výsledku – jedním klikem. */
export const RATING_REASONS = { strih: "Střih", barva_vzor: "Barva a vzor", postava: "Postava", oblicej: "Obličej" } as const;
export type RatingReason = keyof typeof RATING_REASONS;
export const isRatingReason = (value: unknown): value is RatingReason => typeof value === "string" && value in RATING_REASONS;

export const DEFAULT_FEEDBACK_REPO = "oom-repa/zpetna-vazba";
/** Štítek issue = název repa appky. */
export const FEEDBACK_LABEL = "ai-moda";

/** Co prohlížeč přiloží sám (nikdy obsah, který uživatel do appky vložil). */
export type ClientContext = { pageUrl?: string; viewport?: string; consoleError?: string };

export type FeedbackRecord = {
  kind: FeedbackKind;
  message: string;
  author?: string | null;
  referrer?: string | null;
  pageUrl?: string | null;
  appVersion?: string | null;
  userEmail?: string | null;
  userRole?: string | null;
  userAgent?: string | null;
  viewport?: string | null;
  consoleError?: string | null;
  rating?: { plausible: boolean; reason?: RatingReason | null; category: string } | null;
  photos?: { label: string; url: string }[];
};

/** Ořízne text na rozumnou délku (ochrana DB i issue). */
export const clip = (value: unknown, max = 2000) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export function issueTitle(f: FeedbackRecord) {
  const lead =
    f.kind === "hodnoceni" && f.rating
      ? `${f.rating.plausible ? "👍" : "👎"} ${f.rating.category}${f.rating.reason ? ` – ${RATING_REASONS[f.rating.reason]}` : ""}`
      : f.message.split("\n")[0].slice(0, 70) || "(bez textu)";
  return `[${FEEDBACK_KINDS[f.kind]}] ${lead}`;
}

export function issueBody(f: FeedbackRecord) {
  const row = (label: string, value: string | null | undefined) => (value ? `| ${label} | ${value.replace(/\|/g, "\\|").replace(/\n/g, " ")} |` : null);
  const lines = [
    f.message || "_(bez textu)_",
    "",
    "| | |",
    "|---|---|",
    row("Typ", FEEDBACK_KINDS[f.kind]),
    f.rating ? row("Věrohodné", f.rating.plausible ? "ano 👍" : "ne 👎") : null,
    f.rating?.reason ? row("Důvod", RATING_REASONS[f.rating.reason]) : null,
    f.rating ? row("Kategorie", f.rating.category) : null,
    row("Kdo", f.author),
    row("Od (odkaz)", f.referrer),
    row("Účet", f.userEmail ? `${f.userEmail} (${f.userRole ?? "uživatel"})` : "nepřihlášený"),
    row("Stránka", f.pageUrl),
    row("Verze", f.appVersion),
    row("Prohlížeč", f.userAgent),
    row("Okno", f.viewport),
    row("Poslední chyba v konzoli", f.consoleError ? `\`${f.consoleError}\`` : null),
  ];
  if (f.photos?.length) {
    lines.push("", "**Fotky (uživatel je výslovně přiložil, odkazy platí 7 dní):**", ...f.photos.map((p) => `- [${p.label}](${p.url})`));
  }
  return lines.filter((l) => l !== null).join("\n");
}

export type RatingRow = { category: string; plausible: boolean };
export type CategoryStat = { category: string; total: number; plausible: number; share: number };

/** Podíl věrohodných výsledků podle kategorie (v pořadí `order`, pak ostatní). */
export function plausibilityByCategory(rows: RatingRow[], order: string[] = []): CategoryStat[] {
  const map = new Map<string, { total: number; plausible: number }>();
  for (const r of rows) {
    const s = map.get(r.category) ?? { total: 0, plausible: 0 };
    s.total += 1;
    if (r.plausible) s.plausible += 1;
    map.set(r.category, s);
  }
  const rank = (c: string) => (order.includes(c) ? order.indexOf(c) : order.length);
  return [...map.entries()]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([category, s]) => ({ category, ...s, share: Math.round((100 * s.plausible) / s.total) }));
}
