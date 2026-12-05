import { desc, eq } from "drizzle-orm";
import { deleteGarment } from "@/app/actions";
import { GarmentForm } from "@/components/garment-form";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CATEGORIES, type Category } from "@/lib/fashion";
import { garments } from "@/lib/schema";
import { downloadUrl } from "@/lib/storage";

export default async function WardrobePage() {
  const user = await requireUser();
  const items = await db().select().from(garments).where(eq(garments.userId, user.id)).orderBy(desc(garments.createdAt));
  const urls = await Promise.all(items.map((g) => downloadUrl(g.storagePath)));

  return (
    <div className="space-y-6">
      <h1 className="text-4xl">Šatník</h1>
      <GarmentForm />
      {items.length === 0 && <p className="text-stone-600">Šatník je zatím prázdný.</p>}
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {items.map((g, i) => (
          <li key={g.id} className="space-y-1">
            <img src={urls[i]} alt={g.name} className="photo object-contain" />
            <p className="font-medium">{g.name}</p>
            <p className="text-xs uppercase tracking-widest text-stone-500">{CATEGORIES[g.category as Category]}</p>
            {g.note && <p className="text-sm text-stone-600">{g.note}</p>}
            <div className="flex items-center gap-3 text-sm">
              {g.shopUrl && (
                <a href={g.shopUrl} target="_blank" rel="noreferrer" className="underline">
                  E-shop
                </a>
              )}
              <form action={deleteGarment.bind(null, g.id)}>
                <button className="text-red-700 underline">Smazat</button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
