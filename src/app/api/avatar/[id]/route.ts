import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "@/lib/db";

// Serves a saved profile picture. Ids are random UUIDs; the ?v= version makes it safe to cache forever.
export async function GET(_req: Request, ctx: RouteContext<"/api/avatar/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const file = path.join(DATA_DIR, "avatars", `${id}.jpg`);
  if (!existsSync(file)) return new Response("Not found", { status: 404 });
  return new Response(readFileSync(file), {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
