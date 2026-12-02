import { Faq } from "@/components/Faq";
import { Flag } from "@/components/Flag";
import { Header, Wordmark } from "@/components/Header";
import { PayCard } from "@/components/PayCard";
import { parsePrefill } from "@/lib/prefill";
import { Rates } from "@/components/Rates";
import { Reveal } from "@/components/Reveal";
import { Safety } from "@/components/Safety";
import { AsciiRail } from "@/components/AsciiRail";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { allPayouts } from "@/lib/proof";

const AGENT_ID = 10183;
const COUNTRIES = ["br", "mx", "ar", "co", "ng", "id"];

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="overflow-x-clip bg-white">
      <Header />

      {/* Hero */}
      <section
        id="send"
        className="mx-auto max-w-[1200px] px-6 pt-32 md:pt-40 pb-20 md:pb-28 grid lg:grid-cols-[1fr_440px] gap-14 lg:gap-20 items-center"
      >
        <div>
          <div className="rise badge" aria-label="Live on Celo">
            <span className="live-dot" />
            <span>Live on</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/celo-wordmark.svg" alt="Celo" className="h-[13px] w-auto" />
          </div>
          <h1 className="rise display mt-7 text-[44px] sm:text-[56px] lg:text-[50px] xl:text-[66px]" style={{ animationDelay: "80ms" }}>
            Pay anyone abroad
            <br />
            <span className="text-muted">in their own money.</span>
          </h1>
          <p className="rise mt-7 max-w-[460px] text-[19px] leading-[1.5] text-muted" style={{ animationDelay: "160ms" }}>
            Send dollars from your crypto wallet. A few seconds later, they get reais, pesos, naira or rupiah in theirs.
          </p>

          <div className="rise mt-9 flex items-center gap-3" style={{ animationDelay: "240ms" }}>
            <div className="flex -space-x-1.5">
              {COUNTRIES.map((c) => (
                <span key={c} className="rounded-full ring-2 ring-white">
                  <Flag iso={c} size={24} />
                </span>
              ))}
            </div>
            <span className="text-[14px] text-muted">Brazil, Mexico, Argentina, Colombia, Nigeria, Indonesia</span>
          </div>
          <Suspense fallback={null}>
            <LiveCount />
          </Suspense>
        </div>

        <div className="rise flex flex-col items-center lg:items-end" style={{ animationDelay: "200ms" }}>
          <div className="w-full max-w-[440px] mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 pl-1 text-[13px] font-medium">
              Try it here
              <svg className="try-arrow" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 5v14M6 13l6 6 6-6" />
              </svg>
            </span>
          </div>
          <Suspense fallback={<PayCard />}>
            <LinkedPayCard searchParams={searchParams} />
          </Suspense>
          <dl className="mt-4 w-full max-w-[440px] grid grid-cols-3 divide-x divide-line">
            <Fact k="Arrives in" v="~10 sec" />
            <Fact k="Fee" v="$0.001" />
            <Fact k="Per payment" v="$1–$25" />
          </dl>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-t border-line">
        <div className="mx-auto max-w-[1200px] px-6 py-24 md:py-32">
          <Reveal>
            <SectionTitle eyebrow="How it works" title="Three steps, about ten seconds." />
          </Reveal>
          <Reveal delay={100} className="mt-16">
            <AsciiRail />
          </Reveal>
          <div className="mt-10 grid md:grid-cols-3 gap-12 md:gap-10">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={150 + i * 90}>
                <div className="text-[56px] font-light tracking-[-0.05em] text-faint leading-none">{s.n}</div>
                <h3 className="mt-6 text-[21px] title">{s.title}</h3>
                <p className="mt-3 text-[16px] leading-relaxed text-muted max-w-[320px]">{s.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Rates */}
      <section id="rates" className="border-t border-line">
        <div className="mx-auto max-w-[1200px] px-6 py-24 md:py-32 grid lg:grid-cols-[1fr_1.3fr] gap-14">
          <Reveal>
            <SectionTitle eyebrow="Live rates" title="What $1 is worth today." />
            <p className="mt-6 max-w-[380px] text-[16px] leading-relaxed text-muted">
              These rates come from Textile FX and update every 30 seconds. If nobody is trading a currency right now, it shows
              here and Puffin won&apos;t send until it&apos;s back.
            </p>
          </Reveal>
          <Reveal delay={120}>
            <Rates />
          </Reveal>
        </div>
      </section>

      <Safety />

      {/* FAQ */}
      <section id="faq" className="border-t border-line">
        <div className="mx-auto max-w-[1200px] px-6 py-24 md:py-32 grid lg:grid-cols-[1fr_1.3fr] gap-14">
          <Reveal>
            <SectionTitle eyebrow="FAQ" title="Questions" />
          </Reveal>
          <Reveal delay={100}>
            <Faq items={FAQ} />
          </Reveal>
        </div>
      </section>

      {/* Closing */}
      <section className="border-t border-line">
        <Reveal className="mx-auto max-w-[1200px] px-6 py-20 md:py-24 flex flex-col items-center text-center">
          <h2 className="title text-[32px] md:text-[40px]">Try it with one dollar.</h2>
          <p className="mt-2 text-[16px] text-muted">It takes about ten seconds.</p>
          <a href="#send" className="btn mt-6 h-11 px-6 rounded-full text-[15px] grid place-items-center">
            Send money
          </a>
        </Reveal>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-[1200px] px-6 py-10 flex flex-col md:flex-row gap-4 md:items-center justify-between text-[14px] text-muted">
          <Wordmark size={18} />
          <span>Built on Celo · Rates by Textile FX · Agent #{AGENT_ID}</span>
        </div>
      </footer>
    </main>
  );
}

