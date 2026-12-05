import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getOwnedJob } from "@/lib/jobs";
import { downloadUrl } from "@/lib/storage";

/** Stažení výsledku: přesměrování na presigned URL s Content-Disposition: attachment. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const job = await getOwnedJob(user.id, (await params).id);
  if (!job?.resultPath) return new Response("Nenalezeno", { status: 404 });
  const ext = job.resultPath.split(".").pop();
  redirect(await downloadUrl(job.resultPath, { filename: `zkouska-${job.id.slice(0, 8)}.${ext}`, expiresIn: 60 }));
}
