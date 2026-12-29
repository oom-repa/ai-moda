# Zkušebna – AI pro módu

**Běží na:** https://ai-moda.vercel.app

Virtuální zkoušení oblečení: nahraju svou fotku a fotku oblečení, AI vygeneruje fotku „já v tom“. Výsledek se ukáže vedle originálu (posuvník před/po), ukládá se do galerie, dva výsledky jde porovnat vedle sebe.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle, Neon Auth (e-mail + heslo), Neon Object Storage (privátní bucket, presigned URL). Hosting Vercel (`fra1`), Dockerfile jako záložní cesta.

Vyzkoušení: na přihlašovací stránce je pro každou roli tlačítko „Vyzkoušet jako …“ (zákaznice Eva, e-shop Módní dům), které přihlásí jedním kliknutím. Ručně jde jméno `zakaznice.eva` nebo `eshop.modnidum` a heslo `demo` (skrytý alias `demo` vede na zákaznici). Server je přeloží na technický e-mail demo účtu a heslo bere z env `DEMO_PASSWORD` (`lib/demo-account.ts`, `lib/demo-accounts.mjs`). Demo účty zakládá produkční build (`scripts/demo-accounts.mjs`) a pojistkou první přihlášení, takže fungují i na preview nasazeních.

Ukázková data (`lib/demo-data.ts`, značka v tabulce `demo_seeded`, data vždy relativně k dnešku): zákaznice Eva dostane po prvním přihlášení celou výchozí sadu – ukázkovou postavu (kreslená ilustrace `seed/postava.svg`), 3 kusy v šatníku ze `seed/` a dva hotové výsledky v galerii (včera a před 3 dny, jeden oblíbený a ohodnocený). Ukázkový e-shop založí při první návštěvě produkty a vymyšlená zkoušení návštěvníků za posledních 14 dní (`lib/shop.ts`, `lib/demo-dates.ts`). Každý jiný nový uživatel bez vlastního oblečení dostane jednou 3 ukázkové kusy do šatníku; fotku postavy si nahraje sám.

**Přegenerovat demo data** – tlačítko na stránce „O tomto demu“ (po přihlášení) a v pohledu e-shopu. Po potvrzení smaže všechna data demo účtů, ukázkového e-shopu a jeho návštěvníků (záznamy i soubory v bucketu) a hned nahraje výchozí sadu znovu (`resetDemoData` v `lib/demo-data.ts`). Účty, data skutečných uživatelů a zpětná vazba zůstávají. E2E test (`e2e/e2e.mjs`) po sobě smaže testovací účet.

## Demo

Stejný text je v appce na stránce „O tomto demu“ (`/o-demu`, odkaz z přihlašovací stránky i z menu).

Virtuální zkoušení oblečení: nahrajete fotku své postavy a vyberete kus oblečení, appka ukáže obrázek „vy v tom“. Je určená pro e-shopy s módou, aby si jejich zákazníci mohli oblečení vyzkoušet před nákupem a méně vraceli. Demo ukazuje obě strany: zákazníka i obchod.

Všechna data v demu jsou vymyšlená: lidé, obchod i produkty.

**Role**

- **Zákaznice Eva** (`zakaznice.eva` / `demo`): Má šatník s oblečením a ukázkovou postavu, zkouší si kusy na sobě a výsledky porovnává v galerii.
- **E-shop Módní dům** (`eshop.modnidum` / `demo`): Vidí své produkty s tlačítkem „Vyzkoušet na sobě“, kolik si je zákazníci zkusili a kód pro vložení na vlastní web.
- **Návštěvník e-shopu** (bez přihlášení): prochází ukázkový e-shop a u produktu si ho vyzkouší na sobě, bez registrace a s malým limitem.

**Co je plně funkční**

- Přihlášení do dema jedním klikem, každá role má vlastní účet.
- Nahrávání fotek postavy a oblečení do soukromého úložiště, šatník s kategoriemi.
- Zkušebna: fronta zkoušek s průběhem a odhadem času, výsledek s posuvníkem před/po, opakování po chybě.
- Galerie: oblíbené, stažení, porovnání dvou výsledků vedle sebe, hodnocení „Vypadá to věrohodně?“.
- Měsíční limit generování na uživatele a denní strop za celou appku.
- Ukázkový e-shop: „Vyzkoušet na sobě“ přímo u produktu bez registrace, vložitelný prvek pro cizí web, přehled zkoušení pro e-shop.
- Zpětná vazba z každé stránky, smazání účtu se všemi fotkami, přegenerování demo dat.

**Co je simulované**

