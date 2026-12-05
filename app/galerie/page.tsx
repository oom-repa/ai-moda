import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { toggleFavorite } from "@/app/actions";
import { ComparePicker } from "@/components/compare-picker";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { favorites, garments, tryonJobs } from "@/lib/schema";
import { downloadUrl } from "@/lib/storage";

export default async function GalleryPage({ searchParams }: { searchParams: Promise<{ oblibene?: string }> }) {
  const user = await requireUser();
  const onlyFavorites = Boolean((await searchParams).oblibene);

  const rows = await db()
    .select({ job: tryonJobs, garmentName: garments.name, favorite: favorites.jobId })
    .from(tryonJobs)
    .leftJoin(garments, eq(garments.id, tryonJobs.garmentId))
    .leftJoin(favorites, and(eq(favorites.jobId, tryonJobs.id), eq(favorites.userId, user.id)))
    .where(and(eq(tryonJobs.userId, user.id), eq(tryonJobs.status, "done")))
    .orderBy(desc(tryonJobs.createdAt));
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
