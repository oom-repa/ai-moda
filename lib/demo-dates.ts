// Data ukázkových záznamů relativně k dnešku, ať demo nikdy nevypadá zastarale (testované v tests/demo-dates.test.ts).

/** Okamžik před `days` dny v `hour`:`minute` místního času serveru (výchozí odpoledne). */
export function daysAgo(days: number, now = new Date(), hour = 15, minute = 30) {
  const at = new Date(now);
  at.setDate(at.getDate() - days);
  at.setHours(hour, minute, 0, 0);
  // Dnešní záznam nesmí být v budoucnosti.
  return at > now ? new Date(now.getTime() - 60_000) : at;
}

/**
 * Vymyšlená zkoušení návštěvníků ukázkového e-shopu pro přehled e-shopu: kolik dní nazpět proběhlo
 * každé zkoušení, pro n-tý produkt. Pevné hodnoty, ať je přehled po každém přegenerování stejný.
 */
export const SHOP_ACTIVITY_DAYS: number[][] = [
  [0, 1, 2, 4, 6, 9, 12],
  [1, 3, 5, 10],
  [2, 8, 13],
];
