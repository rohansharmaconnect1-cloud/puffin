// Profile photos: Supabase when configured, local files otherwise. Server-only.
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "./db";
import { db, must } from "./supabase";

const dir = path.join(DATA_DIR, "avatars");
const file = (userId: string) => path.join(dir, `${userId}.jpg`);

export async function saveAvatar(userId: string, jpeg: Buffer) {
  const sb = db();
  if (sb) {
    must(await sb.from("avatars").upsert({ user_id: userId, jpeg_b64: jpeg.toString("base64"), updated_at: Date.now() }), "saveAvatar");
    return;
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(file(userId), jpeg);
}

export async function readAvatar(userId: string): Promise<Buffer | null> {
  const sb = db();
  if (sb) {
    const rows = must(await sb.from("avatars").select("jpeg_b64").eq("user_id", userId).limit(1), "readAvatar") as { jpeg_b64: string }[];
    return rows[0] ? Buffer.from(rows[0].jpeg_b64, "base64") : null;
  }
  return existsSync(file(userId)) ? readFileSync(file(userId)) : null;
}

export async function deleteAvatar(userId: string) {
  const sb = db();
  if (sb) {
    must(await sb.from("avatars").delete().eq("user_id", userId), "deleteAvatar");
    return;
  }
  if (existsSync(file(userId))) unlinkSync(file(userId));
}
