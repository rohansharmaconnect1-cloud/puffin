import { Faq } from "@/components/Faq";
import { Flag } from "@/components/Flag";
import { Header, Wordmark } from "@/components/Header";
import { PayCard } from "@/components/PayCard";
import { Rates } from "@/components/Rates";
import { Reveal } from "@/components/Reveal";

const AGENT_ID = 10183;
const FIRST = {
  swap: "0xfa669013fdb420645b23dc1a1d6c8ed3d6cfda8ad73f7c03408a5953e0613079",
  payout: "0xb51f80bceb2c9e6e0861124db59cc61ec44fcb7cf239e7ecdbe65f45001f6846",
};
const COUNTRIES = ["br", "mx", "ar", "co", "ng", "id"];

export default function Home() {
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
        </div>

        <div className="rise flex flex-col items-center lg:items-end" style={{ animationDelay: "200ms" }}>
          <PayCard />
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
            <div className="rail" />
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

      {/* Safety */}
      <section id="proof" className="border-t border-line">
        <div className="mx-auto max-w-[1200px] px-6 py-24 md:py-32 grid lg:grid-cols-2 gap-16 items-center">
          <Reveal>
            <SectionTitle eyebrow="Safety" title="You can check every payment." />
            <ul className="mt-8 space-y-5 max-w-[440px]">
              <Point title="We check before we pay" body="Puffin confirms your dollars arrived before it sends anything." />
              <Point title="Refunds are automatic" body="If a payment can't go through, your dollars come straight back to you." />
              <Point
                title="Everything is public"
                body={`Every payment is recorded on Celo, so anyone can look it up. Our agent is registered as #${AGENT_ID}.`}
              />
            </ul>
          </Reveal>
          <Reveal delay={120} className="flex justify-center lg:justify-end">
            <div className="sq card-shadow bg-white w-full max-w-[420px] p-7" style={{ ["--r" as string]: "30px" }}>
              <div className="flex items-center justify-between">
                <Wordmark size={18} />
                <span className="text-[13px] text-muted">First payment · Nov 29</span>
              </div>
              <div className="mt-10 text-[13px] text-muted">They received</div>
              <div className="mt-1 flex items-center gap-3">
                <span className="text-[48px] leading-none font-medium tracking-[-0.045em]">R$5.64</span>
                <Flag iso="br" size={26} />
              </div>
              <div className="mt-2 text-[15px] text-muted">from $1.00</div>
              <dl className="mt-8 border-t border-line text-[14px]">
                <Row k="Conversion" href={`https://celoscan.io/tx/${FIRST.swap}`} v={short(FIRST.swap)} />
                <Row k="Payment" href={`https://celoscan.io/tx/${FIRST.payout}`} v={short(FIRST.payout)} />
                <Row k="Network" v="Celo" />
              </dl>
            </div>
          </Reveal>
        </div>
      </section>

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
        <Reveal className="mx-auto max-w-[1200px] px-6 py-28 md:py-36 flex flex-col items-center text-center">
          <h2 className="display text-[44px] md:text-[64px]">Try it with one dollar.</h2>
          <p className="mt-5 text-[18px] text-muted">It takes about ten seconds.</p>
          <a href="#send" className="btn mt-9 h-12 px-7 rounded-full text-[16px] grid place-items-center">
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

function Point({ title, body }: { title: string; body: string }) {
  return (
    <li className="flex gap-4">
      <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-puffin" />
      <div>
        <div className="text-[17px] font-medium tracking-[-0.02em]">{title}</div>
        <p className="mt-1 text-[16px] leading-relaxed text-muted">{body}</p>
      </div>
    </li>
  );
}

function Row({ k, v, href }: { k: string; v: string; href?: string }) {
  return (
    <div className="flex items-center justify-between py-3.5 border-b border-line">
      <dt className="text-muted">{k}</dt>
      <dd className="font-mono text-[13px]">
        {href ? (
          <a href={href} target="_blank" className="hover:text-puffin transition-colors">
            {v} ↗
          </a>
        ) : (
          v
        )}
      </dd>
    </div>
  );
}

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
