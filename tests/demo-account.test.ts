import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_ACCOUNTS, DEMO_EMAIL, demoAccountByLogin, resolveDemoLogin, roleOf } from "../lib/demo-account.ts";

const secret = "vymyslene-heslo-pro-test";

test("každá role má vlastní demo účet s vlastním jménem", () => {
  assert.deepEqual(DEMO_ACCOUNTS.map((a) => a.role).sort(), ["eshop", "zakaznice"]);
  assert.equal(new Set(DEMO_ACCOUNTS.map((a) => a.login)).size, DEMO_ACCOUNTS.length);
  assert.equal(new Set(DEMO_ACCOUNTS.map((a) => a.email)).size, DEMO_ACCOUNTS.length);
});

test("demo jméno + demo se přeloží na demo účet dané role", () => {
  for (const account of DEMO_ACCOUNTS) {
    assert.deepEqual(resolveDemoLogin(account.login, "demo", secret), { email: account.email, password: secret });
    assert.deepEqual(resolveDemoLogin(` ${account.login.toUpperCase()} `, "demo", secret), { email: account.email, password: secret });
  }
});

test("skrytý alias demo vede na zákaznici", () => {
  assert.deepEqual(resolveDemoLogin("demo", "demo", secret), { email: DEMO_EMAIL, password: secret });
  assert.equal(demoAccountByLogin("demo")?.role, "zakaznice");
});

test("ostatní přihlášení a chybějící heslo zůstanou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("demo", "spatne", secret), { email: "demo", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "demo", secret), { email: "jan@firma.cz", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", undefined), { email: "demo", password: "demo" });
  assert.deepEqual(resolveDemoLogin("eshop.modnidum", "demo", ""), { email: "eshop.modnidum", password: "demo" });
});

test("role podle e-mailu: demo e-shop, jinak zákazník", () => {
  const eshop = DEMO_ACCOUNTS.find((a) => a.role === "eshop")!;
  assert.equal(roleOf(eshop.email), "eshop");
  assert.equal(roleOf(eshop.email.toUpperCase()), "eshop");
  assert.equal(roleOf(DEMO_EMAIL), "zakaznice");
  assert.equal(roleOf("jan@firma.cz"), "zakaznice");
  assert.equal(roleOf(null), "zakaznice");
});
