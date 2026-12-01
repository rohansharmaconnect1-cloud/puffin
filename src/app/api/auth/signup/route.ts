import { NextResponse } from "next/server";
import { cookieOptions, createSession, createUser, findUserByEmail, SESSION_COOKIE } from "@/lib/auth";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { name?: unknown; email?: unknown; password?: unknown };
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 200) : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!name) return NextResponse.json({ error: "Add your name." }, { status: 400 });
  if (!EMAIL.test(email)) return NextResponse.json({ error: "That email doesn't look right." }, { status: 400 });
  if (password.length < 8 || password.length > 200)
    return NextResponse.json({ error: "Use at least 8 characters for your password." }, { status: 400 });
  if (await findUserByEmail(email))
    return NextResponse.json({ error: "There's already an account with that email. Try signing in." }, { status: 409 });

  let user;
  try {
    user = await createUser({ name, email, password });
  } catch (e) {
    // Two sign-ups for the same email at once: the database's unique email rule catches the second.
    if (/duplicate|unique/i.test((e as Error).message))
      return NextResponse.json({ error: "There's already an account with that email. Try signing in." }, { status: 409 });
    console.error("signup:", (e as Error).message);
    return NextResponse.json({ error: "Couldn't create your account. Try again." }, { status: 500 });
  }
  const session = createSession(user.id);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, session.value, cookieOptions(session.maxAge));
  return res;
}
