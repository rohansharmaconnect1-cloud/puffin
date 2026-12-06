import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { listRecipients } from "@/lib/recipients";
import { Batch } from "@/components/dashboard/Batch";
import { TOKENS } from "../../../../agent/constants";

export const metadata: Metadata = { title: "Batch · Puffin" };
export const instant = false;

export default async function BatchPage() {
  const user = await getSessionUser();
  if (!user) redirect("/signin");
  const saved = (await listRecipients(user.id)).map((r) => ({ name: r.name, wallet: r.wallet, code: TOKENS[r.currency].currency }));

  return (
    <main className="mx-auto max-w-[1080px] px-6 lg:px-10 pt-8 lg:pt-14 pb-24">
      <div className="rise">
        <h1 className="display text-[40px] md:text-[48px]">Pay several people</h1>
        <p className="mt-3 text-[17px] text-muted">Sign once. Puffin pays everyone, each in their own currency.</p>
      </div>
      <div className="rise mt-10" style={{ animationDelay: "80ms" }}>
        <Batch saved={saved} />
      </div>
    </main>
  );
}
