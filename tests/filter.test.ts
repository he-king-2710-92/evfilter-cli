import test from "node:test";
import assert from "node:assert/strict";

import {
  buildFilters,
  chunkRange,
  describeFilter,
  formatQuantity,
  normalizeAddresses,
  parseBlockRange,
} from "../src/filter.ts";
import { buildTopicPositions, parseTopicList } from "../src/topics.ts";
import { parseArgs } from "../src/cli.ts";

const TRANSFER = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const WALLET = "0x00000000000000000000000000000000000000aa";

test("parses a single block", () => {
  assert.deepEqual(parseBlockRange("18000000"), { from: 18000000n, to: 18000000n });
});

test("parses a window with underscores", () => {
  assert.deepEqual(parseBlockRange("18_000_000-18_001_000"), { from: 18000000n, to: 18001000n });
});

test("rejects reversed windows", () => {
  assert.throws(() => parseBlockRange("200-100"), /before start/);
});

test("formats quantities as hex", () => {
  assert.equal(formatQuantity(18000000n), "0x112a880");
});

test("chunks cover the whole window", () => {
  const windows = chunkRange({ from: 10n, to: 19n }, 4);
  assert.deepEqual(windows, [
    { from: 10n, to: 13n },
    { from: 14n, to: 17n },
    { from: 18n, to: 19n },
  ]);
});

test("normalizes and dedupes addresses", () => {
  const addresses = normalizeAddresses([WALLET.toUpperCase().replace("0X", "0x"), WALLET]);
  assert.deepEqual(addresses, [WALLET]);
});

test("rejects short addresses", () => {
  assert.throws(() => normalizeAddresses(["0xabc"]), /20 bytes/);
});

test("treats a star as wildcard", () => {
  assert.deepEqual(parseTopicList("*"), [null]);
});

test("rejects malformed topics", () => {
  assert.throws(() => parseTopicList("0xdd"), /32 bytes/);
});

test("caps topic positions at four", () => {
  assert.throws(
    () => buildTopicPositions([TRANSFER, TRANSFER, TRANSFER, TRANSFER, TRANSFER]),
    /four/,
  );
});

test("builds one filter per window", () => {
  const filters = buildFilters({
    range: { from: 100n, to: 103n },
    chunkSize: 2,
    addresses: [WALLET],
    topicInputs: [TRANSFER],
  });
  assert.equal(filters.length, 2);
  assert.deepEqual(filters[0], {
    fromBlock: "0x64",
    toBlock: "0x65",
    address: [WALLET],
    topics: [[TRANSFER]],
  });
  assert.equal(describeFilter(filters[0]), `0x64-0x65 address=${WALLET} topics=${TRANSFER}`);
});

test("omits empty address and topic fields", () => {
  const filters = buildFilters({ range: { from: 5n, to: 5n } });
  assert.deepEqual(filters, [{ fromBlock: "0x5", toBlock: "0x5" }]);
});

test("collects repeated cli flags", () => {
  const options = parseArgs([
    "18000000-18001000",
    "--topic",
    TRANSFER,
    "--topic",
    "*",
    "--chunk",
    "250",
    "--json",
  ]);
  assert.equal(options.range, "18000000-18001000");
  assert.deepEqual(options.topics, [TRANSFER, "*"]);
  assert.equal(options.chunk, 250);
  assert.equal(options.json, true);
});

test("rejects unknown cli flags", () => {
  assert.throws(() => parseArgs(["--nope"]), /unknown flag/);
});
