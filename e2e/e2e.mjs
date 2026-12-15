// Spuštění (mimo repo, ve složce s nainstalovaným playwright): BASE=https://… EMAIL=… PASSWORD=… node e2e.mjs
// LOGIN_ONLY=1 pro existující účet. Testovací obrázky vyrábí canvas v prohlížeči.
// E2E: registrace → postava (canvas fotka) → 2 kusy oblečení → try-on (mock) → galerie, porovnání, stažení, oblíbené.
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const BASE = process.env.BASE;
const email = process.env.EMAIL, password = process.env.PASSWORD;
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const browser = await chromium.launch();
const page = await (await browser.newContext({ acceptDownloads: true, viewport: { width: 420, height: 900 } })).newPage();
page.on("pageerror", (e) => log("PAGEERROR", e.message));

// Obrázek vyrobený canvasem v prohlížeči (postava nebo kus oblečení).
async function canvasFile(kind) {
  const b64 = await page.evaluate((kind) => {
    const c = document.createElement("canvas"); c.width = 600; c.height = 800; const g = c.getContext("2d");
    g.fillStyle = "#eee"; g.fillRect(0, 0, 600, 800);
    if (kind === "person") { g.fillStyle = "#c9a27e"; g.beginPath(); g.arc(300, 120, 60, 0, 7); g.fill(); g.fillStyle = "#334"; g.fillRect(220, 190, 160, 300); g.fillRect(230, 490, 60, 280); g.fillRect(310, 490, 60, 280); }
    else { g.fillStyle = kind; g.fillRect(150, 150, 300, 450); g.fillRect(80, 150, 70, 150); g.fillRect(450, 150, 70, 150); }
    return c.toDataURL("image/png").split(",")[1];
  }, kind);
  return { name: `${kind.replace("#", "")}.png`, mimeType: "image/png", buffer: Buffer.from(b64, "base64") };
}

async function waitUsage(step) {
  try { await page.waitForSelector("[data-testid=usage]", { timeout: 20000 }); }
  catch (e) { log(step, "SELHALO", page.url(), (await page.textContent("body")).slice(0, 400)); throw e; }
}
if (!process.env.LOGIN_ONLY) {
  await page.goto(`${BASE}/auth/sign-up`);
  await page.fill('input[name="name"]', "Demo Zkoušející");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click("button:has-text('Zaregistrovat')");
  await waitUsage("1");
  log("1 registrace OK:", await page.textContent("[data-testid=usage]"));
  await page.click("text=Odhlásit"); await page.waitForURL(`${BASE}/`);
}
await page.goto(`${BASE}/auth/sign-in`);
await page.fill('input[name="email"]', email); await page.fill('input[name="password"]', "spatne-heslo-123");
await page.click("form button");
await page.waitForSelector("text=Špatný e-mail nebo heslo"); log("2 špatné heslo hlášeno");
await page.fill('input[name="password"]', password); await page.click("form button");
await waitUsage("2"); log("2 přihlášení OK");

// Postava
await page.goto(`${BASE}/postava`);
await page.waitForSelector("text=Jak vyfotit postavu");
await page.setInputFiles("[data-testid=person-file]", await canvasFile("person"));
await page.waitForSelector("text=Aktivní", { timeout: 20000 });
log("3 fotka postavy nahrána a aktivní:", await page.textContent("text=/\\d\\/3 fotek/"));

// Šatník: 2 kusy
const sfx = String(Date.now()).slice(-4);
for (const [color, name, cat] of [["#b33", `Červené tričko ${sfx}`, "top"], ["#36a", `Modré šaty ${sfx}`, "saty"]]) {
  await page.goto(`${BASE}/satnik`);
  await page.setInputFiles("[data-testid=garment-file]", await canvasFile(color));
  await page.fill('input[name="name"]', name);
  await page.selectOption('select[name="category"]', cat);
  await page.fill('input[name="shop_url"]', "https://eshop.example.cz/kus");
  await page.click("button:has-text('Přidat do šatníku')");
  await page.waitForSelector(`text=${name}`, { timeout: 20000 });
  log("4 šatník:", name);
}

// Zkušebna: 2× try-on
for (const name of [`Červené tričko ${sfx}`, `Modré šaty ${sfx}`]) {
  await page.goto(`${BASE}/`);
  await page.click(`label:has-text("${name}")`);
  await page.click("button:has-text('Vyzkoušet')");
  await page.waitForURL(/\/zkousky\//, { timeout: 20000 });
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    const s = await page.locator("[data-testid=job-status]").textContent().catch(() => null);
    const p = await page.locator("text=/\\d+ % ·/").textContent().catch(() => null);
    if (s) seen.add(`${s} ${p ?? ""}`);
    if (await page.locator("input[aria-label='Posuvník před/po']").count()) break;
    await page.waitForTimeout(1000);
  }
  log("5 průběh:", [...seen].join(" | "));
  await page.waitForSelector("input[aria-label='Posuvník před/po']", { timeout: 10000 });
  await page.locator("input[aria-label='Posuvník před/po']").fill("25");
  log("5 výsledek s posuvníkem před/po:", name, page.url());
  await page.screenshot({ path: `./vysledek-${seen.size}-${name.length}.png` });
}
log("6 před oblíbenými, tlačítka:", (await page.locator("button, a").allTextContents()).join("|"));
await page.click("button:has-text('Do oblíbených')");
await page.waitForSelector("text=V oblíbených"); log("6 oblíbené OK");

// Stažení
const [download] = await Promise.all([page.waitForEvent("download"), page.click("a:has-text('Stáhnout')")]);
const path = await download.path();
const { statSync } = await import("node:fs");
log("7 stažení:", download.suggestedFilename(), statSync(path).size, "B");

// Galerie a porovnání
await page.goto(`${BASE}/galerie`);
const thumbs = page.locator("button[aria-pressed]");
log("8 galerie položek:", await thumbs.count());
await thumbs.nth(0).click(); await thumbs.nth(1).click();
await page.click("text=Porovnat vedle sebe");
await page.waitForSelector("[data-testid=compare] figure >> nth=1");
log("8 porovnání:", (await page.locator("[data-testid=compare] figcaption").allTextContents()).join(" vs "));
await page.screenshot({ path: "./porovnani.png", fullPage: true });
await page.goto(`${BASE}/galerie?oblibene=1`);
log("8 oblíbené v galerii:", await page.locator("ul li").count());

await page.goto(`${BASE}/`);
log("9 limit:", await page.textContent("[data-testid=usage]"));
// Úklid: testovací účet se smaže i se všemi fotkami a záznamy, ať po testu nezůstanou zbytky.
// S LOGIN_ONLY (existující, třeba demo účet) se nemaže – demo uveďte do výchozího stavu tlačítkem „Přegenerovat demo data“.
if (!process.env.LOGIN_ONLY) {
  page.once("dialog", (dialog) => dialog.accept());
  await page.goto(`${BASE}/ucet`);
  await page.click("button:has-text('Smazat účet')");
  await page.waitForURL(`${BASE}/`, { timeout: 20000 });
  log("10 testovací účet smazán");
}
await browser.close();
writeFileSync("./done.txt", "ok");
log("HOTOVO");
