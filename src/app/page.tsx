import { Faq } from "@/components/Faq";
import { Flag } from "@/components/Flag";
import { Header } from "@/components/Header";
import { Lattice } from "@/components/Lattice";
import { PayCard } from "@/components/PayCard";
import { parsePrefill } from "@/lib/prefill";
import { Rates } from "@/components/Rates";
import { Reveal } from "@/components/Reveal";
import { Safety } from "@/components/Safety";
import { MoneyFlow } from "@/components/MoneyFlow";
import { Suspense } from "react";
import Link from "next/link";

const AGENT_ID = 10183;
const COUNTRIES = [
  ["br", "Brazil"],
  ["mx", "Mexico"],
  ["ar", "Argentina"],
  ["co", "Colombia"],
  ["ng", "Nigeria"],
  ["id", "Indonesia"],
];
// Every section sits in one centred column with a hairline down each side.
const COL = "mx-auto max-w-[1200px] border-x border-line px-6";
// The three ways in, shown in the closing band.
const NEXT = [
  ["/#send", "Send money", "Pay someone abroad from your own wallet."],
  ["/get-paid", "Get paid", "Make a link or QR code and get paid in your currency."],
  ["/proof", "See the proof", "Every real payout, with a link to check it on Celo."],
];

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="overflow-x-clip bg-[#fafafa]">
      <Header />

      {/* Hero: headline, then the real pay box on a blue panel */}
      <section>
        <div className={`${COL} pt-32 md:pt-40 pb-6 text-center`}>
          <div className="rise chip" aria-label="Live on Celo">
            <span className="live-dot" />
            <span>Live on</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/celo-wordmark.svg" alt="Celo" className="h-[11px] w-auto brightness-0" />
          </div>
          <h1 className="rise display mx-auto mt-7 max-w-[860px] text-[44px] sm:text-[60px] lg:text-[76px]" style={{ animationDelay: "80ms" }}>
            Pay anyone abroad <br className="hidden sm:block" />
            <span className="text-ink/40">in their own money.</span>
          </h1>
          <p className="rise mx-auto mt-6 max-w-[500px] text-[18px] leading-[1.5] text-muted" style={{ animationDelay: "160ms" }}>
            Send dollars from your crypto wallet. A few seconds later, they get reais, pesos, naira or rupiah in theirs.
          </p>
          <div className="rise mt-8 flex flex-wrap justify-center gap-2.5" style={{ animationDelay: "220ms" }}>
            <Link href="/#send" className="cta cta-ink">
              Send a payment <span aria-hidden>↓</span>
            </Link>
            <Link href="/proof" className="cta cta-soft">
              See real payments <span aria-hidden>↗</span>
            </Link>
          </div>

          <div id="send" className="rise panel-blue mt-14 rounded-[16px] px-3 py-10 md:py-16" style={{ animationDelay: "280ms" }}>
            <Lattice />
            <div className="relative flex flex-col items-center">
              <span className="mono-label inline-flex items-center gap-1.5 text-white/80">
                Try it here
                <svg className="try-arrow" style={{ color: "inherit" }} width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M12 5v14M6 13l6 6 6-6" />
                </svg>
              </span>
              <div className="glass mt-4 w-full max-w-[456px]">
                <Suspense fallback={<PayCard />}>
                  <LinkedPayCard searchParams={searchParams} />
                </Suspense>
              </div>
              <dl className="mt-6 w-full max-w-[456px] grid grid-cols-3 divide-x divide-white/20">
                <Fact k="Arrives in" v="~10 sec" />
                <Fact k="Fee" v="$0.001" />
                <Fact k="Per payment" v="$1–$25" />
              </dl>
            </div>
          </div>
        </div>

        {/* Where it pays out, as a ruled strip */}
        <div className="border-y border-line">
          <ul className="mx-auto max-w-[1200px] border-x border-line grid grid-cols-3 md:grid-cols-6 md:divide-x divide-line">
            {COUNTRIES.map(([iso, name]) => (
              <li key={iso} className="h-[64px] flex items-center justify-center gap-2 md:gap-2.5 text-[13px] md:text-[14px] font-medium border-line max-md:nth-[-n+3]:border-b">
                <Flag iso={iso} size={20} />
                {name}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How it works */}
      <section id="how">
        <div className={`${COL} py-20 md:py-28`}>
          <Reveal>
            <SectionTitle chip="How it works" title="One signature," tail="about ten seconds." />
          </Reveal>
          <Reveal delay={100} className="mt-12 rounded-[12px] border border-line bg-white p-5 md:p-8">
            <MoneyFlow />
          </Reveal>
        </div>
      </section>

      {/* Rates */}
      <section id="rates" className="border-t border-line">
        <div className={`${COL} py-20 md:py-28`}>
          <Reveal className="grid lg:grid-cols-2 gap-6 lg:gap-14 items-end">
            <SectionTitle chip="Live rates" title="What $1 is worth" tail="today." />
            <p className="max-w-[420px] lg:justify-self-end text-[16px] leading-relaxed text-muted">
              These rates come from Textile FX and update every 30 seconds. If nobody is trading a currency right now, it shows
              here and Puffin won&apos;t send until it&apos;s back.
            </p>
          </Reveal>
          <Reveal delay={120} className="mt-12 bg-white">
            <Rates />
          </Reveal>
        </div>
      </section>

      <Safety />

      {/* FAQ */}
      <section id="faq">
        <div className={`${COL} py-20 md:py-28 grid lg:grid-cols-[1fr_1.3fr] gap-12`}>
          <Reveal>
            <SectionTitle chip="FAQ" title="Questions," tail="answered." />
          </Reveal>
          <Reveal delay={100}>
            <Faq items={FAQ} />
          </Reveal>
        </div>
      </section>

      {/* Closing: the three ways in, then the footer */}
      <footer className="relative overflow-hidden bg-ink text-white">
        <Lattice />
        <div className="relative mx-auto max-w-[1200px] border-x border-white/10 px-6 pt-20 md:pt-28">
          <Reveal>
            <h2 className="title text-[38px] md:text-[56px]">
              Start with a dollar. <span className="text-white/40">Check every cent.</span>
            </h2>
            <p className="mt-4 max-w-[440px] text-[17px] leading-relaxed text-white/60">
              Payments run from $1 to $25, and every one of them is public.
            </p>
            <div className="mt-12 grid md:grid-cols-3 border-t border-l border-white/10">
              {NEXT.map(([href, title, body]) => (
                <Link
                  key={href}
                  href={href}
                  className="group flex flex-col min-h-[160px] p-6 border-r border-b border-white/10 bg-ink transition-colors duration-200 hover:bg-white/[0.06]"
                >
                  <span className="flex items-center justify-between text-[19px] font-medium tracking-[-0.02em]">
                    {title}
                    <span aria-hidden className="text-white/40 transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white">
                      ↗
                    </span>
                  </span>
                  <span className="mt-auto pt-6 max-w-[260px] text-[15px] leading-normal text-white/60">{body}</span>
                </Link>
              ))}
            </div>
          </Reveal>
          <div className="outline-word" aria-hidden>
            puffin
          </div>
          <div className="relative py-8 border-t border-white/10 flex flex-col md:flex-row gap-4 md:items-center justify-between text-[14px] text-white/50">
            <span className="text-[18px] font-medium tracking-[-0.04em] text-white">puffin</span>
            <span>Built on Celo · Rates by Textile FX · Agent #{AGENT_ID}</span>
          </div>
        </div>
      </footer>
    </main>
  );
}

