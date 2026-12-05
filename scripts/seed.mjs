// Nahraje 3 ukázkové kusy oblečení (vlastní ilustrace ze seed/) do šatníku účtu SEED_EMAIL.
// Účet musí existovat (zaregistrujte ho v appce). Spouštět ručně: npm run db:seed
// Potřebuje DATABASE_URL a STORAGE_* z .env.example.
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import pg from "pg";

const email = process.env.SEED_EMAIL || "demo@ai-moda-demo.cz";
const dir = new URL("../seed/", import.meta.url);
const items = JSON.parse(await readFile(new URL("satnik.json", dir), "utf8"));

const s3 = new S3Client({
  endpoint: process.env.STORAGE_ENDPOINT,
  region: process.env.STORAGE_REGION || "eu-central-1",
  credentials: { accessKeyId: process.env.STORAGE_ACCESS_KEY_ID, secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY },
  forcePathStyle: true,
});
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const { rows: users } = await client.query(`SELECT id::text FROM neon_auth."user" WHERE email = $1`, [email]);
if (!users.length) throw new Error(`Účet ${email} neexistuje – nejdřív se zaregistrujte.`);
const userId = users[0].id;

for (const item of items) {
  const exists = await client.query("SELECT 1 FROM garments WHERE user_id = $1 AND name = $2", [userId, item.name]);
  if (exists.rowCount) {
    console.log(`seed: „${item.name}“ už v šatníku je`);
    continue;
  }
  const key = `${userId}/garments/${randomUUID()}.png`;
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.STORAGE_BUCKET || "moda",
      Key: key,
      Body: await readFile(new URL(item.file, dir)),
      ContentType: "image/png",
    }),
  );
  await client.query("INSERT INTO garments (user_id, category, name, note, storage_path) VALUES ($1, $2, $3, $4, $5)", [
    userId, item.category, item.name, item.note, key,
  ]);
  console.log(`seed: „${item.name}“`);
}

await client.end();
console.log("seed: hotovo");
