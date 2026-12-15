import Link from "next/link";
import { connection } from "next/server";
import { CATEGORIES, type Category } from "@/lib/fashion";
import { listProducts, SHOP_NAME } from "@/lib/shop";
import { downloadUrl } from "@/lib/storage";

// Ukázkový e-shop „Módní dům“ – veřejný, bez přihlášení. Ukazuje, jak by zkoušení vypadalo u skutečného obchodu.
export default async function ShopPage() {
  await connection();
  const products = await listProducts();
  const urls = await Promise.all(products.map((p) => downloadUrl(p.storagePath)));

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.3em] text-stone-500">Ukázkový e-shop</p>
        <h1 className="text-5xl">{SHOP_NAME}</h1>
        <p className="max-w-2xl text-stone-600">
          Takhle může zkoušení vypadat přímo v e-shopu: u každého produktu je tlačítko „Vyzkoušet na sobě“. Zákazník nahraje
          fotku a výsledek uvidí hned u produktu, bez registrace.
        </p>
      </div>
      <ul className="grid gap-6 sm:grid-cols-3">
        {products.map((p, i) => (
          <li key={p.id}>
            <Link href={`/obchod/${p.id}`} className="group block space-y-2">
              <img src={urls[i]} alt={p.name} className="photo object-contain p-4 transition group-hover:ring-2 group-hover:ring-ink" />
              <p className="font-serif text-xl">{p.name}</p>
              <p className="text-sm text-stone-500">{CATEGORIES[p.category as Category]} · Vyzkoušet na sobě →</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
