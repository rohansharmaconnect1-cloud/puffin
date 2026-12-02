// Payments: Supabase when configured (see lib/supabase.ts), local JSON files otherwise. Server-only.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { db, must } from "./supabase";

export type PaymentStatus = "processing" | "delivered" | "refunded" | "failed";

export type PaymentRecord = {
  id: string; // the payer's USD₮ transfer hash
  status: PaymentStatus;
  payer: string;
  recipient: string;
  currency: string;
  amountUsd: string;
  received?: string; // local currency, decimal string
  swapHash?: string;
  payoutHash?: string;
  refundHash?: string;
  error?: string;
  createdAt: number;
  updatedAt: number;
  sample?: boolean; // made-up payment for a test account; no transactions behind it
  userId?: string; // owner of a sample payment
};

type Row = {
  id: string;
  status: string;
  payer: string;
  recipient: string;
  currency: string;
  amount_usd: string;
  received: string | null;
  swap_hash: string | null;
  payout_hash: string | null;
  refund_hash: string | null;
  error: string | null;
  created_at: number;
  updated_at: number;
  sample: boolean;
  user_id: string | null;
};

const fromRow = (r: Row): PaymentRecord => ({
  id: r.id,
  status: r.status as PaymentStatus,
  payer: r.payer,
  recipient: r.recipient,
  currency: r.currency,
  amountUsd: r.amount_usd,
  received: r.received ?? undefined,
  swapHash: r.swap_hash ?? undefined,
  payoutHash: r.payout_hash ?? undefined,
  refundHash: r.refund_hash ?? undefined,
  error: r.error ?? undefined,
  createdAt: Number(r.created_at),
  updatedAt: Number(r.updated_at),
  sample: r.sample || undefined,
  userId: r.user_id ?? undefined,
});

const toRow = (p: PaymentRecord): Row => ({
  id: p.id,
  status: p.status,
  payer: p.payer,
  recipient: p.recipient,
  currency: p.currency,
  amount_usd: p.amountUsd,
  received: p.received ?? null,
  swap_hash: p.swapHash ?? null,
  payout_hash: p.payoutHash ?? null,
  refund_hash: p.refundHash ?? null,
  error: p.error ?? null,
  created_at: p.createdAt,
  updated_at: p.updatedAt,
  sample: !!p.sample,
  user_id: p.userId ?? null,
});

// ---- File fallback ----
const DIR = process.env.PUFFIN_DATA_DIR || path.join(process.cwd(), "data");
const FILE = path.join(DIR, "payments.json");
const SAMPLES = path.join(DIR, "sample-payments.json");
const readJson = (f: string): Record<string, PaymentRecord> => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {});

// ---- API ----
export async function getPayment(id: string): Promise<PaymentRecord | undefined> {
  const sb = db();
  if (sb) {
    const data = must(await sb.from("payments").select("*").in("id", [id.toLowerCase(), id]).limit(1), "getPayment") as Row[];
    return data[0] ? fromRow(data[0]) : undefined;
  }
  return readJson(FILE)[id.toLowerCase()] ?? readJson(SAMPLES)[id];
}

export async function savePayment(rec: PaymentRecord) {
  const next = { ...rec, id: rec.sample ? rec.id : rec.id.toLowerCase(), updatedAt: Date.now() };
  const sb = db();
  if (sb) {
    must(await sb.from("payments").upsert(toRow(next)), "savePayment");
    return;
  }
  const all = readJson(FILE);
  all[next.id] = next;
  mkdirSync(DIR, { recursive: true });
  writeFileSync(FILE, JSON.stringify(all, null, 2));
}

// Everything an account should see: real payments sent from its wallet, plus its samples.
export async function paymentsForUser(user: { id: string; wallet?: string }): Promise<PaymentRecord[]> {
  const wallet = user.wallet?.toLowerCase();
  const sb = db();
  if (sb) {
    const samples = must(await sb.from("payments").select("*").eq("user_id", user.id), "payments(samples)") as Row[];
    const real = wallet
      ? (must(await sb.from("payments").select("*").ilike("payer", wallet).eq("sample", false), "payments(real)") as Row[])
      : [];
    const byId = new Map([...real, ...samples].map((r) => [r.id, fromRow(r)]));
    return [...byId.values()].sort((a, b) => b.createdAt - a.createdAt);
  }
  const real = Object.values(readJson(FILE)).filter((p) => p.userId === user.id || (!!wallet && p.payer.toLowerCase() === wallet));
  const samples = Object.values(readJson(SAMPLES)).filter((p) => p.userId === user.id);
  return [...real, ...samples].sort((a, b) => b.createdAt - a.createdAt);
}

// Real payments that reached the recipient (no samples), newest first. Used by the public proof page.
export async function listDelivered(limit = 100): Promise<PaymentRecord[]> {
  const sb = db();
  if (sb) {
    const rows = must(
      await sb.from("payments").select("*").eq("sample", false).eq("status", "delivered").order("created_at", { ascending: false }).limit(limit),
      "listDelivered",
    ) as Row[];
    return rows.map(fromRow);
  }
  return Object.values(readJson(FILE))
    .filter((p) => p.status === "delivered" && !p.sample)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, limit);
}
