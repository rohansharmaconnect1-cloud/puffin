import { isAddress } from "viem";
import { getSessionUser } from "@/lib/auth";
import { addRecipient, listRecipients, removeRecipient } from "@/lib/recipients";
import { LOCAL_SYMBOLS, type LocalSymbol } from "../../../../agent/constants";

const MAX_PEOPLE = 50;

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { name?: unknown; wallet?: unknown; currency?: unknown };
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
  const wallet = typeof body.wallet === "string" ? body.wallet.trim() : "";
  const currency = body.currency as LocalSymbol;

  if (!name) return Response.json({ error: "Add their name." }, { status: 400 });
  if (!isAddress(wallet)) return Response.json({ error: "That wallet address doesn't look right." }, { status: 400 });
  if (!LOCAL_SYMBOLS.includes(currency)) return Response.json({ error: "Pick a currency." }, { status: 400 });

  const existing = await listRecipients(user.id);
  if (existing.length >= MAX_PEOPLE) return Response.json({ error: `You can save up to ${MAX_PEOPLE} people.` }, { status: 400 });
  if (existing.some((r) => r.wallet.toLowerCase() === wallet.toLowerCase()))
    return Response.json({ error: "You already saved this wallet." }, { status: 400 });

  return Response.json(await addRecipient(user.id, { name, wallet, currency }));
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  return (await removeRecipient(user.id, id)) ? Response.json({ ok: true }) : Response.json({ error: "Not found" }, { status: 404 });
}
