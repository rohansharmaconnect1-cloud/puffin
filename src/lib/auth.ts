// Email + password accounts with a signed session cookie. Server-only.
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { readTable, writeTable } from "./db";
import { db, must } from "./supabase";
import { checkPassword, hashPassword } from "./password";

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
  if (!s || s.length < 32) throw new Error("SESSION_SECRET is missing. Add a long random string as SESSION_SECRET in .env (and in Vercel).");
  return s;
}

const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

// ---- Storage: Supabase when configured, local JSON otherwise ----
type Row = {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  wallet: string | null;
  country: string | null;
  avatar: number | null;
  test: boolean;
  created_at: number;
};
const fromRow = (r: Row): User => ({
  id: r.id,
  email: r.email,
  name: r.name,
  passwordHash: r.password_hash,
  wallet: r.wallet ?? undefined,
  country: r.country ?? undefined,
  avatar: r.avatar ? Number(r.avatar) : undefined,
  test: r.test || undefined,
  createdAt: Number(r.created_at),
});

async function userWhere(field: "id" | "email" | "test", value: string | boolean): Promise<User | null> {
  const sb = db();
  if (sb) {
    const rows = must(await sb.from("users").select("*").eq(field, value).limit(1), "users") as Row[];
    return rows[0] ? fromRow(rows[0]) : null;
  }
  return readTable<User[]>("users", []).find((u) => (field === "test" ? !!u.test === value : u[field] === value)) ?? null;
}

export async function createUser(input: { name: string; email: string; password: string }): Promise<User> {
  const user: User = {
    id: randomUUID(),
    email: input.email.trim().toLowerCase(),
    name: input.name.trim(),
    passwordHash: hashPassword(input.password),
    createdAt: Date.now(),
  };
  const sb = db();
  if (sb) {
    must(
      await sb.from("users").insert({
        id: user.id,
        email: user.email,
        name: user.name,
        password_hash: user.passwordHash,
        test: false,
        created_at: user.createdAt,
      }),
      "createUser",
    );
    return user;
  }
  writeTable("users", [...readTable<User[]>("users", []), user]);
  return user;
}

export const findUserById = (id: string) => userWhere("id", id);
export const findDemoUser = () => userWhere("test", true);
export const findUserByEmail = (email: string) => userWhere("email", email.trim().toLowerCase());

export async function verifyLogin(email: string, password: string): Promise<User | null> {
  const user = await findUserByEmail(email);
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
  return findUserById(uid);
}

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

type Editable = Partial<Pick<User, "name" | "country" | "wallet" | "avatar" | "passwordHash">>;

export async function updateUser(id: string, patch: Editable): Promise<User | null> {
  const sb = db();
  if (sb) {
    const row: Record<string, unknown> = {};
    if ("name" in patch) row.name = patch.name;
    if ("country" in patch) row.country = patch.country ?? null;
    if ("wallet" in patch) row.wallet = patch.wallet ?? null;
    if ("avatar" in patch) row.avatar = patch.avatar ?? null;
    if ("passwordHash" in patch) row.password_hash = patch.passwordHash;
    const rows = must(await sb.from("users").update(row).eq("id", id).select("*"), "updateUser") as Row[];
    return rows[0] ? fromRow(rows[0]) : null;
  }
  const users = readTable<User[]>("users", []);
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
