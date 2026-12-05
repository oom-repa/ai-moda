import Link from "next/link";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOwnedJob } from "@/lib/jobs";
import { garments } from "@/lib/schema";
import { downloadUrl } from "@/lib/storage";

// Dva výsledky vedle sebe – rozhodování „které šaty“.
export default async function ComparePage({ searchParams }: { searchParams: Promise<{ a?: string; b?: string }> }) {
  const user = await requireUser();
  const { a, b } = await searchParams;
  const jobs = await Promise.all([a, b].map((id) => (id ? getOwnedJob(user.id, id) : null)));

  const sides = await Promise.all(
    jobs.map(async (job) => {
      if (!job?.resultPath) return null;
      const [garment] = job.garmentId ? await db().select().from(garments).where(eq(garments.id, job.garmentId)) : [];
      return { id: job.id, name: garment?.name ?? "Smazaný kus", shopUrl: garment?.shopUrl, url: await downloadUrl(job.resultPath) };
    }),
  );

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <h1 className="text-4xl">Porovnání</h1>
        <Link href="/galerie" className="text-sm underline">
          ← Galerie
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4" data-testid="compare">
        {sides.map((side, i) =>
          side ? (
            <figure key={side.id} className="space-y-2">
              <img src={side.url} alt={side.name} className="photo" />
              <figcaption className="text-center">
                <span className="font-serif text-xl">{side.name}</span>
                {side.shopUrl && (
                  <a href={side.shopUrl} target="_blank" rel="noreferrer" className="ml-2 text-sm underline">
                    e-shop
                  </a>
                )}
              </figcaption>
            </figure>
          ) : (
            <p key={i} className="card">
              Výsledek nenalezen.
            </p>
          ),
        )}
      </div>
    </div>
  );
}
