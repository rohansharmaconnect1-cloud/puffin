// Convert USD₮ held by the agent into a local stablecoin on Textile FX and pay a recipient.
//
//   npm run payout -- --to 0xRecipient --amount 1 --currency wBRL           (dry run: checks only)
//   npm run payout -- --to 0xRecipient --amount 1 --currency wBRL --live    (moves real money)
//
// Every transaction is tagged with ATTRIBUTION_CODE. Limits below refuse anything oversized.
import { parseArgs } from "node:util";
import { encodeFunctionData, erc20Abi, formatUnits, isAddress, parseUnits, type Address } from "viem";
import { verifyTx } from "@celo/attribution-tags";
import { EXPLORER, LOCAL_SYMBOLS, TOKENS, type TokenSymbol } from "./constants";
import { ATTRIBUTION_CODE, agent, allowance, balanceOf, publicClient, walletClient } from "./chain";
import { describe, firmQuote, planExecution, preview, submitTxHash } from "./textile";

const MAX_PER_PAYMENT_USD = 25;

const { values } = parseArgs({
  options: {
    to: { type: "string" },
    amount: { type: "string" },
    currency: { type: "string", default: "wBRL" },
    live: { type: "boolean", default: false },
  },
});

const to = values.to as Address;
const amount = values.amount ?? "";
const currency = values.currency as TokenSymbol;
if (!to || !isAddress(to)) throw new Error("--to must be a wallet address");
if (to.toLowerCase() === agent.address.toLowerCase()) throw new Error("Refusing to pay the agent itself");
if (!(currency in TOKENS) || currency === "USDT") throw new Error(`--currency must be one of: ${LOCAL_SYMBOLS.join(", ")}`);
const usd = Number(amount);
if (!(usd >= 1 && usd <= MAX_PER_PAYMENT_USD)) throw new Error(`--amount must be between 1 and ${MAX_PER_PAYMENT_USD} USD₮`);

const usdt = TOKENS.USDT;
const local = TOKENS[currency];
const fmt = (v: bigint, d: number) => Number(formatUnits(v, d)).toFixed(2);

console.log(`Agent ${agent.address}`);
const [usdtBal, celoBal] = await Promise.all([balanceOf(usdt.address, agent.address), publicClient.getBalance({ address: agent.address })]);
console.log(`Balances: ${fmt(usdtBal, 6)} USD₮, ${fmt(celoBal, 18)} CELO`);
console.log(`Preview:  ${describe(await preview("USDT", currency, amount), "USDT", currency)}`);

const needed = parseUnits(amount, usdt.decimals);
const problems: string[] = [];
if (usdtBal < needed) problems.push(`agent holds ${fmt(usdtBal, 6)} USD₮, needs ${amount}`);
if (celoBal === 0n) problems.push("agent has no CELO for gas");

if (!values.live) {
  console.log(problems.length ? `Not ready: ${problems.join("; ")}` : "Ready. Re-run with --live to pay for real.");
  process.exit(0);
}
if (problems.length) throw new Error(`Not ready: ${problems.join("; ")}`);

// 1. Firm quote, bound to the agent wallet.
const q = await firmQuote(agent, "USDT", currency, amount);
const plan = planExecution(q, "USDT", await allowance(usdt.address, agent.address, q.quote!.reactor));
console.log(`Quote ${q.rfqId}: ${fmt(plan.takerPays, 6)} USD₮ -> ${fmt(plan.expectedBuy, local.decimals)} ${currency}`);

// 2. Approve (if needed) and swap, waiting for each receipt.
const before = await balanceOf(local.address, agent.address);
for (const call of plan.calls) {
  if (call.label === "swap" && Date.now() > plan.expiresAt) throw new Error("Quote expired before the swap; run again");
  const hash = await walletClient.sendTransaction({ to: call.to, data: call.data });
  const r = await publicClient.waitForTransactionReceipt({ hash });
  console.log(`${call.label}: ${r.status} ${EXPLORER}/tx/${hash}`);
  if (r.status !== "success") throw new Error(`${call.label} reverted`);
  if (call.label === "swap") await submitTxHash(q, hash);
}

// 3. Pay the recipient exactly what the swap delivered.
const received = (await balanceOf(local.address, agent.address)) - before;
if (received <= 0n) throw new Error("Swap delivered nothing; not paying");
const payHash = await walletClient.sendTransaction({
  to: local.address,
  data: encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: [to, received] }),
});
const payReceipt = await publicClient.waitForTransactionReceipt({ hash: payHash });
console.log(`payout: ${payReceipt.status} ${fmt(received, local.decimals)} ${currency} -> ${to}  ${EXPLORER}/tx/${payHash}`);

// 4. Confirm the payout carries the attribution tag.
const tag = await verifyTx({ client: publicClient, hash: payHash } as never);
console.log(tag?.codes.includes(ATTRIBUTION_CODE) ? `Tagged ${ATTRIBUTION_CODE}` : "WARNING: attribution tag not found on payout");
