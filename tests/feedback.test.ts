import assert from "node:assert/strict";
import { test } from "node:test";
import { isFeedbackKind, isRatingReason, issueBody, issueTitle, plausibilityByCategory } from "../lib/feedback-format.ts";

test("podíl věrohodných podle kategorie, v daném pořadí", () => {
  const stats = plausibilityByCategory(
    [
      { category: "saty", plausible: true },
      { category: "top", plausible: false },
      { category: "saty", plausible: false },
      { category: "saty", plausible: true },
      { category: "top", plausible: true },
    ],
    ["top", "saty"],
  );
  assert.deepEqual(stats, [
    { category: "top", total: 2, plausible: 1, share: 50 },
    { category: "saty", total: 3, plausible: 2, share: 67 },
  ]);
  assert.deepEqual(plausibilityByCategory([]), []);
});

test("issue obsahuje kontext, fotky jen když jsou přiložené", () => {
  const base = { kind: "hodnoceni" as const, message: "Rukávy jsou divné", author: "Jana", userEmail: "demo@ai-moda-demo.cz", userRole: "demo" };
  const rating = { plausible: false, reason: "strih" as const, category: "Šaty" };
  assert.equal(issueTitle({ ...base, rating }), "[Hodnocení výsledku] 👎 Šaty – Střih");
  const body = issueBody({ ...base, rating, pageUrl: "https://x/zkousky/1" });
  assert.match(body, /Rukávy jsou divné/);
  assert.match(body, /\| Kdo \| Jana \|/);
  assert.match(body, /demo@ai-moda-demo.cz \(demo\)/);
  assert.doesNotMatch(body, /Fotky/);
  assert.match(issueBody({ ...base, photos: [{ label: "Výsledek", url: "https://s/r" }] }), /\[Výsledek\]\(https:\/\/s\/r\)/);
  assert.equal(issueTitle({ kind: "napad", message: "Přidat boty\ndalší řádek" }), "[Nápad] Přidat boty");
});

test("validace typu a důvodu", () => {
  assert.ok(isFeedbackKind("chyba"));
  assert.ok(!isFeedbackKind("spam"));
  assert.ok(isRatingReason("oblicej"));
  assert.ok(!isRatingReason("boty"));
});
