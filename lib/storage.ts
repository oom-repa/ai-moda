import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Neon Object Storage (S3 API), privátní bucket. Prohlížeč (i generační API) dostává jen
// krátkodobé presigned URL, které server vydá až po kontrole vlastníka.

let instance: S3Client | undefined;

function s3() {
  instance ??= new S3Client({
    endpoint: process.env.STORAGE_ENDPOINT,
    region: process.env.STORAGE_REGION || "eu-central-1",
    credentials: {
      accessKeyId: process.env.STORAGE_ACCESS_KEY_ID!,
      secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY!,
    },
    forcePathStyle: true,
  });
  return instance;
}

const bucket = () => process.env.STORAGE_BUCKET || "moda";

/** Všechny soubory uživatele leží pod jeho id – smazání účtu = smazání prefixu. */
export function newKey(userId: string, folder: "person" | "garments" | "results", ext = "jpg") {
  return `${userId}/${folder}/${crypto.randomUUID()}.${ext}`;
}

export function uploadUrl(key: string, contentType: string) {
  return getSignedUrl(s3(), new PutObjectCommand({ Bucket: bucket(), Key: key, ContentType: contentType }), {
    expiresIn: 300,
  });
}

/** Odkaz pro zobrazení; s `filename` jako stažení souboru. Generační API dostává delší platnost. */
export function downloadUrl(key: string, options: { filename?: string; expiresIn?: number } = {}) {
  return getSignedUrl(
    s3(),
    new GetObjectCommand({
      Bucket: bucket(),
      Key: key,
      ResponseContentDisposition: options.filename ? `attachment; filename="${options.filename}"` : undefined,
    }),
    { expiresIn: options.expiresIn ?? 600 },
  );
}

export async function readObject(key: string) {
  const response = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  return { body: Buffer.from(await response.Body!.transformToByteArray()), contentType: response.ContentType ?? "image/jpeg" };
}

export async function putObject(key: string, body: Buffer, contentType: string) {
  await s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: body, ContentType: contentType }));
}

export async function deleteObject(key: string) {
  await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
}

/** Smaže všechny soubory pod prefixem (celý uživatel). */
export async function deletePrefix(prefix: string) {
  let token: string | undefined;
  do {
    const list = await s3().send(new ListObjectsV2Command({ Bucket: bucket(), Prefix: prefix, ContinuationToken: token }));
    const objects = (list.Contents ?? []).map((o) => ({ Key: o.Key! }));
    if (objects.length > 0) {
      await s3().send(new DeleteObjectsCommand({ Bucket: bucket(), Delete: { Objects: objects } }));
    }
    token = list.NextContinuationToken;
  } while (token);
}
