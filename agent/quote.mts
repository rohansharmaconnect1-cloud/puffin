// Read-only: prints live Textile FX rates for the payroll corridors. No funds needed.
import { describe, preview } from "./textile";

for (const buy of ["wBRL", "wMXN"] as const) {
  try {
    console.log(describe(await preview("USDT", buy, "10"), "USDT", buy));
  } catch (e) {
    console.log(`USDT -> ${buy}: ${(e as Error).message}`);
  }
}
