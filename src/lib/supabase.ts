// Server-only Supabase client. When SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set, accounts,
// saved wallets, payments and photos live in Supabase; otherwise they fall back to local JSON files
// (handy on a laptop with no database). Never import this from a client component.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

export function db(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  client = url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return client;
}

// Throws a readable error for a failed Supabase call, and returns the data otherwise.
export function must<T>(res: { data: T; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
}
