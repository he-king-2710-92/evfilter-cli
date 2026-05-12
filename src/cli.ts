import { pathToFileURL } from "node:url";

import { buildFilters, describeFilter, parseBlockRange } from "./filter.ts";

const USAGE = [
  "evfilter <start[-end]> [options]",
  "",
  "Options:",
  "  --topic <list>     topic filter, comma separated OR list (repeatable, max 4)",
  "  --address <list>   contract address, comma separated (repeatable)",
  "  --chunk <n>        blocks per eth_getLogs window (default 1000, max 100000)",
  "  --json             print the filter objects as JSON",
  "  --help             show this message",
].join("\n");

export interface CliOptions {
  range: string | null;
  topics: string[];
  addresses: string[];
  chunk: number;
  json: boolean;
  help: boolean;
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    range: null,
    topics: [],
    addresses: [],
    chunk: 1000,
    json: false,
    help: false,
  };
  let index = 0;
  while (index < argv.length) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
      index += 1;
      continue;
    }
    if (arg === "--json") {
      options.json = true;
      index += 1;
      continue;
    }
    if (arg === "--topic" || arg === "--address" || arg === "--chunk") {
      const value = argv[index + 1];
      if (value === undefined) throw new Error(`${arg} needs a value`);
      if (arg === "--topic") {
        options.topics.push(value);
      } else if (arg === "--address") {
        options.addresses.push(value);
      } else {
        const chunk = Number(value);
        if (!Number.isInteger(chunk) || chunk < 1) {
          throw new Error(`--chunk must be a positive integer: ${value}`);
        }
        options.chunk = chunk;
      }
      index += 2;
      continue;
    }
    if (arg.startsWith("-")) throw new Error(`unknown flag: ${arg}`);
    if (options.range !== null) throw new Error(`unexpected argument: ${arg}`);
    options.range = arg;
    index += 1;
  }
  return options;
}

export function main(argv: string[]): number {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    return 2;
  }
  if (options.help) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  if (options.range === null) {
    process.stderr.write(`missing block range\n${USAGE}\n`);
    return 2;
  }
  try {
    const filters = buildFilters({
      range: parseBlockRange(options.range),
      chunkSize: options.chunk,
      addresses: options.addresses,
      topicInputs: options.topics,
    });
    if (options.json) {
      process.stdout.write(`${JSON.stringify(filters, null, 2)}\n`);
    } else {
      for (const filter of filters) {
        process.stdout.write(`${describeFilter(filter)}\n`);
      }
    }
    return 0;
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2)));
}
