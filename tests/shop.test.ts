import assert from "node:assert/strict";
import { test } from "node:test";
import { isVisitorId, SAMPLE_PERSON_KEY, SHOP_ID, visitorLimit } from "../lib/shop-config.ts";

test("id návštěvníka e-shopu: jen host-<uuid>", () => {
  assert.equal(isVisitorId("host-0f8fad5b-d9cb-469f-a165-70867728950e"), true);
  assert.equal(isVisitorId("0f8fad5b-d9cb-469f-a165-70867728950e"), false);
  assert.equal(isVisitorId("host-../neco"), false);
  assert.equal(isVisitorId(SHOP_ID), false);
  assert.equal(isVisitorId(undefined), false);
});

test("limit návštěvníka: kladné celé číslo z env, jinak 5", () => {
  assert.equal(visitorLimit(undefined), 5);
  assert.equal(visitorLimit("3"), 3);
  assert.equal(visitorLimit("0"), 5);
  assert.equal(visitorLimit("abc"), 5);
});

test("ukázková postava leží ve složce e-shopu", () => {
  assert.ok(SAMPLE_PERSON_KEY.startsWith(`${SHOP_ID}/person/`));
});
