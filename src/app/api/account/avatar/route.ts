import { existsSync, mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getSessionUser, publicProfile, updateUser } from "@/lib/auth";
import { DATA_DIR } from "@/lib/db";

// Profile pictures are saved on the server, so they show up on every device you sign in from.
// The browser crops and shrinks the photo to a 256px JPEG first; we only accept that.
const MAX_BYTES = 200_000;
const dir = path.join(DATA_DIR, "avatars");

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (user.test) return Response.json({ error: "The demo account is read-only. Make your own account to change this." }, { status: 403 });

  const { image } = (await req.json().catch(() => ({}))) as { image?: unknown };
  const match = typeof image === "string" ? /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(image) : null;
  if (!match) return Response.json({ error: "Upload a photo (JPG or PNG)." }, { status: 400 });

  const bytes = Buffer.from(match[1], "base64");
  const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isJpeg) return Response.json({ error: "That file isn't a photo we can use." }, { status: 400 });
  if (bytes.length > MAX_BYTES) return Response.json({ error: "That photo is too large." }, { status: 400 });

  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, `${user.id}.jpg`), bytes);
  return Response.json(publicProfile(updateUser(user.id, { avatar: Date.now() })!));
}

export async function DELETE() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (user.test) return Response.json({ error: "The demo account is read-only. Make your own account to change this." }, { status: 403 });
  const file = path.join(dir, `${user.id}.jpg`);
  if (existsSync(file)) unlinkSync(file);
  return Response.json(publicProfile(updateUser(user.id, { avatar: undefined })!));
}
