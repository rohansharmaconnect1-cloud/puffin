// Read-only live price from Textile FX. Nothing is reserved or traded.
import type { NextRequest } from "next/server";
import { formatUnits } from "viem";
import { LOCAL_SYMBOLS, TOKENS, type LocalSymbol } from "../../../../agent/constants";
import { preview } from "../../../../agent/textile";

export async function GET(req: NextRequest) {
  const amount = req.nextUrl.searchParams.get("amount") ?? "";
  const currency = req.nextUrl.searchParams.get("currency") as LocalSymbol;
  const usd = Number(amount);
  if (!LOCAL_SYMBOLS.includes(currency)) return Response.json({ error: "unknown currency" }, { status: 400 });
  if (!(usd >= 1 && usd <= 1000)) return Response.json({ status: "too_small" });

  try {
    const p = await preview("USDT", currency, usd.toFixed(2));
    if (p.status !== "preview") return Response.json({ status: "unavailable", reason: p.reason });
    const sent = Number(formatUnits(BigInt(p.takerPays), 6));
    const receive = Number(formatUnits(BigInt(p.buyAmount), TOKENS[currency].decimals));
    return Response.json({
      status: "ok",
      receive,
      rate: receive / sent,
      fee: Number(formatUnits(BigInt(p.feeAmount), 6)),
    });
  } catch (e) {
    return Response.json({ status: "error", reason: (e as Error).message }, { status: 502 });
  }
}
