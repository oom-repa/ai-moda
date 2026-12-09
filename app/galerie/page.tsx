import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { toggleFavorite } from "@/app/actions";
import { ComparePicker } from "@/components/compare-picker";
import { PlausibilityStats } from "@/components/plausibility-stats";
import { ResultRating } from "@/components/result-rating";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CATEGORIES } from "@/lib/fashion";
import { isRatingReason, plausibilityByCategory } from "@/lib/feedback-format";
import { favorites, garments, resultRatings, tryonJobs } from "@/lib/schema";
import { downloadUrl } from "@/lib/storage";

export default async function GalleryPage({ searchParams }: { searchParams: Promise<{ oblibene?: string }> }) {
  const user = await requireUser();
  const onlyFavorites = Boolean((await searchParams).oblibene);

  const [rows, allRatings] = await Promise.all([
    db()
      .select({ job: tryonJobs, garmentName: garments.name, favorite: favorites.jobId, rating: resultRatings })
      .from(tryonJobs)
      .leftJoin(garments, eq(garments.id, tryonJobs.garmentId))
      .leftJoin(favorites, and(eq(favorites.jobId, tryonJobs.id), eq(favorites.userId, user.id)))
      .leftJoin(resultRatings, and(eq(resultRatings.jobId, tryonJobs.id), eq(resultRatings.userId, user.id)))
      .where(and(eq(tryonJobs.userId, user.id), eq(tryonJobs.status, "done")))
      .orderBy(desc(tryonJobs.createdAt)),
    // Statistika věrohodnosti ze všech hodnocení (jen kategorie a palec, nic osobního).
    db().select({ category: resultRatings.category, plausible: resultRatings.plausible }).from(resultRatings),
  ]);
  const stats = plausibilityByCategory(allRatings, Object.keys(CATEGORIES));
  const visible = rows.filter((r) => !onlyFavorites || r.favorite);
  const urls = await Promise.all(visible.map((r) => downloadUrl(r.job.resultPath!)));
  const label = (r: (typeof rows)[number]) => r.garmentName ?? "Smazaný kus";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl">Galerie</h1>
        <div className="flex gap-2 text-sm">
          <Link href="/galerie" className={onlyFavorites ? "btn" : "btn-primary"}>
            Vše
          </Link>
          <Link href="/galerie?oblibene=1" className={onlyFavorites ? "btn-primary" : "btn"}>
            ★ Oblíbené
          </Link>
        </div>
      </div>

      <PlausibilityStats stats={stats} />

      {visible.length === 0 ? (
        <p className="text-stone-600">
          {onlyFavorites ? "Žádné oblíbené." : "Zatím tu nic není."} <Link href="/" className="underline">Do zkušebny</Link>
        </p>
      ) : (
        <>
          {visible.length >= 2 && (
            <ComparePicker items={visible.map((r, i) => ({ id: r.job.id, label: label(r), url: urls[i] }))} />
          )}
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {visible.map((r, i) => (
              <li key={r.job.id} className="space-y-1">
                <Link href={`/zkousky/${r.job.id}`}>
                  <img src={urls[i]} alt={label(r)} className="photo" />
                </Link>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{label(r)}</p>
                    <p className="text-xs text-stone-500">{r.job.createdAt.toLocaleDateString("cs-CZ")}</p>
                  </div>
                  <form action={toggleFavorite.bind(null, r.job.id)}>
                    <button aria-label="Oblíbené" className="text-xl text-accent">
                      {r.favorite ? "★" : "☆"}
                    </button>
                  </form>
                </div>
                <ResultRating
                  jobId={r.job.id}
                  initial={r.rating ? { plausible: r.rating.plausible, reason: isRatingReason(r.rating.reason) ? r.rating.reason : null } : null}
                />
                <div className="flex gap-3 text-sm">
                  <a href={`/api/jobs/${r.job.id}/download`} className="underline">
                    Stáhnout
                  </a>
                  <Link href={`/zkousky/${r.job.id}`} className="underline">
                    Detail
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