const FAQ: [string, string][] = [
  ["What does the person I'm paying need?", "A crypto wallet that works on Celo, like MiniPay, MetaMask or Rabby. It's free and takes a minute to set up."],
  ["Is it real money?", "Yes. They get a digital version of their currency that's worth the same, one to one. For example, 1 wBRL is worth 1 Brazilian real."],
  ["How do they turn it into cash?", "Most countries have local apps and exchanges that move it into a bank account. Puffin gets the money to them; they cash out however they like."],
  ["What does it cost?", "Puffin is free right now. You pay the current exchange rate and a tiny fee, usually under a cent, and you see both before you send."],
  ["What if something goes wrong?", "If we can't complete a payment, your dollars are sent back to your wallet automatically."],
];

// Section heading: a small bordered chip, then a two-tone title (ink, then faded ink).
function SectionTitle({ chip, title, tail }: { chip: string; title: string; tail: string }) {
  return (
    <div>
      <div className="chip">{chip}</div>
      <h2 className="title mt-5 text-[36px] md:text-[48px] max-w-[560px]">
        {title} <span className="text-ink/40">{tail}</span>
      </h2>
    </div>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="py-1 text-center flex flex-col-reverse">
      <dt className="mono-label mt-1 text-white/70">{k}</dt>
      <dd className="text-[16px] font-medium tracking-[-0.02em]">{v}</dd>
    </div>
  );
}

// Payment links (/?to=0x..&c=BRL&r=500) fill the pay box in. Reading the URL is dynamic, so it
// streams in under Suspense while the rest of the page stays static. The key makes React build
// a fresh pay box when the link changes, instead of keeping the previous box's state.
async function LinkedPayCard({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const prefill = parsePrefill(await searchParams);
  return <PayCard key={JSON.stringify(prefill)} prefill={prefill} />;
}
