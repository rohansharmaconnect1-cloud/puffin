// Email + password accounts with a signed session cookie. Server-only.
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { readTable, writeTable } from "./db";
import { checkPassword } from "./password";

export type User = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  wallet?: string; // payments sent from this wallet show up in the dashboard
  test?: boolean; // seeded test account with sample data
  country?: string; // ISO code, shown as a small flag on the profile picture
  avatar?: number; // version (upload time) of the saved profile picture, if any
  createdAt: number;
};

export const SESSION_COOKIE = "puffin_session";
const SESSION_DAYS = 7;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET is missing. Run npm run seed-test-user to create one.");
  return s;
}

const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

export function listUsers(): User[] {
  return readTable<User[]>("users", []);
}

export function findUserByEmail(email: string) {
  const e = email.trim().toLowerCase();
  return listUsers().find((u) => u.email === e);
}

export function verifyLogin(email: string, password: string): User | null {
  const user = findUserByEmail(email);
  if (!user) {
    // Same work as a real check so timing doesn't reveal which emails exist.
    checkPassword(password, "scrypt:00000000000000000000000000000000:" + "0".repeat(128));
    return null;
  }
  return checkPassword(password, user.passwordHash) ? user : null;
}

export function createSession(userId: string) {
  const exp = Date.now() + SESSION_DAYS * 86_400_000;
  const body = Buffer.from(JSON.stringify({ uid: userId, exp })).toString("base64url");
  return { value: `${body}.${sign(body)}`, maxAge: SESSION_DAYS * 86_400 };
}

function readSession(value: string | undefined): string | null {
  if (!value) return null;
  const [body, sig] = value.split(".");
  if (!body || !sig) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const { uid, exp } = JSON.parse(Buffer.from(body, "base64url").toString()) as { uid: string; exp: number };
  return exp > Date.now() ? uid : null;
}

export async function getSessionUser(): Promise<User | null> {
  await connection(); // sessions expire, so this must run per request, never at build time
  const uid = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!uid) return null;
  return listUsers().find((u) => u.id === uid) ?? null;
}

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

type Editable = Partial<Pick<User, "name" | "country" | "wallet" | "avatar" | "passwordHash">>;

export function updateUser(id: string, patch: Editable): User | null {
  const users = listUsers();
  const i = users.findIndex((u) => u.id === id);
  if (i < 0) return null;
  users[i] = { ...users[i], ...patch };
  writeTable("users", users);
  return users[i];
}

// What the browser is allowed to know about the signed-in account.
export function publicProfile(u: User) {
  return {
    name: u.name,
    email: u.email,
    country: u.country ?? "",
    wallet: u.wallet ?? "",
    avatarUrl: u.avatar ? `/api/avatar/${u.id}?v=${u.avatar}` : "",
    test: !!u.test,
  };
}
export type Profile = ReturnType<typeof publicProfile>;
