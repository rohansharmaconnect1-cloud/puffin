import { getSessionUser, publicProfile, updateUser } from "@/lib/auth";
import { deleteAvatar, saveAvatar } from "@/lib/avatars";

// Profile pictures are saved on the server, so they show up on every device you sign in from.
// The browser crops and shrinks the photo to a 256px JPEG first; we only accept that.
const MAX_BYTES = 200_000;
const READ_ONLY = "The demo account is read-only. Make your own account to change this.";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (user.test) return Response.json({ error: READ_ONLY }, { status: 403 });

  const { image } = (await req.json().catch(() => ({}))) as { image?: unknown };
  const match = typeof image === "string" ? /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(image) : null;
  if (!match) return Response.json({ error: "Upload a photo (JPG or PNG)." }, { status: 400 });

  const bytes = Buffer.from(match[1], "base64");
  const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isJpeg) return Response.json({ error: "That file isn't a photo we can use." }, { status: 400 });
  if (bytes.length > MAX_BYTES) return Response.json({ error: "That photo is too large." }, { status: 400 });

  await saveAvatar(user.id, bytes);
  return Response.json(publicProfile((await updateUser(user.id, { avatar: Date.now() }))!));
}

export async function DELETE() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (user.test) return Response.json({ error: READ_ONLY }, { status: 403 });
  await deleteAvatar(user.id);
  return Response.json(publicProfile((await updateUser(user.id, { avatar: undefined }))!));
}
