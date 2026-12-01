import { getSessionUser, updateUser } from "@/lib/auth";
import { checkPassword, hashPassword } from "@/lib/password";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (user.test) return Response.json({ error: "The demo account is read-only. Make your own account to change this." }, { status: 403 });

  const { current, next } = (await req.json().catch(() => ({}))) as { current?: unknown; next?: unknown };
  if (typeof current !== "string" || !checkPassword(current, user.passwordHash))
    return Response.json({ error: "Your current password isn't right." }, { status: 400 });
  if (typeof next !== "string" || next.length < 8 || next.length > 200)
    return Response.json({ error: "Use at least 8 characters." }, { status: 400 });
  if (next === current) return Response.json({ error: "Pick a different password." }, { status: 400 });

  await updateUser(user.id, { passwordHash: hashPassword(next) });
  return Response.json({ ok: true });
}