- Samotné generování: místo AI modelu běží ukázkový generátor, který fotku postavy a oblečení jen složí přes sebe a označí nápisem UKÁZKA. Napojení na skutečný model je připravené, zapnutí placené služby zatím nebylo rozhodnuto.
- Ukázková postava je kreslená ilustrace, ne fotka člověka.
- Část zkoušení v přehledu e-shopu je vymyšlená, aby přehled nebyl prázdný; přičítají se k nim skutečná zkoušení z ukázkového e-shopu.

**Co zatím chybí**

- Skutečné AI generování a ověření jeho věrohodnosti.
- Napojení na skutečný e-shop (načtení produktů, košík, nákup) a měření vlivu na prodeje a vratky.
- Účesy a líčení (další fáze).

**Jak demo předvést (5 minut)**

1. Na přihlašovací stránce klikněte na „Vyzkoušet jako zákaznice Eva“.
2. Ve Zkušebně je připravená ukázková postava. Vyberte kus oblečení a klikněte na „Vyzkoušet“: uvidíte frontu, průběh a pak výsledek s posuvníkem před/po.
3. V Galerii označte dva výsledky a dejte „Porovnat vedle sebe“. Výsledek jde stáhnout a ohodnotit.
4. Odhlaste se a otevřete Ukázkový e-shop. U produktu klikněte na „Vyzkoušet na sobě“ a „Použít ukázkovou postavu“: výsledek je přímo u produktu, bez registrace.
5. Přihlaste se jako „e-shop Módní dům“. V sekci Můj obchod uvidíte, kolikrát si zákazníci produkty vyzkoušeli, a kód pro vložení zkoušení na vlastní web.

## Kontext

Co appka řeší a proč. Tahle sekce je zadání pro vývojáře a coding agenty; zbytek README popisuje, co je hotové a jak to spustit.

### Problém
Při nákupu oblečení na internetu člověk neví, jak v něm bude vypadat. Výsledkem je nejistota a vysoký podíl vratek.

### Pro koho
Zákazníkem mají být internetové obchody s módou, hlavně střední; uživatelem je jejich zákazník. Tento prototyp je appka pro koncového uživatele.

### Co má appka dělat
- Moje postava: 1–3 fotky celé postavy s návodem a kontrolním seznamem kvality, výběr aktivní fotky.
- Šatník: fotky oblečení (z obchodu nebo vlastní), kategorie, název, volitelně odkaz do obchodu.
- Zkušebna je jádro: vyberu fotku a kus oblečení, úloha jde do fronty (čeká, generuje se, hotovo nebo chyba s důvodem), výsledek se ukáže vedle originálu s posuvníkem před a po. Průběh, odhad času, opakování po chybě.
- Měsíční limit generování na uživatele s počítadlem.
- Galerie: uložené výsledky, oblíbené, stažení, porovnání dvou vedle sebe („které šaty“).
- Generování přes vyměnitelný adaptér: externí model virtuálního zkoušení a ukázkový režim bez klíče, který jen složí obrázky a označí je jako ukázku.
- Soukromí: fotky jsou soukromé, jasná informace, že se posílají generovací službě, smazání účtu smaže všechny fotky.

### Co záměrně není v rozsahu
- Vlastní modely, účesy a líčení (další fáze, adaptér je na to připravený), napojení na obchody, platby, sdílení, mobilní appka.

### Hotovo, když
1. Nahraju svou fotku podle návodu a dva kusy oblečení.
2. Spustím zkoušení, vidím průběh a pak výsledek s posuvníkem.
3. Výsledky mám v galerii, dva porovnám vedle sebe a stáhnu.
4. Limit se hlídá a v ukázkovém režimu běží celý průchod i bez klíče.

### Kde je potenciál a co má prototyp ověřit
- Přínos kategorie je doložený (vyšší konverze, méně vratek), ale je přeplněná a z velké části zdarma: velké obchody a vyhledávače mají vlastní řešení, hotové doplňky pro obchody mají bezplatné verze.
- Obal nad hotovou službou nemá čím se bránit. Jediný prodejný tvar je nasazení pro české obchody na klíč s měřením přínosu, tedy zakázková práce.
- Hlavní problém oboru není technologie, ale to, že nakupující funkci málo používají (překáží nahrání vlastní fotky).
- Ověřit: je dnešní kvalita dost věrohodná? Zkusil by to zákazník obchodu?
- Rozhodující je přesnost: výsledek musí odpovídat postavě i střihu, ne vypadat jako nalepený obrázek.

