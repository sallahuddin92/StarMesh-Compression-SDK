import assert from "node:assert/strict";
import test from "node:test";
import { benchmarkSmBytes } from "../src/index.js";

test("compression ratio benchmark is stable", () => {
  const payload = Buffer.from(JSON.stringify({
    items: Array.from({ length: 100 }, (_, index) => ({ id: index, name: `item-${index}`, active: index % 2 === 0 }))
  }, null, 2));

  const result = benchmarkSmBytes(payload, {
    iterations: 3,
    contentType: "application/json"
  });

  assert.equal(result.iterations, 3);
  assert.ok(result.containerBytes > 0);
  assert.ok(result.compressionRatio >= 0);
  assert.equal(typeof result.encodeAvgMs, "number");
  assert.equal(typeof result.decodeAvgMs, "number");
});