const STEPS = [
  { n: "01", title: "You pay in dollars", body: "Choose their country, paste their wallet address, and confirm one payment in your wallet." },
  { n: "02", title: "We convert it", body: "Puffin's agent swaps your dollars into their local currency at the current market rate." },
  { n: "03", title: "They get paid", body: "The money lands in their wallet, and you both get a receipt." },
];

const FAQ: [string, string][] = [
  ["What does the person I'm paying need?", "A crypto wallet that works on Celo, like MiniPay, MetaMask or Rabby. It's free and takes a minute to set up."],
  ["Is it real money?", "Yes. They get a digital version of their currency that's worth the same, one to one. For example, 1 wBRL is worth 1 Brazilian real."],
  ["How do they turn it into cash?", "Most countries have local apps and exchanges that move it into a bank account. Puffin gets the money to them; they cash out however they like."],
  ["What does it cost?", "Puffin is free right now. You pay the current exchange rate and a tiny fee, usually under a cent, and you see both before you send."],
  ["What if something goes wrong?", "If we can't complete a payment, your dollars are sent back to your wallet automatically."],
];

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <div className="eyebrow">{eyebrow}</div>
      <h2 className="title mt-4 text-[38px] md:text-[52px] max-w-[520px]">{title}</h2>
    </div>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="py-1 text-center flex flex-col-reverse">
      <dt className="mt-0.5 text-[12px] text-muted">{k}</dt>
      <dd className="text-[15px] font-medium tracking-[-0.02em]">{v}</dd>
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


// Live count of real payouts, streamed in so the rest of the page stays static.
async function LiveCount() {
  await connection();
  const n = (await allPayouts().catch(() => [])).length;
  if (!n) return null;
  return (
    <Link href="/proof" className="rise mt-5 inline-flex items-center gap-2 text-[14px] text-muted hover:text-ink transition-colors duration-200">
      <span className="live-dot" />
      <span>
        <span className="text-ink font-medium tabular-nums">{n}</span> real payment{n === 1 ? "" : "s"} delivered on Celo · See the proof →
      </span>
    </Link>
  );
}
