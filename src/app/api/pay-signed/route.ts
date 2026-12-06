// Gasless payments: the sender only signs a USD₮ permit (free, no CELO needed). The agent then
// submits the permit and pulls the dollars itself, paying the network fee, and converts and pays out
// exactly like a normal payment. Every agent transaction carries the hackathon attribution tag.
// A batch (body.rows) is the same flow: one permit for the total, then each row is paid in turn.
import { encodeFunctionData, formatUnits, isAddress, parseAbi, parseSignature, parseUnits, type Address, type Hex } from "viem";
import { TOKENS, type LocalSymbol } from "../../../../agent/constants";
import { preview } from "../../../../agent/textile";
import { getSessionUser } from "@/lib/auth";
import { checkRows, totalUnits, type BatchRow } from "@/lib/batch";
import { savePayment, type PaymentRecord } from "@/lib/store";

const PERMIT_ABI = parseAbi([
  "function permit(address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s)",
  "function transferFrom(address from, address to, uint256 value) returns (bool)",
  "function balanceOf(address) view returns (uint256)",
]);
const inFlight = new Set<string>();
export const maxDuration = 300; // a 5-person batch converts and pays one row at a time

export async function POST(req: Request) {
  const { agent, publicClient, walletClient } = await import("../../../../agent/chain");
  const { MAX_USD, MIN_USD, convertAndPay, refund } = await import("../../../../agent/execute");

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const owner = String(body.owner ?? "");
  const signature = String(body.signature ?? "") as Hex;
  let value: bigint, deadline: bigint;
  try {
    value = BigInt(String(body.value));
    deadline = BigInt(String(body.deadline));
  } catch {
    return Response.json({ error: "Bad amount or deadline" }, { status: 400 });
  }

  // 1. Basic checks, before anything touches the chain. A single payment is a batch of one.
  if (!isAddress(owner)) return Response.json({ error: "Bad wallet address" }, { status: 400 });
  const batch = Array.isArray(body.rows);
  const rows: BatchRow[] = batch
    ? (body.rows as Record<string, unknown>[]).map((r) => ({ recipient: String(r?.recipient ?? ""), currency: r?.currency as LocalSymbol, usd: String(r?.usd ?? "") }))
    : [{ recipient: String(body.recipient ?? ""), currency: body.currency as LocalSymbol, usd: formatUnits(value, TOKENS.USDT.decimals) }];
  const bad = checkRows(rows, { min: MIN_USD, max: MAX_USD, owner, agent: agent.address });
  if (bad) return Response.json({ error: batch ? bad : bad.replace(/^Row 1: (.)/, (_, c: string) => c.toUpperCase()) }, { status: 400 });
  if (totalUnits(rows) !== value) return Response.json({ error: "The amounts don't add up to what you signed" }, { status: 400 });
  const now = BigInt(Math.floor(Date.now() / 1000));
  if (deadline < now + 30n || deadline > now + 3600n) return Response.json({ error: "Signature expired. Try again." }, { status: 400 });
  let sig: { v?: bigint; yParity?: number; r: Hex; s: Hex };
  try {
    sig = parseSignature(signature);
  } catch {
    return Response.json({ error: "Bad signature" }, { status: 400 });
  }
  const v = Number(sig.v ?? BigInt(27 + (sig.yParity ?? 0)));

  const key = `${owner.toLowerCase()}:${signature.slice(0, 20)}`;
  if (inFlight.has(key)) return Response.json({ status: "processing" }, { status: 409 });
  inFlight.add(key);

  try {
    // 2. Only pull money we can actually convert: check the market for every row first.
    const quotes = await Promise.all(rows.map((r) => preview("USDT", r.currency, Number(r.usd).toFixed(2)).catch(() => null)));
    const down = rows.find((_, i) => quotes[i]?.status !== "preview");
    if (down) return Response.json({ error: `${TOKENS[down.currency].currency} is unavailable right now. Nothing was taken.` }, { status: 409 });

    const usdt = TOKENS.USDT.address;
    const balance = await publicClient.readContract({ address: usdt, abi: PERMIT_ABI, functionName: "balanceOf", args: [owner] });
    if (balance < value) return Response.json({ error: "Not enough USD₮ in that wallet" }, { status: 400 });

    // 3. Simulate the permit first, so a bad signature never costs the agent a fee.
    const permitArgs = [owner as Address, agent.address, value, deadline, v, sig.r, sig.s] as const;
    try {
      await publicClient.simulateContract({ account: agent, address: usdt, abi: PERMIT_ABI, functionName: "permit", args: permitArgs });
    } catch {
      return Response.json({ error: "That signature didn't check out. Try again." }, { status: 400 });
    }

    // 4. The agent submits the permit and pulls the dollars (it pays the fee).
    // sendTransaction (not writeContract) so the attribution tag is always appended, like every agent tx.
    const permitHash = await walletClient.sendTransaction({ to: usdt, data: encodeFunctionData({ abi: PERMIT_ABI, functionName: "permit", args: permitArgs }) });
    const pr = await publicClient.waitForTransactionReceipt({ hash: permitHash });
    if (pr.status !== "success") return Response.json({ error: "Permit failed on-chain. Nothing was taken." }, { status: 400 });
    const pullHash = await walletClient.sendTransaction({
      to: usdt,
      data: encodeFunctionData({ abi: PERMIT_ABI, functionName: "transferFrom", args: [owner as Address, agent.address, value] }),
    });
    const tr = await publicClient.waitForTransactionReceipt({ hash: pullHash });
    if (tr.status !== "success") return Response.json({ error: "Couldn't take the payment. Nothing was taken." }, { status: 400 });

    // 5. From here it's the same as a normal payment: convert, pay out, refund on failure.
    // Each row is its own payment and receipt; a row that fails refunds only its own amount.
    const account = await getSessionUser().catch(() => null);
    const recs: PaymentRecord[] = [];
    for (const [i, row] of rows.entries()) {
      const rec: PaymentRecord = {
        id: batch ? `${pullHash.toLowerCase()}-${i + 1}` : pullHash.toLowerCase(),
        status: "processing",
        payer: owner,
        recipient: row.recipient,
        currency: row.currency,
        amountUsd: row.usd,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        userId: account?.id,
      };
      await savePayment(rec);
      try {
        const r = await convertAndPay({ to: row.recipient as Address, amount: row.usd, currency: row.currency });
        rec.status = "delivered";
        rec.received = formatUnits(r.received, TOKENS[row.currency].decimals);
        rec.swapHash = r.swapHash;
        rec.payoutHash = r.payoutHash;
      } catch (e) {
        rec.error = (e as Error).message;
        try {
          rec.refundHash = await refund(owner as Hex, parseUnits(row.usd, TOKENS.USDT.decimals));
          rec.status = "refunded";
        } catch (re) {
          rec.status = "failed";
          rec.error += ` | refund failed: ${(re as Error).message}`;
        }
      }
      await savePayment(rec);
      recs.push(rec);
    }
    return Response.json(batch ? { payments: recs } : recs[0]);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  } finally {
    inFlight.delete(key);
  }
}
