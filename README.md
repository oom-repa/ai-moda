# Zkušebna – AI pro módu

Virtuální zkoušení oblečení: nahraju svou fotku a fotku oblečení, AI vygeneruje fotku „já v tom“. Výsledek se ukáže vedle originálu (posuvník před/po), ukládá se do galerie, dva výsledky jde porovnat vedle sebe. Zadání: https://trello.com/c/W6sfHIdX

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind, Neon Postgres + Drizzle, Neon Auth (e-mail + heslo), Neon Object Storage (privátní bucket, presigned URL). Hosting Vercel (`fra1`), Dockerfile jako záložní cesta.

Vyzkoušení: na přihlašovací stránce stačí jméno `demo` a heslo `demo`; server je přeloží na demo účet `demo@ai-moda-demo.cz` a jeho heslo bere z env `DEMO_PASSWORD` (`lib/demo-account.ts`).

Každý uživatel, který ještě nemá vlastní oblečení, dostane po přihlášení jednou 3 ukázkové kusy do šatníku ze `seed/` (`lib/demo-data.ts`, značka v tabulce `demo_seeded`); fotku postavy si nahraje sám.

## Jak to funguje

- **Moje postava** (`/postava`) – 1–3 fotky postavy, jedna aktivní; checklist kvality fotky.
- **Šatník** (`/satnik`) – kusy oblečení s kategorií (top, šaty, kalhoty/sukně, bunda), poznámkou a odkazem do e-shopu.
- **Zkušebna** (`/`) – výběr fotky + kusu → job ve frontě (`queued → processing → done/failed`), stránka `/zkousky/[id]` se každé 2 s ptá na stav (průběh, odhad času, „Zkusit znovu“).
- **Galerie** (`/galerie`) – hotové výsledky, oblíbené, stažení, porovnání dvou vedle sebe.
- **Limit** – `MONTHLY_LIMIT` generování za kalendářní měsíc (čítač v tabulce `monthly_usage`, smazání zkoušky ho nesníží; nepovedená se nepočítají).
- **Denní strop** – `AI_DAILY_LIMIT_TOTAL` generování za den za všechny uživatele dohromady (výchozí 300, den podle Europe/Prague, tabulka `ai_usage`, `lib/ai-limit.ts`); po vyčerpání „Dnešní limit AI je vyčerpaný, zkus to zítra“.
- **Registrace** jen pro pozvané – env `ALLOWED_EMAILS`: čárkami oddělené e-maily nebo domény s `@` (`jan@firma.cz,@mildblue.cz`); prázdné = nikdo se nezaregistruje, přihlášení existujících účtů funguje dál. Skutečnou kontrolu dělá blokující webhook Neon Auth `user.before_create` v `app/api/neon-auth-webhook/route.ts` (kontrola v `app/api/auth` jde obejít přímým voláním Neon Auth, dává jen hezčí hlášku); URL webhooku `https://<adresa appky>/api/neon-auth-webhook` se nastavuje v Neon Auth (*Settings → Better Auth → Webhooks*, událost `user.before_create`).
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
