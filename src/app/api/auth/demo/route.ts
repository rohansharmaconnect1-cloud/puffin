import { NextResponse } from "next/server";
import { cookieOptions, createSession, listUsers, SESSION_COOKIE } from "@/lib/auth";

// One click into the sample-data account, so judges can explore the dashboard without an invite.
export async function POST() {
  const demo = listUsers().find((u) => u.test);
  if (!demo) return NextResponse.json({ error: "The demo isn't set up yet." }, { status: 404 });
  const session = createSession(demo.id);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, session.value, cookieOptions(session.maxAge));
  return res;
}
