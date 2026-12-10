import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { deleteTryOn, toggleFavorite } from "@/app/actions";
import { JobView } from "@/components/job-view";
import { ResultRating } from "@/components/result-rating";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOwnedJob, jobSnapshot, refreshJob } from "@/lib/jobs";
import { isRatingReason } from "@/lib/feedback-format";
import { favorites, garments, personPhotos, resultRatings } from "@/lib/schema";
import { downloadUrl } from "@/lib/storage";

export default async function TryOnPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const found = await getOwnedJob(user.id, (await params).id);
  if (!found) notFound();
  const job = await refreshJob(found);

  const [[photo], [garment], [favorite], [rating]] = await Promise.all([
    db().select().from(personPhotos).where(eq(personPhotos.id, job.personPhotoId ?? job.id)),
    db().select().from(garments).where(eq(garments.id, job.garmentId ?? job.id)),
    db().select().from(favorites).where(and(eq(favorites.userId, user.id), eq(favorites.jobId, job.id))),
    db().select().from(resultRatings).where(and(eq(resultRatings.userId, user.id), eq(resultRatings.jobId, job.id))),
  ]);
  const personUrl = photo ? await downloadUrl(photo.storagePath) : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl">{garment ? garment.name : "Zkouška"}</h1>
        <Link href="/" className="text-sm underline">
          ← Zpět do zkušebny
        </Link>
      </div>
      <JobView
        jobId={job.id}
        personUrl={personUrl}
        initial={await jobSnapshot(job)}
      />
      {job.status === "done" && (
        <ResultRating
          jobId={job.id}
          prominent
          initial={rating ? { plausible: rating.plausible, reason: isRatingReason(rating.reason) ? rating.reason : null } : null}
        />
      )}
      {job.status === "done" && (
        <div className="flex flex-wrap justify-center gap-3">
          <form action={toggleFavorite.bind(null, job.id)}>
            <button className="btn">{favorite ? "★ V oblíbených" : "☆ Do oblíbených"}</button>
          </form>
          <a href={`/api/jobs/${job.id}/download`} className="btn">
            Stáhnout
          </a>
          <Link href="/galerie" className="btn">
            Galerie
          </Link>
          <form action={deleteTryOn.bind(null, job.id)}>
            <button className="btn text-red-700">Smazat</button>
          </form>
        </div>
      )}
      {job.provider === "mock" && (
        <p className="text-center text-xs text-stone-500">Výsledek z ukázkového (mock) generátoru – jen složené obrázky, ne AI.</p>
      )}
    </div>
  );
}
