import { Faq } from "@/components/Faq";
import { Flag, FlagStack } from "@/components/Flag";
import { Header, Wordmark } from "@/components/Header";
import { PayCard } from "@/components/PayCard";
import { PuffinMark } from "@/components/PuffinMark";
import { parsePrefill } from "@/lib/prefill";
import { Rates } from "@/components/Rates";
import { Reveal } from "@/components/Reveal";
import { Safety } from "@/components/Safety";
import { CITY, city } from "@/lib/city";
import { Suspense } from "react";
import Link from "next/link";

const AGENT_ID = 10183;
const COUNTRIES = ["br", "mx", "ar", "co", "ng", "id"];
// Unsplash photos, shown as they are (no overlays). Credited in the footer.
const PHOTO = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=75&w=2400`;
const STEPS = [
  ["You sign once", "Pay in USD₮ on Celo. No gas needed."],
  ["The agent checks", "It gets a firm price before taking anything."],
  ["Textile converts", "Your dollars become their local currency."],
  ["They get paid", "It lands in their wallet in about 10 seconds."],
];
const FOOTER = [
  ["/#send", "Send money"],
  ["/get-paid", "Get paid"],
  ["/proof", "Proof"],
  ["/signin", "Sign in"],
];

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="overflow-x-clip bg-page">
      <Header />

      {/* Opening: one long sentence on the right half, status and countries on the left */}
      <section className="g pt-32 md:pt-44 pb-14 md:pb-20 gap-y-10">
        <div className="side flex flex-col justify-between gap-8 md:row-start-1">
          <p className="rise inline-flex items-center gap-2 text-[15px] text-muted">
            <span className="live-dot" />
            Live on
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/celo-wordmark.svg" alt="Celo" className="h-[12px] w-auto brightness-0 opacity-60" />
          </p>
          <div className="rise hidden md:block" style={{ animationDelay: "240ms" }}>
            <p className="max-w-[300px] text-[17px] leading-relaxed text-muted">
              Send dollars from your crypto wallet. They get their own currency in about ten seconds.
            </p>
            <div className="mt-5 text-[30px] leading-none">
              <FlagStack isos={COUNTRIES} href="#rates" label="See rates for Brazil, Mexico, Argentina, Colombia, Nigeria and Indonesia" />
            </div>
          </div>
        </div>
        <div className="main md:row-start-1">
          <h1 className="rise display text-[36px] sm:text-[48px] xl:text-[64px] max-w-[15em]" style={{ animationDelay: "80ms" }}>
            Pay anyone in Brazil, Mexico, Argentina, Colombia, Nigeria or Indonesia in their own money.
          </h1>
          <div className="rise mt-10 flex flex-wrap gap-3" style={{ animationDelay: "180ms" }}>
            <Link href="/#send" className="cta cta-main">
              Send a payment
            </Link>
            <Link href="/proof" className="cta cta-quiet">
              See real payments <Arrow />
            </Link>
          </div>
        </div>
      </section>

      {/* The real pay box, on a full-width photo */}
      <section id="send" className="band">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={PHOTO(CITY.saoPaulo)} alt="São Paulo: towers along the Pinheiros river under a blue sky." fetchPriority="high" />
        <div className="g relative py-16 md:py-28 lg:min-h-[88vh] items-center">
          <div className="col-span-12 flex justify-center">
            <Suspense fallback={<PayCard wide />}>
              <LinkedPayCard searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </section>
      <dl className="g gap-y-8 pt-8">
        <Fact k="Arrives in" v="~10 sec" />
        <Fact k="Network fee" v="$0.001" />
        <Fact k="Per payment" v="$1–$25" />
      </dl>

      {/* Statement, with inline chips: the arrow goes to the pay box, the flags fan out and go to the rates */}
      <section className="g" style={{ paddingTop: "var(--space)" }}>
        <Reveal className="col-span-12 lg:col-start-2 lg:col-span-10 text-center">
          <p className="text-[30px] sm:text-[44px] xl:text-[58px] leading-[1.14] tracking-[-0.04em] font-medium text-balance">
            Puffin{" "}
            <a href="#send" className="chip" aria-label="Go to the pay box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>{" "}
            turns dollars from your wallet into reais, pesos, naira and rupiah{" "}
            <FlagStack isos={COUNTRIES} href="#rates" label="See rates for Brazil, Mexico, Argentina, Colombia, Nigeria and Indonesia" />{" "}
            for the people you pay. <span className="text-ink/35">It checks every payment</span>{" "}
            <span className="chip" aria-hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <path className="draw" d="M4.5 12.5l5 5L19.5 7" />
              </svg>
            </span>{" "}
            <span className="text-ink/35">before anything moves.</span>
          </p>
        </Reveal>
      </section>

      {/* Get paid: a card with the words on one side and a photo with a payment-link preview on the other */}
      <section className="g" style={{ paddingTop: "var(--space)" }}>
        <Reveal className="col-span-12 lg:col-start-2 lg:col-span-10 grid md:grid-cols-2">
          <div className="tile flex flex-col justify-center gap-6 p-8 sm:p-12 lg:p-16" style={city(CITY.jakarta)}>
            <span className="w-fit bg-[#c3d2fa]/60 px-2.5 py-1 text-[13px] font-medium text-[#2b4aa8]">No account needed</span>
            <h2 className="h2 max-w-[10em]">Get paid in your own currency.</h2>
            <p className="max-w-[360px] text-[17px] leading-relaxed text-muted">
              Make a link or a QR code. People pay you in dollars, you get your currency. Share it in a chat, print it on a counter or put it on an invoice.
            </p>
            <Link href="/get-paid" className="cta cta-main self-start">
              Make your link
            </Link>
          </div>
          <div className="band feather md:order-first min-h-[460px] grid place-items-center py-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={PHOTO(CITY.lagos)} alt="" loading="lazy" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={PHOTO(CITY.lagos)} alt="Lagos: boats on the lagoon beside a long bridge and the city." loading="lazy" />
            <LinkPreview />
          </div>
        </Reveal>
      </section>

      {/* How it works: four steps */}
      <section id="how" className="g gap-y-8" style={{ paddingTop: "var(--space)" }}>
        {STEPS.map(([t, b], i) => (
          <Reveal key={t} delay={i * 60} className="col-span-6 md:col-span-3 border-t border-line pt-4">
            <span className="text-[14px] text-faint">0{i + 1}</span>
            <p className="mt-6 text-[18px] font-medium tracking-[-0.02em]">{t}</p>
            <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{b}</p>
          </Reveal>
        ))}
      </section>

      {/* Safety: three feature rows */}
      <section id="proof" style={{ paddingTop: "var(--space)" }}>
        <Safety />
      </section>

      {/* Rates */}
      <section id="rates" className="g gap-y-10" style={{ paddingTop: "var(--space)" }}>
        <Reveal className="col-span-12 lg:col-start-3 lg:col-span-8 flex flex-col items-center gap-6 text-center">
          <h2 className="h2 max-w-[12em] text-balance">What one dollar is worth right now.</h2>
          <p className="max-w-[440px] text-[17px] leading-relaxed text-muted">
            Rates come from Textile FX and update every 30 seconds. If nobody is trading a currency, Puffin won&apos;t send until it&apos;s back.
          </p>
        </Reveal>
        <Reveal delay={100} className="col-span-12 lg:col-start-3 lg:col-span-8">
          <Rates />
        </Reveal>
      </section>

      {/* Questions */}
      <section id="faq" className="g gap-y-10" style={{ paddingTop: "var(--space)" }}>
        <Reveal className="col-span-12 lg:col-start-3 lg:col-span-8 flex justify-center text-center">
          <h2 className="h2 max-w-[12em] text-balance">What people ask before their first payment.</h2>
        </Reveal>
        <Reveal delay={100} className="col-span-12 lg:col-start-3 lg:col-span-8">
          <Faq items={FAQ} />
        </Reveal>
      </section>

      {/* Closing */}
      <section className="g" style={{ paddingBlock: "var(--space)" }}>
        <Reveal className="col-span-12 flex flex-col items-center gap-10 text-center">
          <h2 className="display text-[44px] sm:text-[64px] xl:text-[88px]">
            Start with a <PuffinMark className="pm-inline" /> dollar.
            <br />
            <span className="text-ink/35">Check every cent.</span>
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/#send" className="cta cta-main">
              Send a payment
            </Link>
            <Link href="/get-paid" className="cta cta-quiet">
              Get paid <Arrow />
            </Link>
          </div>
        </Reveal>
      </section>

      <footer className="g gap-y-8 py-10 text-[14px] text-muted">
        <div className="col-span-12 md:col-span-5 flex flex-col gap-3">
          <Wordmark size={18} />
          <span>Built on Celo · Rates by Textile FX · Agent #{AGENT_ID}</span>
        </div>
        <nav className="col-span-12 md:col-start-7 md:col-span-6 flex flex-wrap gap-x-7 gap-y-2 md:justify-end md:items-start">
          {FOOTER.map(([href, label]) => (
            <Link key={href} href={href} className="text-ink hover:text-muted transition-colors duration-200">
              {label}
            </Link>
          ))}
          <span>Photos: Unsplash</span>
        </nav>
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

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="col-span-12 sm:col-span-4 flex flex-col-reverse border-t border-line pt-4">
      <dt className="mt-1 text-[14px] text-muted">{k}</dt>
      <dd className="text-[32px] md:text-[40px] leading-none font-medium tracking-[-0.04em] tabular-nums">{v}</dd>
    </div>
  );
}

// A still preview of the get-paid screen. The QR code is real: it opens /get-paid.
function LinkPreview() {
  return (
    <div className="relative w-[280px] bg-white p-6 shadow-[0_24px_60px_-24px_rgba(10,20,60,0.35)]">
      <div className="flex items-center justify-between text-[14px]">
        <span className="font-medium">Your payment link</span>
        <span className="inline-flex items-center gap-1.5 text-muted">
          <Flag iso="br" size={16} /> BRL
        </span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/art/qr.svg" alt="QR code that opens Puffin's get-paid page" className="mt-6 mx-auto size-[168px]" />
      <p className="mt-6 text-[13px] text-muted truncate">puffin-chi.vercel.app/?to=0x…&amp;c=BRL</p>
      <Link href="/get-paid" className="btn mt-3 h-10 w-full grid place-items-center text-[14px]">
        Make yours
      </Link>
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

// Payment links (/?to=0x..&c=BRL&r=500) fill the pay box in. Reading the URL is dynamic, so it
// streams in under Suspense while the rest of the page stays static. The key makes React build
// a fresh pay box when the link changes, instead of keeping the previous box's state.
async function LinkedPayCard({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const prefill = parsePrefill(await searchParams);
  return <PayCard key={JSON.stringify(prefill)} prefill={prefill} wide />;
}
