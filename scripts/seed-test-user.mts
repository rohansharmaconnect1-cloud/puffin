// Creates a local test account with sample data (no real payments, no real wallets).
//
//   npm run seed-test-user
//
// Writes into PUFFIN_DATA_DIR (gitignored): users.json, recipients.json, sample-payments.json,
// and test-account.txt with the sign-in details. Also adds SESSION_SECRET to .env if missing.
// Running it again replaces the test account and its sample data with fresh ones.
import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { hashPassword } from "../src/lib/password";

const DATA = process.env.PUFFIN_DATA_DIR || path.join(process.cwd(), "data");
const EMAIL = "tester@puffin.test";
mkdirSync(DATA, { recursive: true });

const read = <T,>(name: string, fallback: T): T => {
  const f = path.join(DATA, `${name}.json`);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as T) : fallback;
};
const write = (name: string, data: unknown) => writeFileSync(path.join(DATA, `${name}.json`), JSON.stringify(data, null, 2));
const fakeWallet = () => `0x${randomBytes(20).toString("hex")}`;

// 1. Session secret
const envFile = path.join(process.cwd(), ".env");
const env = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
if (!/^SESSION_SECRET=/m.test(env)) {
  appendFileSync(envFile, `${env.endsWith("\n") || !env ? "" : "\n"}SESSION_SECRET=${randomBytes(32).toString("hex")}\n`);
  console.log("Added SESSION_SECRET to .env (restart the dev server to pick it up).");
}

// 2. Test user
type Row = { id: string; email: string; userId?: string };
const password = `puffin-${randomBytes(6).toString("base64url")}`;
const oldUsers = read<Row[]>("users", []);
const old = oldUsers.find((u) => u.email === EMAIL);
const userId = randomUUID();
const userWallet = fakeWallet();
const user = { id: userId, email: EMAIL, name: "Sam", passwordHash: hashPassword(password), wallet: userWallet, country: "us", test: true, createdAt: Date.now() };
write("users", [...oldUsers.filter((u) => u.email !== EMAIL), user]);

// 3. Saved people
const people = [
  { name: "Maria Silva", currency: "wBRL", rate: 5.58 },
  { name: "Chidi Okafor", currency: "cNGN", rate: 1442.5 },
  { name: "Putri Wulandari", currency: "IDRX", rate: 18386 },
  { name: "Lucas Fernández", currency: "wARS", rate: 1721.4 },
].map((p) => ({ ...p, id: randomUUID(), wallet: fakeWallet() }));
write("recipients", [
  ...read<Row[]>("recipients", []).filter((r) => r.userId !== old?.id),
  ...people.map((p) => ({ id: p.id, name: p.name, wallet: p.wallet, currency: p.currency, userId, createdAt: Date.now() })),
]);

// 4. Sample payments over the last six months: [months ago, day, person, dollars, status]
const plan: [number, number, number, number, "delivered" | "refunded"][] = [
  [0, 28, 0, 25, "delivered"], [0, 21, 1, 15, "delivered"], [0, 12, 0, 20, "delivered"], [0, 4, 2, 12, "delivered"],
  [1, 27, 0, 25, "delivered"], [1, 15, 3, 10, "refunded"], [1, 9, 1, 18, "delivered"],
  [2, 26, 0, 20, "delivered"], [2, 11, 2, 15, "delivered"],
  [3, 29, 0, 25, "delivered"], [3, 18, 1, 20, "delivered"], [3, 3, 3, 8, "delivered"],
  [4, 25, 0, 15, "delivered"],
  [5, 28, 0, 10, "delivered"], [5, 14, 2, 6, "delivered"],
];
const now = new Date();
const samples: Record<string, object> = {};
for (const [back, day, who, usd, status] of plan) {
  const d = new Date(now.getFullYear(), now.getMonth() - back, 1, 14, 30);
  const last = back === 0 ? now.getDate() : new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  const p = people[who];
  const id = `sample-${randomBytes(5).toString("hex")}`;
  samples[id] = {
    id,
    status,
    payer: userWallet,
    recipient: p.wallet,
    currency: p.currency,
    amountUsd: String(usd),
    received: status === "delivered" ? (usd * p.rate * 0.9998).toFixed(p.currency === "IDRX" ? 0 : 2) : undefined,
    createdAt: d.getTime(),
    updatedAt: d.getTime(),
    sample: true,
    userId,
  };
}
const keep = Object.fromEntries(
  Object.entries(read<Record<string, Row>>("sample-payments", {})).filter(([, v]) => v.userId !== old?.id),
);
write("sample-payments", { ...keep, ...samples });

// 5. Same account in Supabase, when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set in .env.
//    The old demo account is deleted first; its saved wallets, samples and photo go with it.
if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
  const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const check = (r: { error: { message: string } | null }, what: string) => {
    if (r.error) throw new Error(`Supabase ${what}: ${r.error.message}`);
  };
  check(await sb.from("users").delete().eq("email", EMAIL), "delete old demo user");
  check(
    await sb.from("users").insert({
      id: user.id, email: user.email, name: user.name, password_hash: user.passwordHash,
      wallet: user.wallet, country: user.country, test: true, created_at: user.createdAt,
    }),
    "insert demo user",
  );
  check(
    await sb.from("recipients").insert(
      people.map((p) => ({ id: p.id, user_id: userId, name: p.name, wallet: p.wallet, currency: p.currency, created_at: Date.now() })),
    ),
    "insert saved wallets",
  );
  check(
    await sb.from("payments").insert(
      Object.values(samples).map((s) => {
        const p = s as Record<string, unknown>;
        return {
          id: p.id, status: p.status, payer: p.payer, recipient: p.recipient, currency: p.currency,
          amount_usd: p.amountUsd, received: p.received ?? null, created_at: p.createdAt, updated_at: p.updatedAt,
          sample: true, user_id: userId,
        };
      }),
    ),
    "insert sample payments",
  );
  console.log("Demo account written to Supabase too.");
} else {
  console.log("No Supabase keys in .env, so the demo account is in local files only.");
}

// 6. Sign-in details for the person testing (gitignored, never printed)
writeFileSync(
  path.join(DATA, "test-account.txt"),
  `Puffin local test account (sample data only)\n\nSign in at: http://localhost:3010/signin\nEmail:     ${EMAIL}\nPassword:  ${password}\n`,
);
console.log(`Test account ready: ${people.length} saved people, ${plan.length} sample payments.`);
console.log(`Sign-in details: ${path.join(DATA, "test-account.txt")}`);
