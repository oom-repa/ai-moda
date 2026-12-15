import { visitorId } from "@/lib/visitor";
import { getOwnedJob, jobSnapshot, refreshJob } from "@/lib/jobs";

/** Stav zkoušení návštěvníka ukázkového e-shopu (polling, bez přihlášení – podle cookie). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = await visitorId();
  const jobId = (await params).id;
  const job = id && /^[0-9a-f-]{36}$/i.test(jobId) ? await getOwnedJob(id, jobId) : null;
  if (!job) return Response.json({ error: "Nenalezeno" }, { status: 404 });
  return Response.json(await jobSnapshot(await refreshJob(job)));
}
