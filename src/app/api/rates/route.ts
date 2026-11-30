// Live rates for every corridor ($10 previews), cached briefly.
import { formatUnits } from "viem";
import { LOCAL_SYMBOLS, TOKENS } from "../../../../agent/constants";
import { preview } from "../../../../agent/textile";

type Rate = { symbol: string; country?: string; flag?: string; iso?: string; currency: string; rate: number | null };
let cache: { at: number; rates: Rate[] } | null = null;

export async function GET() {
  if (cache && Date.now() - cache.at < 30_000) return Response.json(cache.rates);
  const rates = await Promise.all(
    LOCAL_SYMBOLS.map(async (symbol): Promise<Rate> => {
      const t = TOKENS[symbol];
      try {
        const p = await preview("USDT", symbol, "10");
        if (p.status !== "preview") return { symbol, country: t.country, flag: t.flag, iso: t.iso, currency: t.currency, rate: null };
        const rate = Number(formatUnits(BigInt(p.buyAmount), t.decimals)) / Number(formatUnits(BigInt(p.takerPays), 6));
        return { symbol, country: t.country, flag: t.flag, iso: t.iso, currency: t.currency, rate };
      } catch {
        return { symbol, country: t.country, flag: t.flag, iso: t.iso, currency: t.currency, rate: null };
      }
    }),
  );
  cache = { at: Date.now(), rates };
  return Response.json(rates);
}