### Rizika a hranice
- Skutečné generování je placená služba a v prototypu není zapnuté.
- Fotky lidí jsou citlivé; v seedu jen vlastní nebo volně použitelné obrázky, žádní skuteční lidé.
- Nápad je hodnocený jako málo perspektivní; sledovat a mapovat konkurenci.

### Zásady pro prototyp
- Řeší se hlavní průchod, ne okrajové stavy. Appka má vypadat jako hotový produkt, uvnitř zůstat jednoduchá.
- Nemusí být v produkční kvalitě, ale musí jít snadno hlásit a rychle opravovat chyby.
- Rozhoduje, jestli prototyp ukáže podnikatelský potenciál nápadu.
- Repo je veřejné: žádná tajemství, v seedu jen vymyšlená data.

## Jak to funguje

- **Moje postava** (`/postava`) – 1–3 fotky postavy, jedna aktivní; checklist kvality fotky.
- **Šatník** (`/satnik`) – kusy oblečení s kategorií (top, šaty, kalhoty/sukně, bunda), poznámkou a odkazem do e-shopu.
- **Zkušebna** (`/`) – výběr fotky + kusu → job ve frontě (`queued → processing → done/failed`), stránka `/zkousky/[id]` se každé 2 s ptá na stav (průběh, odhad času, „Zkusit znovu“).
- **Ukázkový e-shop** (`/obchod`, veřejný) – vymyšlený obchod „Módní dům“: produkty s tlačítkem „Vyzkoušet na sobě“. Návštěvník bez registrace nahraje fotku (nebo vezme ukázkovou postavu) a výsledek s posuvníkem uvidí přímo u produktu. Dostane id `host-…` v cookie (`lib/visitor.ts`), jeho fotky a zkoušky leží pod tímto id; limit `SHOP_VISITOR_LIMIT` zkoušení za měsíc (výchozí 5) plus denní strop AI. Produkty jsou kusy oblečení s vlastníkem `shop-modni-dum` (`lib/shop.ts`, `seed/obchod.json`), založí se samy při první návštěvě.
- **Vložitelný prvek** (`/widget/[id]`) – totéž zkoušení bez hlavičky pro `<iframe>` na cizím webu; kód pro vložení najde e-shop u každého produktu.
- **Pohled e-shopu** (`/eshop`, role e-shop) – produkty se zkoušením, kolikrát a kolik různých zákazníků si je vyzkoušelo, odkazy na produktovou stránku a vložitelný prvek.
- **Galerie** (`/galerie`) – hotové výsledky, oblíbené, stažení, porovnání dvou vedle sebe.
- **Limit** – `MONTHLY_LIMIT` generování za kalendářní měsíc (čítač v tabulce `monthly_usage`, smazání zkoušky ho nesníží; nepovedená se nepočítají).
- **Denní strop** – `AI_DAILY_LIMIT_TOTAL` generování za den za všechny uživatele dohromady (výchozí 300, den podle Europe/Prague, tabulka `ai_usage`, `lib/ai-limit.ts`); po vyčerpání „Dnešní limit AI je vyčerpaný, zkus to zítra“.
- **Registrace** jen pro pozvané – env `ALLOWED_EMAILS`: čárkami oddělené e-maily nebo domény s `@` (`jan@firma.cz,@mildblue.cz`); prázdné = nikdo se nezaregistruje, přihlášení existujících účtů funguje dál. Skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` v `app/api/neon-auth-webhook/route.ts` (kontrola v `app/api/auth` jde obejít přímým voláním Neon Auth, dává jen hezčí hlášku); URL webhooku `https://<adresa appky>/api/neon-auth-webhook` se nastavuje v Neon Auth (*Settings → Better Auth → Webhooks*, událost `user.before_create`).
- **Zpětná vazba** – tlačítko „Zpětná vazba“ na každé stránce i bez přihlášení (`components/feedback-button.tsx` → `POST /api/feedback`): typ Chyba / Nápad / Dojem, text s diktováním, nepovinně „Kdo jste“. Samo se přiloží adresa stránky, verze (commit), účet a role, prohlížeč, velikost okna a poslední chyba z konzole – nikdy fotky. Ukládá se do tabulky `feedback` a s env `FEEDBACK_GITHUB_TOKEN` i jako issue do soukromého repa `FEEDBACK_GITHUB_REPO` (výchozí `oom-repa/zpetna-vazba`) se štítkem `ai-moda` (`lib/feedback.ts`). Odkaz `?od=jmeno` se uloží do cookie `od` a přidá se ke všemu, co člověk pošle.
- **Hodnocení výsledků** – u každého výsledku (detail i galerie) „Vypadá to věrohodně?“ 👍/👎, u 👎 důvod jedním klikem (střih / barva a vzor / postava / obličej), tabulka `result_ratings`. Na detailu se nejvýš jednou za návštěvu nabídne výrazná karta s nepovinnou větou a zaškrtávátkem pro přiložení fotek (jen tehdy jdou do issue odkazy na fotky s platností 7 dní). Galerie ukazuje podíl věrohodných podle kategorie oblečení ze všech hodnocení.
- **Soukromí** – každý dotaz filtruje podle přihlášeného uživatele (náhrada RLS), soubory jen přes krátkodobé presigned URL, smazání účtu (`/ucet`) smaže všechny fotky a data.

