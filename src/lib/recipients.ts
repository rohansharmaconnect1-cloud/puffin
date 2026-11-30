// Saved people per account. Server-only.
import { randomUUID } from "node:crypto";
import { readTable, writeTable } from "./db";
import type { LocalSymbol } from "../../agent/constants";

export type Recipient = {
  id: string;
  userId: string;
  name: string;
  wallet: string;
  currency: LocalSymbol;
  createdAt: number;
};

const all = () => readTable<Recipient[]>("recipients", []);

export function listRecipients(userId: string) {
  return all()
    .filter((r) => r.userId === userId)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function addRecipient(userId: string, data: Pick<Recipient, "name" | "wallet" | "currency">) {
  const rec: Recipient = { id: randomUUID(), userId, createdAt: Date.now(), ...data };
  writeTable("recipients", [...all(), rec]);
  return rec;
}

export function removeRecipient(userId: string, id: string) {
  const rows = all();
  const next = rows.filter((r) => !(r.id === id && r.userId === userId));
  writeTable("recipients", next);
  return next.length !== rows.length;
}
