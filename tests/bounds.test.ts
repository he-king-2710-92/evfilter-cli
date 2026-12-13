import test from "node:test";
import assert from "node:assert/strict";

import { MAX_CHUNK, chunkRange, parseBlockRange } from "../src/filter.ts";

test("rejects zero chunk size", () => {
  assert.throws(() => chunkRange({ from: 1n, to: 10n }, 0), /between 1 and/);
});

test("rejects chunk sizes above the cap", () => {
  assert.throws(() => chunkRange({ from: 1n, to: 10n }, MAX_CHUNK + 1), /between 1 and/);
});

test("rejects malformed ranges", () => {
  assert.throws(() => parseBlockRange("latest"), /must look like/);
});

test("accepts a colon separator", () => {
  assert.deepEqual(parseBlockRange("100:120"), { from: 100n, to: 120n });
});
