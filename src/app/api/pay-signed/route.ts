// Gasless payments: the sender only signs a USD₮ permit (free, no CELO needed). The agent then
// submits the permit and pulls the dollars itself, paying the network fee, and converts and pays out
// exactly like a normal payment. Every agent transaction carries the hackathon attribution tag.
import { encodeFunctionData, formatUnits, isAddress, parseAbi, parseSignature, type Address, type Hex } from "viem";
import { LOCAL_SYMBOLS, TOKENS, type LocalSymbol } from "../../../../agent/constants";
import { preview } from "../../../../agent/textile";
import { getSessionUser } from "@/lib/auth";
import { savePayment, type PaymentRecord } from "@/lib/store";

const PERMIT_ABI = parseAbi([
  "function permit(address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s)",
  "function transferFrom(address from, address to, uint256 value) returns (bool)",
  "function balanceOf(address) view returns (uint256)",
]);
const inFlight = new Set<string>();

export async function POST(req: Request) {
  const { agent, publicClient, walletClient } = await import("../../../../agent/chain");
  const { MAX_USD, MIN_USD, convertAndPay, refund } = await import("../../../../agent/execute");

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const owner = String(body.owner ?? "");
  const recipient = String(body.recipient ?? "");
  const currency = body.currency as LocalSymbol;
  const signature = String(body.signature ?? "") as Hex;
  let value: bigint, deadline: bigint;
  try {
    value = BigInt(String(body.value));
    deadline = BigInt(String(body.deadline));
  } catch {
    return Response.json({ error: "Bad amount or deadline" }, { status: 400 });
  }

  // 1. Basic checks, before anything touches the chain.
  if (!isAddress(owner) || !isAddress(recipient)) return Response.json({ error: "Bad wallet address" }, { status: 400 });
  if (!LOCAL_SYMBOLS.includes(currency)) return Response.json({ error: "Pick a currency" }, { status: 400 });
  if (recipient.toLowerCase() === agent.address.toLowerCase() || recipient.toLowerCase() === owner.toLowerCase())
    return Response.json({ error: "Pay someone else's wallet" }, { status: 400 });
  const usd = Number(formatUnits(value, TOKENS.USDT.decimals));
  if (!(usd >= MIN_USD && usd <= MAX_USD)) return Response.json({ error: `Send $${MIN_USD} to $${MAX_USD}` }, { status: 400 });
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
    // 2. Only pull money we can actually convert: check the market first.
    const q = await preview("USDT", currency, usd.toFixed(2)).catch(() => null);
    if (!q || q.status !== "preview") return Response.json({ error: `${TOKENS[currency].currency} is unavailable right now. Nothing was taken.` }, { status: 409 });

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
    const account = await getSessionUser().catch(() => null);
    const rec: PaymentRecord = {
      id: pullHash.toLowerCase(),
      status: "processing",
      payer: owner,
      recipient,
      currency,
      amountUsd: formatUnits(value, TOKENS.USDT.decimals),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      userId: account?.id,
    };
    await savePayment(rec);
    try {
      const r = await convertAndPay({ to: recipient as Address, amount: rec.amountUsd, currency });
      rec.status = "delivered";
      rec.received = formatUnits(r.received, TOKENS[currency].decimals);
      rec.swapHash = r.swapHash;
      rec.payoutHash = r.payoutHash;
    } catch (e) {
      rec.error = (e as Error).message;
      try {
        rec.refundHash = await refund(owner as Hex, value);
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
    inFlight.delete(key);
  }
}
