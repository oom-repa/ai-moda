import Link from "next/link";
import { RegenerateDemoButton } from "@/components/regenerate-demo-button";
import { currentUser } from "@/lib/auth";
import { DEMO_ACCOUNTS } from "@/lib/demo-account";

// „O tomto demu“ – pro člověka, který demo nestavěl: co appka dělá, jaké má role, co je skutečné a co simulované.
// Stejný text je v README (sekce „Demo“).

const WORKS = [
  "Přihlášení do dema jedním klikem, každá role má vlastní účet.",
  "Nahrávání fotek postavy a oblečení do soukromého úložiště, šatník s kategoriemi.",
  "Zkušebna: fronta zkoušek s průběhem a odhadem času, výsledek s posuvníkem před/po, opakování po chybě.",
  "Galerie: oblíbené, stažení, porovnání dvou výsledků vedle sebe, hodnocení „Vypadá to věrohodně?“.",
  "Měsíční limit generování na uživatele a denní strop za celou appku.",
  "Ukázkový e-shop: „Vyzkoušet na sobě“ přímo u produktu bez registrace, vložitelný prvek pro cizí web, přehled zkoušení pro e-shop.",
  "Zpětná vazba z každé stránky, smazání účtu se všemi fotkami, přegenerování demo dat.",
];

const SIMULATED = [
  "Samotné generování: místo AI modelu běží ukázkový generátor, který fotku postavy a oblečení jen složí přes sebe a označí nápisem UKÁZKA. Napojení na skutečný model je připravené, zapnutí placené služby zatím nebylo rozhodnuto.",
  "Ukázková postava je kreslená ilustrace, ne fotka člověka.",
  "Část zkoušení v přehledu e-shopu je vymyšlená, aby přehled nebyl prázdný; přičítají se k nim skutečná zkoušení z ukázkového e-shopu.",
];

const MISSING = [
  "Skutečné AI generování a ověření jeho věrohodnosti.",
  "Napojení na skutečný e-shop (načtení produktů, košík, nákup) a měření vlivu na prodeje a vratky.",
  "Účesy a líčení (další fáze).",
];

const STEPS = [
  "Na přihlašovací stránce klikněte na „Vyzkoušet jako zákaznice Eva“.",
  "Ve Zkušebně je připravená ukázková postava. Vyberte kus oblečení a klikněte na „Vyzkoušet“: uvidíte frontu, průběh a pak výsledek s posuvníkem před/po.",
  "V Galerii označte dva výsledky a dejte „Porovnat vedle sebe“. Výsledek jde stáhnout a ohodnotit.",
  "Odhlaste se a otevřete Ukázkový e-shop. U produktu klikněte na „Vyzkoušet na sobě“ a „Použít ukázkovou postavu“: výsledek je přímo u produktu, bez registrace.",
  "Přihlaste se jako „e-shop Módní dům“. V sekci Můj obchod uvidíte, kolikrát si zákazníci produkty vyzkoušeli, a kód pro vložení zkoušení na vlastní web.",
];

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-stone-700">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export default async function AboutDemoPage() {
  const user = await currentUser();
  return (
    <div className="max-w-3xl space-y-8">
      <div className="space-y-3">
        <p className="text-xs uppercase tracking-[0.3em] text-stone-500">O tomto demu</p>
        <h1 className="text-5xl">Zkušebna – AI pro módu</h1>
        <p className="text-lg text-stone-700">
          Virtuální zkoušení oblečení: nahrajete fotku své postavy a vyberete kus oblečení, appka ukáže obrázek „vy v tom“.
          Je určená pro e-shopy s módou, aby si jejich zákazníci mohli oblečení vyzkoušet před nákupem a méně vraceli. Demo
          ukazuje obě strany: zákazníka i obchod.
        </p>
        <p className="text-stone-600">Všechna data v demu jsou vymyšlená: lidé, obchod i produkty.</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-2xl">Role</h2>
        <ul className="space-y-2">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.login} className="card">
              <p className="font-semibold first-letter:uppercase">{a.title}</p>
              <p className="text-sm text-stone-600">{a.description}</p>
            </li>
          ))}
          <li className="card">
            <p className="font-semibold">Návštěvník e-shopu (bez přihlášení)</p>
            <p className="text-sm text-stone-600">
              Prochází ukázkový e-shop a u produktu si ho vyzkouší na sobě, bez registrace a s malým limitem.
            </p>
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl">Co je plně funkční</h2>
        <List items={WORKS} />
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl">Co je simulované</h2>
        <List items={SIMULATED} />
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl">Co zatím chybí</h2>
        <List items={MISSING} />
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl">Jak demo předvést (5 minut)</h2>
        <ol className="list-decimal space-y-1 pl-5 text-stone-700">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="card space-y-2">
        <h2 className="text-2xl">Přegenerovat demo data</h2>
        <p className="text-sm text-stone-600">
          Smaže všechno, co v demu vzniklo (šatník a galerie demo účtů, zkoušení v ukázkovém e-shopu), a nahraje výchozí
          sadu znovu s daty k dnešku. Demo účty zůstanou.
        </p>
        {user ? (
          <RegenerateDemoButton />
        ) : (
          <p className="text-sm text-stone-500">Tlačítko se ukáže po přihlášení do dema.</p>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/auth/sign-in" className="btn-primary">
          Vyzkoušet demo
        </Link>
        <Link href="/obchod" className="btn">
          Ukázkový e-shop
        </Link>
      </div>
    </div>
  );
}
