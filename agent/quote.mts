// Read-only: prints live Textile FX rates for every supported currency. No funds needed.
//   npm run quote            ($10 each)
//   npm run quote -- 25      ($25 each)
import { LOCAL_SYMBOLS, TOKENS } from "./constants";
import { describe, preview } from "./textile";

const amount = process.argv[2] ?? "10";
for (const sym of LOCAL_SYMBOLS) {
  const label = `${TOKENS[sym].flag} ${TOKENS[sym].country}`.padEnd(14);
  try {
    console.log(label, describe(await preview("USDT", sym, amount), "USDT", sym));
  } catch (e) {
    console.log(label, (e as Error).message);
  }
}
