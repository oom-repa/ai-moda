"use server";

import { headers } from "next/headers";
import { AI_LIMIT_MESSAGE } from "@/lib/ai-limit";
import { db } from "@/lib/db";
import { startJob } from "@/lib/jobs";
import { personPhotos } from "@/lib/schema";
import { getProduct, SAMPLE_PERSON_KEY, SHOP_ID, visitorLimit } from "@/lib/shop";
import { visitorId } from "@/lib/visitor";
import { downloadUrl, newKey, uploadUrl } from "@/lib/storage";

// Zkoušení na produktové stránce ukázkového e-shopu – bez registrace. Návštěvník dostane id v cookie.

/** Presigned URL pro nahrání fotky návštěvníka. */
export async function prepareVisitorUpload() {
  const id = await visitorId(true);
  const key = newKey(id, "person");
  return { key, url: await uploadUrl(key, "image/jpeg") };
}

/** Spustí zkoušení produktu: s nahranou fotkou (`key`), nebo s ukázkovou postavou (`key` = null). */
export async function startVisitorTryOn(productId: string, key: string | null) {
  const id = await visitorId(true);
  const product = await getProduct(productId);
  if (!product) return { error: "Produkt nenalezen" };
  if (key !== null && !key.startsWith(`${id}/person/`)) return { error: "Neplatný soubor" };

  const [photo] = await db()
    .insert(personPhotos)
    .values({ userId: id, storagePath: key ?? SAMPLE_PERSON_KEY, active: true })
    .returning();
  const h = await headers();
  const baseUrl = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const limit = visitorLimit();
  try {
    const jobId = await startJob(id, photo.id, product.id, baseUrl, { limit, garmentOwner: SHOP_ID });
    return { jobId, personUrl: await downloadUrl(photo.storagePath) };
  } catch (error) {
    const message = (error as Error).message;
    if (message === AI_LIMIT_MESSAGE) return { error: AI_LIMIT_MESSAGE };
    if (message.startsWith("Měsíční limit")) {
      return { error: `V ukázce si můžete vyzkoušet nejvýš ${limit} kusů za měsíc. Celou zkušebnu uvidíte po přihlášení do dema.` };
    }
    throw error;
  }
}
