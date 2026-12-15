import assert from "node:assert/strict";
import { test } from "node:test";
import { daysAgo, SHOP_ACTIVITY_DAYS } from "../lib/demo-dates.ts";

const now = new Date(2026, 11, 15, 18, 0);

test("daysAgo počítá od dneška a dnešek nikdy není v budoucnosti", () => {
  assert.equal(daysAgo(3, now).getDate(), 12);
  assert.equal(daysAgo(3, now).getHours(), 15);
  assert.ok(daysAgo(0, now) <= now);
  const morning = new Date(2026, 11, 15, 8, 0);
  assert.ok(daysAgo(0, morning) < morning);
  assert.equal(daysAgo(0, morning).getDate(), 15);
});

test("vymyšlená aktivita e-shopu je za posledních 14 dní", () => {
  for (const days of SHOP_ACTIVITY_DAYS) for (const d of days) assert.ok(d >= 0 && d < 14);
});
