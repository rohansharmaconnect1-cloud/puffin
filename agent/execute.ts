// The agent's core job: convert USD₮ it holds into a local stablecoin on Textile FX and pay the
// recipient exactly what the swap delivered. Every transaction is tagged (see chain.ts).
import { encodeFunctionData, erc20Abi, parseUnits, type Address, type Hex } from "viem";
import { TOKENS, type LocalSymbol } from "./constants";
import { agent, allowance, balanceOf, publicClient, walletClient } from "./chain";
import { firmQuote, planExecution, submitTxHash } from "./textile";

export const MIN_USD = 1;
export const MAX_USD = 25;

export type PayoutResult = {
  rfqId: string;
  received: bigint;
  approveHashes: Hex[];
  swapHash: Hex;
  payoutHash: Hex;
};

export async function convertAndPay(opts: {
  to: Address;
  amount: string; // USD₮, decimal string
  currency: LocalSymbol;
  log?: (msg: string) => void;
}): Promise<PayoutResult> {
  const { to, amount, currency } = opts;
  const log = opts.log ?? (() => {});
  const usd = Number(amount);
  if (!(usd >= MIN_USD && usd <= MAX_USD)) throw new Error(`Amount must be between ${MIN_USD} and ${MAX_USD} USD₮`);
  if (to.toLowerCase() === agent.address.toLowerCase()) throw new Error("Refusing to pay the agent itself");

  const usdt = TOKENS.USDT;
  const local = TOKENS[currency];
  if (usdt.address === local.address) throw new Error("Pick a local currency");
  if ((await balanceOf(usdt.address, agent.address)) < parseUnits(amount, usdt.decimals))
    throw new Error("Agent does not hold enough USD₮");

  const q = await firmQuote(agent, "USDT", currency, amount);
  const plan = planExecution(q, "USDT", await allowance(usdt.address, agent.address, q.quote!.reactor));
  log(`quote ${q.rfqId}`);

  const before = await balanceOf(local.address, agent.address);
  const approveHashes: Hex[] = [];
  let swapHash: Hex | undefined;
  for (const call of plan.calls) {
    if (call.label === "swap" && Date.now() > plan.expiresAt) throw new Error("Quote expired before the swap");
    const hash = await walletClient.sendTransaction({ to: call.to, data: call.data });
    const r = await publicClient.waitForTransactionReceipt({ hash });
    if (r.status !== "success") throw new Error(`${call.label} reverted (${hash})`);
    log(`${call.label} ${hash}`);
    if (call.label === "swap") {
      swapHash = hash;
      await submitTxHash(q, hash);
    } else approveHashes.push(hash);
  }

  const received = (await balanceOf(local.address, agent.address)) - before;
  if (received <= 0n || !swapHash) throw new Error("Swap delivered nothing");

  const payoutHash = await walletClient.sendTransaction({
    to: local.address,
    data: encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: [to, received] }),
  });
  const pr = await publicClient.waitForTransactionReceipt({ hash: payoutHash });
  if (pr.status !== "success") throw new Error(`Payout reverted (${payoutHash})`);
  log(`payout ${payoutHash}`);

  return { rfqId: q.rfqId, received, approveHashes, swapHash, payoutHash };
}

// Sends USD₮ back to a payer when a payment can't be converted (e.g. no market makers online).
export async function refund(to: Address, amountUnits: bigint): Promise<Hex> {
  const hash = await walletClient.sendTransaction({
    to: TOKENS.USDT.address,
    data: encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: [to, amountUnits] }),
  });
  const r = await publicClient.waitForTransactionReceipt({ hash });
  if (r.status !== "success") throw new Error(`Refund reverted (${hash})`);
  return hash;
}
