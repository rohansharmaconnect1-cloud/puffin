// Textile FX client (https://fx-docs.textilecredit.com/api/v2/rfq.html).
// preview() is read-only. firmQuote() reserves a quote for the agent wallet. execute() spends money.
import { randomBytes } from "node:crypto";
import { encodeFunctionData, erc20Abi, formatUnits, parseUnits, toHex, type Address, type Hex } from "viem";
import type { LocalAccount } from "viem/accounts";
import { CHAIN_ID, TEXTILE_API, TEXTILE_REACTOR, TOKENS, type TokenSymbol } from "./constants";

export type Preview = {
  status: "preview" | "no_quote";
  sellAmount: string;
  buyAmount: string;
  feeAmount: string;
  takerPays: string;
  rateRay?: string;
  reason?: string;
};

type Tx = { to: Address; data: Hex; value: string; chainId: number };
export type FirmQuote = {
  rfqId: string;
  claimToken: string;
  status: "quoted" | "no_quote";
  reason?: string;
  retryAfterMs?: number;
  quote?: { buyAmount: string; takerPays: string; feeAmount: string; reactor: Address; expiresAt: string | number };
  transactions?: { approval?: Tx; swap: Tx };
};

async function post<T>(path: string, body: unknown): Promise<{ status: number; json: { data?: T; error?: { code: string; message: string; details?: { reason?: string } } } }> {
  const res = await fetch(`${TEXTILE_API}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
}

const units = (sym: TokenSymbol, amount: string) => parseUnits(amount, TOKENS[sym].decimals).toString();

export async function preview(sell: TokenSymbol, buy: TokenSymbol, amount: string): Promise<Preview> {
  const { status, json } = await post<Preview>("/rfq/preview", {
    chainId: CHAIN_ID,
    sellToken: TOKENS[sell].address,
    buyToken: TOKENS[buy].address,
    sellAmount: units(sell, amount),
  });
  if (status !== 200) throw new Error(`Textile preview ${status}: ${JSON.stringify(json.error ?? json)}`);
  return (json.data ?? json) as Preview;
}

export function describe(p: Preview, sell: TokenSymbol, buy: TokenSymbol) {
  if (p.status !== "preview") return `No quote right now (${p.reason ?? "unknown reason"})`;
  const s = Number(formatUnits(BigInt(p.takerPays), TOKENS[sell].decimals));
  const b = Number(formatUnits(BigInt(p.buyAmount), TOKENS[buy].decimals));
  const fee = Number(formatUnits(BigInt(p.feeAmount), TOKENS[sell].decimals));
  return `${s.toFixed(2)} ${sell} -> ${b.toFixed(2)} ${buy}  (rate ${(b / s).toFixed(4)}, fee ${fee.toFixed(4)} ${sell})`;
}

// EIP-712 "Textile Taker Control" v1 proof that the agent controls its wallet. Moves no funds.
async function takerProof(account: LocalAccount) {
  const nonce = toHex(randomBytes(32));
  const issuedAt = Date.now(); // Unix milliseconds
  const signature = await account.signTypedData({
    domain: { name: "Textile Taker Control", version: "1", chainId: CHAIN_ID },
    types: {
      TakerControl: [
        { name: "taker", type: "address" },
        { name: "chainId", type: "uint256" },
        { name: "nonce", type: "bytes32" },
        { name: "issuedAt", type: "uint256" },
      ],
    },
    primaryType: "TakerControl",
    message: { taker: account.address, chainId: BigInt(CHAIN_ID), nonce, issuedAt: BigInt(issuedAt) },
  });
  return { nonce, issuedAt, signature };
}

// Firm quote for the agent wallet. The wallet must already hold the sell token.
export async function firmQuote(account: LocalAccount, sell: TokenSymbol, buy: TokenSymbol, amount: string): Promise<FirmQuote> {
  const body = {
    chainId: CHAIN_ID,
    sellToken: TOKENS[sell].address,
    buyToken: TOKENS[buy].address,
    sellAmount: units(sell, amount),
    taker: account.address,
    takerProof: await takerProof(account),
  };
  const { status, json } = await post<FirmQuote>("/rfq/request", body);
  if (status !== 200) {
    const reason = json.error?.details?.reason ?? json.error?.code;
    throw new Error(`Textile request ${status} (${reason}): ${json.error?.message ?? JSON.stringify(json)}`);
  }
  return json.data as FirmQuote;
}

// Builds the calls to execute a firm quote: an exact approval when needed, then the swap.
// Returns them for the caller to send, so the caller controls signing and tagging.
export function planExecution(q: FirmQuote, sell: TokenSymbol, currentAllowance: bigint) {
  if (q.status !== "quoted" || !q.quote || !q.transactions) throw new Error(`No firm quote: ${q.reason}`);
  const { quote, transactions } = q;
  if (quote.reactor.toLowerCase() !== TEXTILE_REACTOR.toLowerCase())
    throw new Error(`Unexpected reactor ${quote.reactor}; refusing to approve it`);
  if (transactions.swap.to.toLowerCase() !== TEXTILE_REACTOR.toLowerCase())
    throw new Error(`Swap target ${transactions.swap.to} is not the known reactor`);

  const takerPays = BigInt(quote.takerPays);
  const calls: { to: Address; data: Hex; label: string }[] = [];
  if (currentAllowance < takerPays) {
    const token = TOKENS[sell].address;
    // USDT-style tokens reject changing a nonzero allowance, so reset to 0 first.
    if (currentAllowance > 0n)
      calls.push({ to: token, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [quote.reactor, 0n] }), label: "reset approval" });
    calls.push({ to: token, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [quote.reactor, takerPays] }), label: "approve" });
  }
  calls.push({ to: transactions.swap.to, data: transactions.swap.data, label: "swap" });
  return { calls, takerPays, expectedBuy: BigInt(quote.buyAmount), expiresAt: new Date(quote.expiresAt).getTime() };
}

export async function submitTxHash(q: FirmQuote, txHash: Hex) {
  await fetch(`${TEXTILE_API}/rfq/${q.rfqId}/submit`, {
    method: "POST",
    headers: { "content-type": "application/json", "X-Rfq-Claim": q.claimToken },
    body: JSON.stringify({ txHash }),
  }).catch(() => undefined);
}
