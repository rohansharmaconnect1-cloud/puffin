// Public proof: every real payout, read from Puffin's records and checked on Celo. Server-only.
import { verifyTx } from "@celo/attribution-tags";
import { createPublicClient, erc20Abi, formatUnits, http, type Address, type Hex } from "viem";
import { celo } from "viem/chains";
import { CELO_RPC, TOKENS, type LocalSymbol } from "../../agent/constants";
import { listDelivered } from "./store";

export const AGENT_ADDRESS: Address = "0x0251928992f437bAac3E9D665590c28dFBAE350C";
export const AGENT_ID = 10183;
const TAG = process.env.ATTRIBUTION_CODE || "celo_20d8b810d7d1";

const chain = createPublicClient({ chain: celo, transport: http(CELO_RPC) });

export type Payout = {
  number: string; // receipt number, e.g. PF-7877-CE73
  date: number;
  amountUsd: number;
  received: number;
  currency: LocalSymbol;
  recipient: string;
  paymentHash?: string; // the sender's USD₮ transfer (site payments)
  swapHash?: string;
  payoutHash: string;
  via: "site" | "agent";
  receiptId?: string;
};

// Payouts the agent made from the command line before the site's pay flow went live.
// Public data from Celo mainnet.
const EARLIER: Payout[] = [
  {
    number: "",
    date: Date.UTC(2026, 11, 1, 14, 0),
    amountUsd: 10,
    received: 14454.56,
    currency: "cNGN",
    recipient: "0x62Cab311bdd8811146Cc9dA145ed47ca5A88307f",
    paymentHash: "0xec53743268e3028e989c508c875f2b495c7ed7442b76da5d388ff7cc509e8204",
    swapHash: "0x513eb06e87dd950f7c741515560eff9edf4e1714f033a495743913bcfe4b50e1",
    payoutHash: "0x7877ce73f4298e34725032eb55364e9e57a4ccd3bfe25976e7aa4a4c664fbee5",
    via: "agent",
  },
  {
    number: "",
    date: Date.UTC(2026, 10, 29, 20, 0),
    amountUsd: 1,
    received: 5.64,
    currency: "wBRL",
    recipient: "0xff0a657156A156Be29155675A14fB2134D3FbD10",
    swapHash: "0xfa669013fdb420645b23dc1a1d6c8ed3d6cfda8ad73f7c03408a5953e0613079",
    payoutHash: "0xb51f80bceb2c9e6e0861124db59cc61ec44fcb7cf239e7ecdbe65f45001f6846",
    via: "agent",
  },
];

export const receiptNumber = (hash: string) => `PF-${hash.slice(2, 6)}-${hash.slice(6, 10)}`.toUpperCase();

export async function allPayouts(): Promise<Payout[]> {
  const fromSite: Payout[] = (await listDelivered()).filter((p) => p.payoutHash).map((p) => ({
    number: "",
    date: p.createdAt,
    amountUsd: Number(p.amountUsd),
    received: Number(p.received ?? 0),
    currency: p.currency as LocalSymbol,
    recipient: p.recipient,
    paymentHash: p.id,
    swapHash: p.swapHash,
    payoutHash: p.payoutHash!,
    via: "site",
    receiptId: p.id,
  }));
  const seen = new Set(fromSite.map((p) => p.payoutHash.toLowerCase()));
  return [...fromSite, ...EARLIER.filter((p) => !seen.has(p.payoutHash.toLowerCase()))]
    .map((p) => ({ ...p, number: receiptNumber(p.payoutHash) }))
    .sort((a, b) => b.date - a.date);
}

// True when the transaction carries Puffin's hackathon attribution tag (ERC-8021).
export async function isTagged(hash: string): Promise<boolean | null> {
  try {
    const r = await Promise.race([
      verifyTx({ client: chain, hash: hash as Hex } as never),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 6000)),
    ]);
    return r ? (r as { codes: string[] }).codes.includes(TAG) : null;
  } catch {
    return null;
  }
}

export async function agentStatus() {
  try {
    const [celoWei, usdt, block] = await Promise.all([
      chain.getBalance({ address: AGENT_ADDRESS }),
      chain.readContract({ address: TOKENS.USDT.address, abi: erc20Abi, functionName: "balanceOf", args: [AGENT_ADDRESS] }),
      chain.getBlock(),
    ]);
    const celo = Number(formatUnits(celoWei, 18));
    return {
      online: true,
      celo,
      usdt: Number(formatUnits(usdt, TOKENS.USDT.decimals)),
      // About 0.005 CELO covers one full payment (approve, swap, payout).
      paymentsOfGasLeft: Math.floor(celo / 0.005),
      blockTime: Number(block.timestamp) * 1000,
    };
  } catch {
    return { online: false as const };
  }
}
