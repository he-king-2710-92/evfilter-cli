# evfilter-cli

`evfilter` turns a block window plus topic and address lists into `eth_getLogs` filter objects. It validates every hex value, splits wide ranges into chunked windows, and prints a table or JSON.

## Quick start

```sh
git clone https://github.com/he-king-2710-92/evfilter-cli
cd evfilter-cli
node --experimental-strip-types src/cli.ts 18000000-18001000 --topic 0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef --chunk 500
```

One line per window, block numbers in hex:

```
0x112a880-0x112aa73 address=any topics=0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef
0x112aa74-0x112ac67 address=any topics=0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef
0x112ac68-0x112ac68 address=any topics=0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef
```

## Flags

| Flag | Argument | Default | Behaviour |
| --- | --- | --- | --- |
| `--topic` | hex list | none | Comma separated OR list, repeatable up to four positions. `*` matches anything. |
| `--address` | address list | any | Comma separated, lowercased and deduplicated. |
| `--chunk` | 1..100000 | 1000 | Blocks per `eth_getLogs` window. |
| `--json` | none | off | Print the filter array instead of the table. |
| `--help` | none | off | Print usage. |

The positional argument is the block window: `18000000` or `18000000-18001000`. Underscores are stripped, so `18_000_000` works as well.

## JSON output

```sh
node --experimental-strip-types src/cli.ts 18000000-18000500 --json
```

```json
[
  {
    "fromBlock": "0x112a880",
    "toBlock": "0x112aa74"
  }
]
```

Empty address and topic inputs are dropped rather than sent as empty arrays, so the node applies its own defaults.

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | filters printed |
| 2 | bad flag, bad hex, reversed range, or chunk outside 1..100000 |

## Tests

```sh
npm test
```

The suite runs on `node:test` with no third-party packages; pass `--experimental-strip-types` if you invoke it by hand.

## Layout

- `src/topics.ts` parses topic lists into position arrays
- `src/filter.ts` parses ranges, chunks windows, builds filters
- `src/cli.ts` argument parsing and output
