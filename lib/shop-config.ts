// Konstanty ukázkového e-shopu bez závislostí (testované v tests/shop.test.ts).

/** Vlastník produktů ukázkového e-shopu v tabulce garments (není to uživatel Neon Auth). */
export const SHOP_ID = "shop-modni-dum";
export const SHOP_NAME = "Módní dům";
/** Ukázková postava (ilustrace seed/postava.svg) pro návštěvníky, kteří nechtějí nahrát vlastní fotku. */
export const SAMPLE_PERSON_KEY = `${SHOP_ID}/person/ukazkova-postava.svg`;

/** Cookie s id návštěvníka e-shopu (bez přihlášení). */
export const VISITOR_COOKIE = "zkusebna_host";
export const VISITOR_PREFIX = "host-";

export function isVisitorId(value: string | undefined | null): value is string {
  return typeof value === "string" && /^host-[0-9a-f-]{36}$/i.test(value);
}

/** Kolik zkoušení smí návštěvník ukázkového e-shopu za měsíc (env SHOP_VISITOR_LIMIT, výchozí 5). */
export function visitorLimit(env: string | undefined = process.env.SHOP_VISITOR_LIMIT) {
  const n = Number(env);
  return Number.isInteger(n) && n > 0 ? n : 5;
}
