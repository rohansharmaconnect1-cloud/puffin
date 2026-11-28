// Textile FX client. preview() is read-only: nothing is signed, reserved or traded.
import { formatUnits, parseUnits } from "viem";
import { CHAIN_ID, TEXTILE_API, TOKENS, type TokenSymbol } from "./constants";

export type Preview = {
  status: "preview" | "no_quote";
  sellAmount: string;
  buyAmount: string;
  feeAmount: string;
  takerPays: string;
  rateRay?: string;
  reason?: string;
};

export async function preview(sell: TokenSymbol, buy: TokenSymbol, amount: string): Promise<Preview> {
  const res = await fetch(`${TEXTILE_API}/rfq/preview`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chainId: CHAIN_ID,
      sellToken: TOKENS[sell].address,
      buyToken: TOKENS[buy].address,
      sellAmount: parseUnits(amount, TOKENS[sell].decimals).toString(),
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`Textile ${res.status}: ${JSON.stringify(json.error ?? json)}`);
  return (json.data ?? json) as Preview;
}

export function describe(p: Preview, sell: TokenSymbol, buy: TokenSymbol) {
  if (p.status !== "preview") return `No quote right now (${p.reason ?? "unknown reason"})`;
  const s = Number(formatUnits(BigInt(p.takerPays), TOKENS[sell].decimals));
  const b = Number(formatUnits(BigInt(p.buyAmount), TOKENS[buy].decimals));
  const fee = Number(formatUnits(BigInt(p.feeAmount), TOKENS[sell].decimals));
  return `${s.toFixed(2)} ${sell} -> ${b.toFixed(2)} ${buy}  (rate ${(b / s).toFixed(4)}, fee ${fee.toFixed(4)} ${sell})`;
}
