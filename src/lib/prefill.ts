// Reads a payment link's query (/?to=0x..&c=BRL&a=5) into pay-box defaults.
import { isAddress } from "viem";
import type { PayPrefill } from "@/components/PayCard";
import { LOCAL_SYMBOLS, TOKENS, type LocalSymbol } from "../../agent/constants";

export function parsePrefill(sp: Record<string, string | string[] | undefined>): PayPrefill {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) as string | undefined;
  const to = one("to");
  const code = one("c")?.toUpperCase();
  const currency = LOCAL_SYMBOLS.find((s) => TOKENS[s].currency === code) as LocalSymbol | undefined;
  const a = Number(one("a"));
  return {
    to: to && isAddress(to) ? to : undefined,
    currency,
    amount: a >= 1 && a <= 25 ? String(a) : undefined,
    demo: one("demo") === "success",
  };
}
