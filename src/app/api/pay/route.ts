// Called by the site after the payer's USD₮ transfer confirms. The agent verifies the transfer
// on-chain (amount, destination, and the recipient/currency memo in the calldata), then converts
// and pays out. A payment can only ever be processed once.
import { decodeFunctionData, erc20Abi, formatUnits, getAddress, isHash, parseEventLogs, type Hex } from "viem";
import { TOKENS } from "../../../../agent/constants";
import { decodeMemo } from "../../../../agent/memo";
import { getPayment, savePayment, type PaymentRecord } from "@/lib/store";
import { getSessionUser } from "@/lib/auth";

const inFlight = new Set<string>();

export async function POST(req: Request) {
  // Loaded per request (not at build time): the agent's wallet code needs secrets that only exist at runtime.
  const { agent, publicClient } = await import("../../../../agent/chain");
  const { MAX_USD, MIN_USD, convertAndPay, refund } = await import("../../../../agent/execute");
  const { txHash } = (await req.json().catch(() => ({}))) as { txHash?: string };
  if (!txHash || !isHash(txHash)) return Response.json({ error: "Missing transaction hash" }, { status: 400 });
  const id = txHash.toLowerCase();

  const existing = await getPayment(id);
  if (existing) return Response.json(existing);
  if (inFlight.has(id)) return Response.json({ id, status: "processing" });
  inFlight.add(id);

  try {
    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash as Hex, timeout: 60_000 });
    if (receipt.status !== "success") return Response.json({ error: "Your transfer failed on-chain" }, { status: 400 });
    const tx = await publicClient.getTransaction({ hash: txHash as Hex });

    // 1. It must be a USD₮ transfer to the agent.
    if (tx.to?.toLowerCase() !== TOKENS.USDT.address.toLowerCase())
      return Response.json({ error: "Not a USD₮ transfer" }, { status: 400 });
    const call = decodeFunctionData({ abi: erc20Abi, data: tx.input.slice(0, 2 + 68 * 2) as Hex });
    if (call.functionName !== "transfer") return Response.json({ error: "Not a transfer" }, { status: 400 });
    const [to, value] = call.args as [string, bigint];
    if (to.toLowerCase() !== agent.address.toLowerCase())
      return Response.json({ error: "Transfer was not sent to the Puffin agent" }, { status: 400 });

    // 2. The token's Transfer event must confirm it actually moved.
    const moved = parseEventLogs({ abi: erc20Abi, eventName: "Transfer", logs: receipt.logs }).some(
      (l) =>
        l.address.toLowerCase() === TOKENS.USDT.address.toLowerCase() &&
        l.args.from.toLowerCase() === tx.from.toLowerCase() &&
        l.args.to.toLowerCase() === agent.address.toLowerCase() &&
        l.args.value === value,
    );
    if (!moved) return Response.json({ error: "Transfer not found in receipt" }, { status: 400 });

    // 3. Recipient and currency come from the on-chain memo, never from the request.
    const memo = decodeMemo(tx.input);
    if (!memo) return Response.json({ error: "Payment memo missing" }, { status: 400 });

    const amountUsd = formatUnits(value, TOKENS.USDT.decimals);
    // If the sender is signed in, the payment also shows up in their dashboard.
    const account = await getSessionUser().catch(() => null);
    const rec: PaymentRecord = {
      id,
      status: "processing",
      payer: getAddress(tx.from),
      recipient: memo.recipient,
      currency: memo.currency,
      amountUsd,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      userId: account?.id,
    };
    await savePayment(rec);

    const usd = Number(amountUsd);
    if (!(usd >= MIN_USD && usd <= MAX_USD)) {
      rec.refundHash = await refund(rec.payer as Hex, value);
      rec.status = "refunded";
      rec.error = `Amount must be between $${MIN_USD} and $${MAX_USD}`;
      await savePayment(rec);
      return Response.json(rec);
    }

    try {
      const r = await convertAndPay({ to: memo.recipient, amount: amountUsd, currency: memo.currency });
      rec.status = "delivered";
      rec.received = formatUnits(r.received, TOKENS[memo.currency].decimals);
      rec.swapHash = r.swapHash;
      rec.payoutHash = r.payoutHash;
    } catch (e) {
      rec.error = (e as Error).message;
      // Nothing was swapped yet in most failures (e.g. no market makers), so send the dollars back.
      try {
        rec.refundHash = await refund(rec.payer as Hex, value);
        rec.status = "refunded";
      } catch (re) {
        rec.status = "failed";
        rec.error += ` | refund failed: ${(re as Error).message}`;
      }
    }
    await savePayment(rec);
    return Response.json(rec);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  } finally {
    inFlight.delete(id);
  }
}
