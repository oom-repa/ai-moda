import { requireUser } from "@/lib/auth";
import { getOwnedJob, jobSnapshot, refreshJob } from "@/lib/jobs";

/** Stav try-onu pro klienta (polling). Nedokončený job se přitom zkontroluje u providera. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const job = await getOwnedJob(user.id, (await params).id);
  if (!job) return Response.json({ error: "Nenalezeno" }, { status: 404 });
  return Response.json(await jobSnapshot(await refreshJob(job)));
}