## Struktura

- `lib/tryon/` – adaptér `TryOnProvider` (`provider.ts`), `replicate.ts` (Replicate API) a `mock.ts` (složí fotku a oblečení do SVG s nápisem UKÁZKA)
- `lib/jobs.ts` – fronta bez běžícího procesu: založení jobu, limit, zpracování stavu (webhook i dotaz klienta), uložení výsledku do bucketu
- `app/api/webhooks/replicate` – dokončení z Replicate (ověřené podpisem jobu v URL); `app/api/jobs/[id]` – stav pro klienta
- `app/actions.ts` – server actions (nahrání, šatník, zkoušení, oblíbené, smazání účtu)
- `lib/storage.ts` – Neon Object Storage; klíče `<userId>/{person,garments,results}/…`
- `e2e/e2e.mjs` – průchod celým tokem v Playwrightu (registrace → postava → šatník → try-on → galerie)
- `migrations/` + `scripts/migrate.mjs` – migrace; `scripts/seed.mjs` + `seed/` – 3 ukázkové kusy (vlastní ilustrace)

## Spuštění

```bash
cp .env.example .env.local   # hodnoty z Neon konzole; bez REPLICATE_API_TOKEN běží mock
npm install
npm run db:migrate
npm run dev                  # zaregistrujte se, pak:
SEED_EMAIL=vas@email.cz npm run db:seed
npm test && npm run lint && npm run build
```

Docker: `docker build -t ai-moda . && docker run -p 3000:3000 --env-file .env.local ai-moda` (při startu proběhnou migrace).

## Výměna provideru / modelu

- **Model:** `TRYON_MODEL_ID` (`owner/name:version` nebo `owner/name`). Vstupy v `lib/tryon/replicate.ts` odpovídají IDM-VTON (`human_img`, `garm_img`, `garment_des`, `category`); jiný model = upravit objekt `input`.
- **Jiná služba:** nový soubor v `lib/tryon/` implementující `TryOnProvider` (`start` založí job a vrátí id, `check` vrátí stav) a zaregistrovat ho v `lib/tryon/index.ts`. Provider dostává `type` – připraveno na fázi 2 (účesy, make-up).
- Webhook Replicate míří na `https://<adresa>/api/webhooks/replicate`; když nedorazí, stav se dotáhne při dotazu klienta.

## Nasazení (Vercel)

Projekt napojený na repo, framework **Next.js** (výslovně), region `fra1`, build command `npm run vercel-build` (migrace + build), proměnné z `.env.example` jako *sensitive* (`ALLOWED_EMAILS` a `AI_DAILY_LIMIT_TOTAL` stačí jako *plain*). V Neonu přidat produkční adresu do *Auth → trusted domains*. Postup: `PLAYBOOK.md` v `oom-repa/factory`.

## TODO: skutečné generování (zatím běží ukázkový generátor)
Rozhodnuto 6. 12. 2026: zatím bez placené služby. Až přijde čas, vybrat poskytovatele a doplnit adaptér v `lib/tryon/`:
- **Replicate** (adaptér hotový): účet + karta + limit útraty, `REPLICATE_API_TOKEN` (Sensitive) a `TRYON_MODEL_ID` ve Vercelu. Pozor: IDM-VTON má licenci CC BY-NC-SA (jen nekomerčně).
- **Google Vertex AI Virtual Try-On** (`virtual-try-on-001`, cca 0,06 USD/obrázek): běží v GCP projektu, který už máme; nový adaptér.
- **FASHN API** (cca 0,075 USD/obrázek, bez free kreditů pro API, start od 7,50 USD) nebo **fal.ai** (FASHN, Kling Kolors aj.; promo kredity pro nové účty).
- **Hugging Face Space IDM-VTON** (zdarma v rámci ZeroGPU kvóty, jen pro testy – nespolehlivé, nekomerční licence).
