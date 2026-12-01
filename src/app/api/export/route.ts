import { getSessionUser } from "@/lib/auth";
import { listRecipients } from "@/lib/recipients";
import { paymentsForUser } from "@/lib/store";
import { EXPLORER, TOKENS, type LocalSymbol } from "../../../../agent/constants";

// Every payment as a spreadsheet, for bookkeeping and taxes.
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });

  const origin = new URL(req.url).origin;
  const names = new Map((await listRecipients(user.id)).map((r) => [r.wallet.toLowerCase(), r.name]));
  const cell = (v: string | number) => {
    const s = String(v);
    // Quote everything; neutralize leading =,+,-,@ so spreadsheets don't run it as a formula.
    return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };

  const rows = (await paymentsForUser(user)).map((p) => {
    const t = TOKENS[p.currency as LocalSymbol];
    const usd = Number(p.amountUsd);
    const got = p.received ? Number(p.received) : null;
    return [
      new Date(p.createdAt).toISOString().slice(0, 10),
      names.get(p.recipient.toLowerCase()) ?? "",
      p.recipient,
      t?.country ?? "",
      t?.currency ?? p.currency,
      usd.toFixed(2),
      got === null ? "" : got,
      got === null ? "" : (got / usd).toFixed(4),
      p.status,
      p.sample ? "sample" : `${EXPLORER}/tx/${p.id}`,
      `${origin}/r/${p.id}`,
    ];
  });

  const header = ["Date", "Name", "Wallet", "Country", "Currency", "Sent (USD)", "Received", "Rate", "Status", "Transaction", "Receipt"];
  const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const month = new Date().toISOString().slice(0, 7);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="puffin-payments-${month}.csv"`,
    },
  });
}
