import assert from "node:assert/strict";
import { test } from "node:test";
import { predictionState } from "../lib/tryon/replicate.ts";

test("stav predikce z Replicate → stav jobu", () => {
  assert.deepEqual(predictionState({ id: "x", status: "starting" }), { status: "queued" });
  assert.deepEqual(predictionState({ id: "x", status: "processing" }), { status: "processing" });
  assert.deepEqual(predictionState({ id: "x", status: "succeeded", output: "https://r.test/a.png" }), {
    status: "done",
    image: { url: "https://r.test/a.png" },
  });
  assert.deepEqual(predictionState({ id: "x", status: "succeeded", output: ["https://r.test/b.png"] }), {
    status: "done",
    image: { url: "https://r.test/b.png" },
  });
  assert.deepEqual(predictionState({ id: "x", status: "failed", error: "NSFW" }), { status: "failed", error: "NSFW" });
});
