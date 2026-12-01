import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { payHref, short } from "@/lib/format";
import { parsePrefill } from "@/lib/prefill";
import { listRecipients } from "@/lib/recipients";
import { Flag } from "@/components/Flag";
import { PayCard } from "@/components/PayCard";
import { TOKENS } from "../../../../agent/constants";

export const metadata: Metadata = { title: "Send · Puffin" };
export const instant = false;

export default async function SendPage({ searchParams }: PageProps<"/dashboard/send">) {
  const user = await getSessionUser();
  if (!user) redirect("/signin");

  const people = (await listRecipients(user.id)).map((r) => {
    const t = TOKENS[r.currency];
    return { ...r, code: t.currency, iso: t.iso ?? "" };
  });
  const prefill = parsePrefill(await searchParams);
  // Name the recipient only when the wallet really is one of this account's saved people.
  const match = prefill.to ? people.find((p) => p.wallet.toLowerCase() === prefill.to!.toLowerCase()) : undefined;
  if (match) prefill.name = match.name;

  return (
    <main className="mx-auto max-w-[1080px] px-6 lg:px-10 pt-8 lg:pt-14 pb-24">
      <div className="rise">
        <h1 className="display text-[40px] md:text-[48px]">Send money</h1>
        <p className="mt-3 text-[17px] text-muted">Pick a saved wallet, or paste any Celo wallet.</p>
      </div>

      <div className="mt-10 grid xl:grid-cols-[440px_1fr] gap-6 items-start">
        <div className="rise" style={{ animationDelay: "80ms" }}>
          <PayCard key={`${prefill.to ?? "new"}-${prefill.currency ?? ""}`} prefill={prefill} />
        </div>

        <section className="rise dash-card sq p-6" style={{ ["--r" as string]: "28px", animationDelay: "140ms" }}>
          <h2 className="text-[17px] font-medium tracking-[-0.02em]">Saved wallets</h2>
          {people.length === 0 ? (
            <p className="mt-4 text-[14px] text-muted">
              You haven&apos;t saved any wallets yet. Add them on your{" "}
              <Link href="/dashboard" className="text-ink underline underline-offset-2">overview</Link>.
            </p>
          ) : (
            <ul className="mt-3 -mx-2">
              {people.map((p) => {
                const on = match?.id === p.id;
                return (
                  <li key={p.id}>
                    <Link
                      href={payHref(p)}
                      scroll={false}
                      className={`flex items-center gap-3 rounded-[16px] px-2 py-2.5 transition-colors duration-200 ${on ? "bg-puffin-soft" : "hover:bg-soft"}`}
                    >
                      <Flag iso={p.iso} size={32} />
                      <div className="flex-1 min-w-0">
                        <div className="text-[15px] font-medium truncate">{p.name}</div>
                        <div className="text-[12px] text-muted font-mono">
                          {short(p.wallet)} · {p.code}
                        </div>
                      </div>
                      {on && <span className="fade-in text-[13px] text-puffin font-medium pr-2">Selected</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {match && (
            <Link href="/dashboard/send" scroll={false} className="mt-3 inline-block text-[13px] text-muted hover:text-ink">
              Clear and pay someone else
            </Link>
          )}
        </section>
      </div>
    </main>
  );
}
