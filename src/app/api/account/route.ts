import { isAddress } from "viem";
import { getSessionUser, publicProfile, updateUser } from "@/lib/auth";
import { isCountry } from "@/lib/countries";

// Update name, country flag and linked wallet.
export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (user.test) return Response.json({ error: "The demo account is read-only. Make your own account to change this." }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as { name?: unknown; country?: unknown; wallet?: unknown };
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : user.name;
  const country = typeof body.country === "string" ? body.country : (user.country ?? "");
  const wallet = typeof body.wallet === "string" ? body.wallet.trim() : (user.wallet ?? "");

  if (!name) return Response.json({ error: "Your name can't be empty." }, { status: 400 });
  if (country && !isCountry(country)) return Response.json({ error: "Pick a country from the list." }, { status: 400 });
  if (wallet && !isAddress(wallet)) return Response.json({ error: "That wallet address doesn't look right." }, { status: 400 });

  const next = await updateUser(user.id, { name, country: country || undefined, wallet: wallet || undefined });
  return Response.json(publicProfile(next!));
}
