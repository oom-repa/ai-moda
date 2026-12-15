import { cookies } from "next/headers";
import { isVisitorId, VISITOR_COOKIE } from "./shop-config";

/** Id návštěvníka z cookie; s `create` ho založí. Cookie jde i do vloženého iframe (SameSite=None). */
export async function visitorId(create: true): Promise<string>;
export async function visitorId(create?: false): Promise<string | null>;
export async function visitorId(create = false) {
  const store = await cookies();
  const current = store.get(VISITOR_COOKIE)?.value;
  if (isVisitorId(current)) return current;
  if (!create) return null;
  const id = `host-${crypto.randomUUID()}`;
  const secure = process.env.NODE_ENV === "production";
  store.set(VISITOR_COOKIE, id, {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    partitioned: secure,
    maxAge: 30 * 24 * 3600,
    path: "/",
  });
  return id;
}

