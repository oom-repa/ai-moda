import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, count, countDistinct, eq, inArray, sql } from "drizzle-orm";
import { RegenerateDemoButton } from "@/components/regenerate-demo-button";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { roleOf } from "@/lib/demo-account";
import { CATEGORIES, type Category } from "@/lib/fashion";
import { tryonJobs } from "@/lib/schema";
import { listProducts, SHOP_NAME } from "@/lib/shop";
import { downloadUrl } from "@/lib/storage";

// Pohled e-shopu (role „e-shop Módní dům“): produkty se zkoušením, kolik si je zákazníci zkusili a kód pro vložení.
export default async function EshopPage() {
  const user = await requireUser();
  if (roleOf(user.email) !== "eshop") redirect("/");

  const products = await listProducts();
  const ids = products.map((p) => p.id);
  const [urls, stats] = await Promise.all([
    Promise.all(products.map((p) => downloadUrl(p.storagePath))),
    ids.length
      ? db()
          .select({
            garmentId: tryonJobs.garmentId,
            total: count(),
            week: sql<string>`count(*) filter (where ${tryonJobs.createdAt} > now() - interval '7 days')`,
            people: countDistinct(tryonJobs.userId),
          })
          .from(tryonJobs)
          .where(and(inArray(tryonJobs.garmentId, ids), eq(tryonJobs.status, "done")))
          .groupBy(tryonJobs.garmentId)
      : [],
  ]);
  const byProduct = new Map(stats.map((s) => [s.garmentId, s]));
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const total = stats.reduce((sum, s) => sum + s.total, 0);
  const week = stats.reduce((sum, s) => sum + Number(s.week), 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-stone-500">Pohled e-shopu</p>
          <h1 className="text-5xl">{SHOP_NAME}</h1>
        </div>
        <Link href="/obchod" className="btn-primary">
          Otevřít e-shop jako zákazník
        </Link>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="card">
          <p className="label">Zkoušení celkem</p>
          <p className="font-serif text-4xl">{total}</p>
        </div>
        <div className="card">
          <p className="label">Za posledních 7 dní</p>
          <p className="font-serif text-4xl">{week}</p>
        </div>
        <div className="card">
          <p className="label">Produktů se zkoušením</p>
          <p className="font-serif text-4xl">{products.length}</p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl">Produkty</h2>
        <ul className="space-y-3">
          {products.map((p, i) => {
            const s = byProduct.get(p.id);
            const embed = `<iframe src="${origin}/widget/${p.id}" title="Vyzkoušet na sobě" style="width:100%;max-width:420px;height:720px;border:0"></iframe>`;
            return (
              <li key={p.id} className="card flex flex-col gap-4 sm:flex-row">
                <img src={urls[i]} alt={p.name} className="photo w-28 shrink-0 object-contain p-2" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-serif text-xl">{p.name}</p>
                    <span className="text-sm text-stone-500">{CATEGORIES[p.category as Category]}</span>
                  </div>
                  <p className="text-sm text-stone-700">
                    Vyzkoušeno {s?.total ?? 0}× ({Number(s?.week ?? 0)}× za 7 dní), {s?.people ?? 0} různých zákazníků
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/obchod/${p.id}`} className="btn">
                      Produktová stránka
                    </Link>
                    <a href={`/widget/${p.id}`} target="_blank" rel="noreferrer" className="btn">
                      Vložitelný prvek
                    </a>
                  </div>
                  <details className="text-sm">
                    <summary className="cursor-pointer text-stone-600">Kód pro vložení na vlastní web</summary>
                    <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-xl bg-stone-100 p-3 text-xs">{embed}</pre>
                  </details>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card space-y-2">
        <h2 className="text-xl">Demo</h2>
        <p className="text-sm text-stone-600">Vrátí produkty, přehled zkoušení i data zákaznice do výchozího stavu.</p>
        <RegenerateDemoButton />
      </section>
    </div>
  );
}
