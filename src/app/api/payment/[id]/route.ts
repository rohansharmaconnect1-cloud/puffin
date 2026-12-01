import type { NextRequest } from "next/server";
import { getPayment } from "@/lib/store";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/payment/[id]">) {
  const { id } = await ctx.params;
  const rec = await getPayment(id);
  if (!rec) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(rec);
}
