// Saved wallets per account: Supabase when configured, local JSON otherwise. Server-only.
import { randomUUID } from "node:crypto";
import { readTable, writeTable } from "./db";
import { db, must } from "./supabase";
import type { LocalSymbol } from "../../agent/constants";

export type Recipient = {
  id: string;
  userId: string;
  name: string;
  wallet: string;
  currency: LocalSymbol;
  createdAt: number;
};

type Row = { id: string; user_id: string; name: string; wallet: string; currency: string; created_at: number };
const fromRow = (r: Row): Recipient => ({
  id: r.id,
  userId: r.user_id,
  name: r.name,
  wallet: r.wallet,
  currency: r.currency as LocalSymbol,
  createdAt: Number(r.created_at),
});

const fileAll = () => readTable<Recipient[]>("recipients", []);
const byName = (a: Recipient, b: Recipient) => a.name.localeCompare(b.name);

export async function listRecipients(userId: string): Promise<Recipient[]> {
  const sb = db();
  if (sb) return (must(await sb.from("recipients").select("*").eq("user_id", userId), "listRecipients") as Row[]).map(fromRow).sort(byName);
  return fileAll().filter((r) => r.userId === userId).sort(byName);
}

export async function addRecipient(userId: string, data: Pick<Recipient, "name" | "wallet" | "currency">): Promise<Recipient> {
  const rec: Recipient = { id: randomUUID(), userId, createdAt: Date.now(), ...data };
  const sb = db();
  if (sb) {
    must(
      await sb.from("recipients").insert({ id: rec.id, user_id: userId, name: rec.name, wallet: rec.wallet, currency: rec.currency, created_at: rec.createdAt }),
      "addRecipient",
    );
    return rec;
  }
  writeTable("recipients", [...fileAll(), rec]);
  return rec;
}

export async function removeRecipient(userId: string, id: string): Promise<boolean> {
  const sb = db();
  if (sb) {
    const gone = must(await sb.from("recipients").delete().eq("id", id).eq("user_id", userId).select("id"), "removeRecipient") as { id: string }[];
    return gone.length > 0;
  }
  const rows = fileAll();
  const next = rows.filter((r) => !(r.id === id && r.userId === userId));
  writeTable("recipients", next);
  return next.length !== rows.length;
}
