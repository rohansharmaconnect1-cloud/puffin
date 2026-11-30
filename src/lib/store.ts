// Tiny JSON-file store for payments (local/dev). Server-only.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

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

// Sample payments for test accounts live in their own file so they never mix with real ones.
function readSamples(): Record<string, PaymentRecord> {
  const file = path.join(path.dirname(FILE), "sample-payments.json");
  if (!existsSync(file)) return {};
  return JSON.parse(readFileSync(file, "utf8"));
}

// Everything an account should see: real payments sent from its wallet, plus its samples.
export function paymentsForUser(user: { id: string; wallet?: string }): PaymentRecord[] {
  const wallet = user.wallet?.toLowerCase();
  const real = wallet ? Object.values(readAll()).filter((p) => p.payer.toLowerCase() === wallet) : [];
  const samples = Object.values(readSamples()).filter((p) => p.userId === user.id);
  return [...real, ...samples].sort((a, b) => b.createdAt - a.createdAt);
}

const FILE = path.join(process.env.PUFFIN_DATA_DIR || path.join(process.cwd(), "data"), "payments.json");

function readAll(): Record<string, PaymentRecord> {
  if (!existsSync(FILE)) return {};
  return JSON.parse(readFileSync(FILE, "utf8"));
}

export function getPayment(id: string): PaymentRecord | undefined {
  return readAll()[id.toLowerCase()] ?? readSamples()[id];
}

export function listPayments(): PaymentRecord[] {
  return Object.values(readAll()).sort((a, b) => b.createdAt - a.createdAt);
}

export function savePayment(rec: PaymentRecord) {
  const all = readAll();
  all[rec.id.toLowerCase()] = { ...rec, updatedAt: Date.now() };
  mkdirSync(path.dirname(FILE), { recursive: true });
  writeFileSync(FILE, JSON.stringify(all, null, 2));
}
