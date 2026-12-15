import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { startTryOn } from "@/app/actions";
import { PrivacyNote } from "@/components/privacy-note";
import { AI_LIMIT_MESSAGE, aiLimitReached } from "@/lib/ai-limit";
import { currentUser } from "@/lib/auth";
import { roleOf } from "@/lib/demo-account";
import { ensureDemoData } from "@/lib/demo-data";
import { db } from "@/lib/db";
import { CATEGORIES, type Category } from "@/lib/fashion";
import { usage } from "@/lib/jobs";
import { garments, personPhotos } from "@/lib/schema";
import { downloadUrl } from "@/lib/storage";

// Zkušebna – hlavní scéna: vyber svou fotku a kus oblečení, AI ukáže výsledek.
export default async function FittingRoom() {
  const user = await currentUser();
  if (!user) return <Welcome />;
  if (roleOf(user.email) === "eshop") redirect("/eshop");

  await ensureDemoData(user.id);
  const [photos, items, { used, limit }, dailyExhausted] = await Promise.all([
    db().select().from(personPhotos).where(eq(personPhotos.userId, user.id)).orderBy(asc(personPhotos.createdAt)),
    db().select().from(garments).where(eq(garments.userId, user.id)).orderBy(desc(garments.createdAt)),
    usage(user.id),
    aiLimitReached(),
  ]);
  const [photoUrls, garmentUrls] = await Promise.all([
    Promise.all(photos.map((p) => downloadUrl(p.storagePath))),
    Promise.all(items.map((g) => downloadUrl(g.storagePath))),
  ]);
  const activeId = photos.find((p) => p.active)?.id ?? photos[0]?.id;
  const exhausted = used >= limit;

  return (
    <form action={startTryOn} className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-5xl">Zkušebna</h1>
        <p className="text-sm text-stone-600" data-testid="usage">
          Tento měsíc {used} / {limit} generování
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-2xl">1. Vaše fotka</h2>
        {photos.length === 0 ? (
          <p>
            Zatím žádná fotka. <Link href="/postava" className="underline">Nahrajte svou postavu</Link>.
          </p>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2">
            {photos.map((p, i) => (
              <label key={p.id} className="w-32 shrink-0 cursor-pointer">
                <input type="radio" name="person_photo_id" value={p.id} defaultChecked={p.id === activeId} className="peer sr-only" />
                <img src={photoUrls[i]} alt="Vaše fotka" className="photo ring-accent peer-checked:ring-4" />
              </label>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl">2. Co si vyzkoušíte</h2>
        {items.length === 0 ? (
          <p>
            Šatník je prázdný. <Link href="/satnik" className="underline">Přidejte oblečení</Link>.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {items.map((g, i) => (
              <label key={g.id} className="cursor-pointer text-center text-sm">
                <input type="radio" name="garment_id" value={g.id} required className="peer sr-only" />
                <img src={garmentUrls[i]} alt={g.name} className="photo object-contain ring-accent peer-checked:ring-4" />
                <span className="mt-1 block truncate">{g.name}</span>
                <span className="block text-xs text-stone-500">{CATEGORIES[g.category as Category]}</span>
              </label>
            ))}
          </div>
        )}
      </section>

      <PrivacyNote />
      <button disabled={exhausted || dailyExhausted || photos.length === 0 || items.length === 0} className="btn-primary px-10 py-3 text-base">
        Vyzkoušet
      </button>
      {exhausted && <p className="text-red-700">Měsíční limit {limit} generování je vyčerpán.</p>}
      {!exhausted && dailyExhausted && <p className="text-red-700">{AI_LIMIT_MESSAGE}</p>}
    </form>
  );
}

function Welcome() {
  return (
    <div className="space-y-8 py-12 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-stone-500">AI virtuální zkoušení</p>
      <h1 className="text-6xl">Uvidíte se v tom dřív, než to koupíte</h1>
      <p className="mx-auto max-w-xl text-lg text-stone-700">
        Nahrajte svou fotku a fotku oblečení z e-shopu. AI vám ukáže, jak vám bude slušet – a dvě varianty porovnáte vedle
        sebe.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/auth/sign-in" className="btn-primary px-8 py-3 text-base">
          Vyzkoušet demo
        </Link>
        <Link href="/obchod" className="btn px-8 py-3 text-base">
          Ukázkový e-shop
        </Link>
        <Link href="/o-demu" className="btn px-8 py-3 text-base">
          O tomto demu
        </Link>
      </div>
      <p className="text-sm text-stone-500">Ukázková verze – nahrávejte jen fotky, ke kterým máte souhlas.</p>
    </div>
  );
}
