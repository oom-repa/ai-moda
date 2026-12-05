import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { applyState, webhookToken } from "@/lib/jobs";
import { tryonJobs } from "@/lib/schema";
import { predictionState } from "@/lib/tryon/replicate";

// Replicate sem pošle dokončenou predikci. Pravost ověřuje podpis jobu v URL (viz webhookToken).
export async function POST(request: Request) {
  const url = new URL(request.url);
  const jobId = url.searchParams.get("job") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(jobId) || url.searchParams.get("token") !== webhookToken(jobId)) {
    return new Response("Neplatný podpis", { status: 401 });
  }
  const [job] = await db().select().from(tryonJobs).where(eq(tryonJobs.id, jobId));
  if (!job) return new Response("Nenalezeno", { status: 404 });

  await applyState(job, predictionState(await request.json()));
  return new Response("ok");
}
