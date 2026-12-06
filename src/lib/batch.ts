// Batch payouts: one signed amount, several people, each paid in their own currency.
// Shared by the batch page (parsing what you paste) and /api/pay-signed (checking it again).
import { isAddress, parseUnits } from "viem";
import { LOCAL_SYMBOLS, TOKENS, type LocalSymbol } from "../../agent/constants";

// shortcut: rows are paid one after another inside one request (~10–20s each), raise with a job queue
export const MAX_ROWS = 5;

export type BatchRow = { name?: string; recipient: string; currency: LocalSymbol; usd: string };

// Accepts "BRL" or "wBRL", any case.
export function toSymbol(s: string): LocalSymbol | undefined {
  const k = s.trim().toLowerCase();
  return LOCAL_SYMBOLS.find((sym) => sym.toLowerCase() === k || TOKENS[sym].currency.toLowerCase() === k);
}

// One person per line: "name, wallet, currency, amount" (name optional). A header line is skipped.
export function parseCsv(text: string): { rows: BatchRow[]; errors: string[] } {
  const rows: BatchRow[] = [];
  const errors: string[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const cells = line.split(/[,;\t]/).map((c) => c.trim());
    if (!line.trim() || (i === 0 && /wallet|address/i.test(line))) return;
    if (cells.length < 3 || cells.length > 4) return errors.push(`Line ${i + 1}: use name, wallet, currency, amount`);
    const [name, recipient, cur, amount] = cells.length === 4 ? cells : ["", ...cells];
    const currency = toSymbol(cur);
    const usd = amount.replace(/[$\s]/g, "");
    if (!isAddress(recipient)) return errors.push(`Line ${i + 1}: that wallet address isn't valid`);
    if (!currency) return errors.push(`Line ${i + 1}: "${cur}" isn't a currency Puffin pays in`);
    if (!/^\d+(\.\d{1,2})?$/.test(usd)) return errors.push(`Line ${i + 1}: amount should be dollars, like 5 or 12.50`);
    rows.push({ name: name || undefined, recipient, currency, usd });
  });
  return { rows, errors };
}

// The rules every batch must pass, checked in the browser and again on the server.
export function checkRows(rows: BatchRow[], o: { min: number; max: number; owner: string; agent: string }): string | null {
  if (rows.length === 0) return "Add at least one person";
  if (rows.length > MAX_ROWS) return `Up to ${MAX_ROWS} people per batch`;
  for (const [i, r] of rows.entries()) {
    const n = `Row ${i + 1}`;
    if (typeof r.recipient !== "string" || !isAddress(r.recipient)) return `${n}: bad wallet address`;
    const to = r.recipient.toLowerCase();
    if (to === o.owner.toLowerCase() || to === o.agent.toLowerCase()) return `${n}: pay someone else's wallet`;
    if (!LOCAL_SYMBOLS.includes(r.currency)) return `${n}: pick a currency`;
    if (typeof r.usd !== "string" || !/^\d+(\.\d{1,2})?$/.test(r.usd)) return `${n}: bad amount`;
    const usd = Number(r.usd);
    if (!(usd >= o.min && usd <= o.max)) return `${n}: send $${o.min} to $${o.max}`;
  }
  return null;
}

export const totalUnits = (rows: BatchRow[]) => rows.reduce((s, r) => s + parseUnits(r.usd, 6), 0n);
