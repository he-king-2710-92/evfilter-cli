import { buildTopicPositions, formatTopics, type TopicPosition } from "./topics.ts";

export interface BlockRange {
  from: bigint;
  to: bigint;
}

export interface FilterRequest {
  range: BlockRange;
  chunkSize?: number;
  addresses?: string[];
  topicInputs?: string[];
}

export interface LogFilter {
  fromBlock: string;
  toBlock: string;
  address?: string[];
  topics?: TopicPosition[];
}

export const MAX_CHUNK = 100000;
const ADDRESS_RE = /^0x[0-9a-f]{40}$/;

export function parseBlockRange(spec: string): BlockRange {
  const value = spec.trim().replace(/_/g, "");
  const match = /^(\d+)(?:[-:](\d+))?$/.exec(value);
  if (match === null) {
    throw new Error(`block range must look like 18000000-18001000: ${spec}`);
  }
  const from = BigInt(match[1]);
  const to = match[2] === undefined ? from : BigInt(match[2]);
  if (to < from) {
    throw new Error(`range end ${to} is before start ${from}`);
  }
  return { from, to };
}

export function formatQuantity(value: bigint): string {
  if (value < 0n) throw new Error("block numbers cannot be negative");
  return `0x${value.toString(16)}`;
}

export function normalizeAddresses(inputs: string[]): string[] {
  const seen = new Set<string>();
  for (const input of inputs) {
    for (const part of input.split(",")) {
      const value = part.trim().toLowerCase();
      if (value.length === 0) continue;
      if (!ADDRESS_RE.test(value)) {
        throw new Error(`address must be 20 bytes of hex: ${part.trim()}`);
      }
      seen.add(value);
    }
  }
  return [...seen];
}

export function chunkRange(range: BlockRange, size: number = 1000): BlockRange[] {
  if (!Number.isInteger(size) || size < 1 || size > MAX_CHUNK) {
    throw new Error(`chunk size must be an integer between 1 and ${MAX_CHUNK}`);
  }
  const windows: BlockRange[] = [];
  let cursor = range.from;
  while (cursor <= range.to) {
    const end = cursor + BigInt(size) - 1n;
    windows.push({ from: cursor, to: end > range.to ? range.to : end });
    cursor = end + 1n;
  }
  return windows;
}

export function buildFilters(request: FilterRequest): LogFilter[] {
  const addresses = normalizeAddresses(request.addresses ?? []);
  const topics = buildTopicPositions(request.topicInputs ?? []);
  return chunkRange(request.range, request.chunkSize ?? 1000).map((window) => {
    const filter: LogFilter = {
      fromBlock: formatQuantity(window.from),
      toBlock: formatQuantity(window.to),
    };
    if (addresses.length > 0) filter.address = addresses;
    if (topics.length > 0) filter.topics = topics;
    return filter;
  });
}

export function describeFilter(filter: LogFilter): string {
  const address = filter.address === undefined ? "any" : filter.address.join(",");
  const topics = filter.topics === undefined ? "any" : formatTopics(filter.topics);
  return `${filter.fromBlock}-${filter.toBlock} address=${address} topics=${topics}`;
}
