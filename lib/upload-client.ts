import { prepareUpload } from "@/app/actions";

/** Zmenší fotku v prohlížeči (JPEG, max. 1600 px, průhlednost na bílou) a nahraje ji do úložiště. */
export async function uploadImage(file: File, folder: "person" | "garments") {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.88));

  const { key, url } = await prepareUpload(folder);
  const response = await fetch(url, { method: "PUT", body: blob, headers: { "Content-Type": "image/jpeg" } });
  if (!response.ok) throw new Error("Nahrání se nepovedlo");
  return key;
}
