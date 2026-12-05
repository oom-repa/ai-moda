import assert from "node:assert/strict";
import { test } from "node:test";
import { bodyArea, isCategory, monthlyLimit, monthStart, progressPercent, secondsLeft } from "../lib/fashion.ts";

test("kategorie se mapují na oblast těla pro try-on model", () => {
  assert.equal(bodyArea("top"), "upper_body");
  assert.equal(bodyArea("bunda"), "upper_body");
  assert.equal(bodyArea("saty"), "dresses");
  assert.equal(bodyArea("kalhoty_sukne"), "lower_body");
  assert.ok(isCategory("saty"));
  assert.ok(!isCategory("klobouk"));
});

test("měsíční limit: výchozí 20, jinak z env", () => {
  assert.equal(monthlyLimit(undefined), 20);
  assert.equal(monthlyLimit("5"), 5);
  assert.equal(monthlyLimit("nesmysl"), 20);
  assert.equal(monthStart(new Date("2026-12-24T10:00:00Z")).toISOString(), "2026-12-01T00:00:00.000Z");
});

test("průběh: roste s časem, do konce nepřekročí 95 %", () => {
  assert.equal(progressPercent("queued", 0, 10_000), 0);
  assert.equal(progressPercent("processing", 5_000, 10_000), 40);
  assert.ok(progressPercent("processing", 60_000, 10_000) <= 95);
  assert.equal(progressPercent("done", 1_000, 10_000), 100);
  assert.equal(secondsLeft(4_000, 10_000), 6);
  assert.equal(secondsLeft(20_000, 10_000), 0);
});
