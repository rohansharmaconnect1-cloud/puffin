import { Faq } from "@/components/Faq";
import { Flag } from "@/components/Flag";
import { Header, Wordmark } from "@/components/Header";
import { PayCard } from "@/components/PayCard";
import { PuffinMark } from "@/components/PuffinMark";
import { parsePrefill } from "@/lib/prefill";
import { Rates } from "@/components/Rates";
import { Reveal } from "@/components/Reveal";
import { Safety } from "@/components/Safety";
import { MoneyFlow } from "@/components/MoneyFlow";
import { Suspense } from "react";
import Link from "next/link";

const AGENT_ID = 10183;
const COUNTRIES = ["br", "mx", "ar", "co", "ng", "id"];
// The three ways in, shown as soft cards at the end of the page.
const NEXT = [
  ["/#send", "Send money", "Pay someone abroad from your own wallet.", "bg-sky"],
  ["/get-paid", "Get paid", "Make a link or QR code and get paid in your currency.", "bg-mint"],
  ["/proof", "See the proof", "Every real payout, with a link to check it on Celo.", "bg-sand"],
];
const WRAP = "mx-auto max-w-[1200px] px-5 md:px-6";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="overflow-x-clip bg-page">
      <Header />

      {/* Hero: words on the left, the real pay box on a soft panel on the right */}
      <section className={`${WRAP} pt-28 md:pt-36 pb-16 md:pb-24 grid lg:grid-cols-[1fr_520px] gap-12 lg:gap-16 items-center`}>
        <div>
          <p className="rise inline-flex items-center gap-2 text-[15px] font-semibold text-muted">
            <span className="live-dot" />
            Live on
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/celo-wordmark.svg" alt="Celo" className="h-[12px] w-auto brightness-0 opacity-60" />
          </p>
          <h1 className="rise display mt-5 text-[46px] sm:text-[60px] xl:text-[72px]" style={{ animationDelay: "80ms" }}>
            Pay anyone abroad in their own money
          </h1>
          <p className="rise mt-6 max-w-[460px] text-[19px] leading-[1.5] text-muted" style={{ animationDelay: "160ms" }}>
            Send dollars from your crypto wallet. A few seconds later, they get reais, pesos, naira or rupiah in theirs.
          </p>
          <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "220ms" }}>
            <Link href="/#send" className="cta cta-main">
              Send a payment
            </Link>
            <Link href="/proof" className="cta cta-quiet">
              See real payments <Arrow />
            </Link>
          </div>
          <div className="rise mt-10 flex items-center gap-3" style={{ animationDelay: "280ms" }}>
            <div className="flex -space-x-1.5">
              {COUNTRIES.map((c) => (
                <span key={c} className="rounded-full ring-2 ring-page">
                  <Flag iso={c} size={24} />
                </span>
              ))}
            </div>
            <span className="text-[14px] text-muted">Brazil, Mexico, Argentina, Colombia, Nigeria, Indonesia</span>
          </div>
        </div>

        <div id="send" className="rise rounded-[36px] bg-sky px-4 py-8 sm:p-10 flex flex-col items-center" style={{ animationDelay: "200ms" }}>
          <Suspense fallback={<PayCard />}>
            <LinkedPayCard searchParams={searchParams} />
          </Suspense>
          <dl className="mt-6 w-full max-w-[440px] grid grid-cols-3 divide-x divide-ink/10">
            <Fact k="Arrives in" v="~10 sec" />
            <Fact k="Fee" v="$0.001" />
            <Fact k="Per payment" v="$1–$25" />
          </dl>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className={`${WRAP} py-16 md:py-24`}>
        <Reveal>
          <SectionTitle
            title={
              <>
                One signature, <PuffinMark className="pm-inline" /> about ten seconds
              </>
            }
            href="/#send"
            link="Try it"
          />
        </Reveal>
        <Reveal delay={100} className="mx-auto mt-10 max-w-[880px] rounded-[28px] bg-white p-5 md:px-10 md:py-8">
          <MoneyFlow />
        </Reveal>
      </section>

      {/* Rates */}
      <section id="rates" className={`${WRAP} py-16 md:py-24`}>
        <Reveal>
          <SectionTitle title="What $1 is worth today" />
          <p className="mx-auto mt-5 max-w-[520px] text-center text-[17px] leading-relaxed text-muted">
            Rates come from Textile FX and update every 30 seconds. If nobody is trading a currency right now, Puffin
            won&apos;t send until it&apos;s back.
          </p>
        </Reveal>
        <Reveal delay={120} className="mt-12">
          <Rates />
        </Reveal>
      </section>

      <Safety />

      {/* FAQ */}
      <section id="faq" className={`${WRAP} py-16 md:py-24 grid lg:grid-cols-[1fr_1.4fr] gap-10 lg:gap-16`}>
        <Reveal>
          <h2 className="title text-[40px] md:text-[52px]">Questions</h2>
          <p className="mt-4 max-w-[320px] text-[17px] leading-relaxed text-muted">What people usually ask before their first payment.</p>
        </Reveal>
        <Reveal delay={100} className="rounded-[32px] bg-white px-6 md:px-8 [&>div]:border-t-0 [&>div>div:last-child]:border-b-0">
          <Faq items={FAQ} />
        </Reveal>
      </section>

      {/* Closing */}
      <section className={`${WRAP} pt-16 md:pt-24 pb-10`}>
        <Reveal className="text-center">
          <h2 className="display text-[48px] sm:text-[64px] md:text-[84px]">
            Start with a <PuffinMark className="pm-inline" /> dollar.
            <br />
            <span className="text-ink/35">Check every cent.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-[420px] text-[18px] leading-relaxed text-muted">
            Payments run from $1 to $25, and every one of them is public.
          </p>
        </Reveal>
        <Reveal delay={100} className="mt-14 grid md:grid-cols-3 gap-3">
          {NEXT.map(([href, title, body, bg]) => (
            <Link
              key={href}
              href={href}
              className={`group flex flex-col min-h-[200px] p-7 rounded-[32px] ${bg} transition-transform duration-300 ease-[var(--ease)] hover:-translate-y-1`}
            >
              <span className="flex items-center justify-between text-[22px] font-semibold tracking-[-0.03em]">
                {title}
                <span className="grid place-items-center size-10 rounded-full bg-white/70 transition-colors duration-200 group-hover:bg-white">
                  <Arrow />
                </span>
              </span>
              <span className="mt-auto pt-8 max-w-[260px] text-[16px] leading-normal text-ink/70">{body}</span>
            </Link>
          ))}
        </Reveal>
      </section>

      <footer className={`${WRAP} py-10 flex flex-col md:flex-row gap-4 md:items-center justify-between text-[14px] text-muted`}>
        <Wordmark size={18} />
        <span>Built on Celo · Rates by Textile FX · Agent #{AGENT_ID}</span>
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

// Centred section heading, with an optional small pill link under it.
function SectionTitle({ title, href, link }: { title: React.ReactNode; href?: string; link?: string }) {
  return (
    <div className="text-center">
      <h2 className="title mx-auto max-w-[760px] text-[40px] md:text-[60px]">{title}</h2>
      {href && (
        <Link href={href} className="cta cta-quiet mt-6">
          {link} <Arrow />
        </Link>
      )}
    </div>
  );
}

function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M17 15V7H9M17 7L7 17" />
    </svg>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="py-1 text-center flex flex-col-reverse">
      <dt className="mt-0.5 text-[13px] text-ink/55">{k}</dt>
      <dd className="text-[16px] font-semibold tracking-[-0.02em]">{v}</dd>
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
