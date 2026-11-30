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
    <main className="overflow-x-clip bg-[var(--page)] p-2 md:p-2.5">
      <Header />

      {/* Hero: a white rounded box on the grey page */}
      <Box>
      <section id="send" className="mx-auto max-w-[1200px] px-6 pt-32 md:pt-40 pb-20 md:pb-28 grid lg:grid-cols-[1fr_440px] gap-14 lg:gap-20 items-center">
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
          <p className="rise mt-7 max-w-[470px] text-[19px] leading-[1.5] text-muted" style={{ animationDelay: "160ms" }}>
            You send dollars. Puffin&apos;s agent converts them at the live market rate and delivers reais, pesos, naira or
            rupiah straight to their wallet in seconds.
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
      </Box>

      {/* How it works (on grey) */}
      <section id="how">
        <div className="mx-auto max-w-[1200px] px-6 py-24 md:py-32">
          <Reveal>
            <SectionTitle eyebrow="How it works" title="How a payment moves." />
          </Reveal>
          <Reveal delay={100} className="mt-16">
            <div className="rail" />
          </Reveal>
          <div className="mt-10 grid md:grid-cols-3 gap-12 md:gap-10">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={150 + i * 90}>
                <div className="text-[56px] font-light tracking-[-0.05em] text-[#a6a9b3] leading-none">{s.n}</div>
                <h3 className="mt-6 text-[21px] title">{s.title}</h3>
                <p className="mt-3 text-[16px] leading-relaxed text-muted max-w-[320px]">{s.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Rates (white box) */}
      <Box>
      <section id="rates">
        <div className="mx-auto max-w-[1200px] px-6 py-24 md:py-32 grid lg:grid-cols-[1fr_1.3fr] gap-14">
          <Reveal>
            <SectionTitle eyebrow="Live rates" title="What $1 gets them, right now." />
            <p className="mt-6 max-w-[380px] text-[16px] leading-relaxed text-muted">
              Prices come straight from market makers on Textile FX and refresh every thirty seconds. When nobody is quoting a
              currency, Puffin waits rather than give you a bad rate.
            </p>
          </Reveal>
          <Reveal delay={120}>
            <Rates />
          </Reveal>
        </div>
      </section>
      </Box>

      {/* Proof (on grey) */}
      <section id="proof">
        <div className="mx-auto max-w-[1200px] px-6 py-24 md:py-32 grid lg:grid-cols-2 gap-16 items-center">
          <Reveal>
            <SectionTitle eyebrow="Proof" title="Every payment leaves a receipt." />
            <ul className="mt-8 space-y-5 max-w-[440px]">
              <Point title="Checked before it moves" body="The agent verifies your transfer on-chain, then pays exactly what the swap delivered." />
              <Point title="Refunded if it can't convert" body="No traders online, or an amount outside $1–$25? Your dollars go straight back." />
              <Point
                title={`A registered agent, #${AGENT_ID}`}
                body="Puffin's agent has its own identity on Celo's ERC-8004 registry, and every transaction it sends is tagged."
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
              <div className="mt-2 text-[15px] text-muted">from $1.00 · converted on Textile FX</div>
              <dl className="mt-8 border-t border-line text-[14px]">
                <Row k="Swap" href={`https://celoscan.io/tx/${FIRST.swap}`} v={short(FIRST.swap)} />
                <Row k="Payout" href={`https://celoscan.io/tx/${FIRST.payout}`} v={short(FIRST.payout)} />
                <Row k="Network" v="Celo mainnet" />
              </dl>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ (white box) */}
      <Box>
      <section id="faq">
        <div className="mx-auto max-w-[1200px] px-6 py-24 md:py-32 grid lg:grid-cols-[1fr_1.3fr] gap-14">
          <Reveal>
            <SectionTitle eyebrow="FAQ" title="Good questions." />
          </Reveal>
          <Reveal delay={100}>
            <div className="border-t border-line">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group border-b border-line">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[18px] tracking-[-0.02em]">
                    {q}
                    <span className="relative size-4 shrink-0 text-muted">
                      <span className="absolute inset-x-0 top-1/2 h-px bg-current" />
                      <span className="absolute inset-y-0 left-1/2 w-px bg-current transition-transform duration-300 group-open:rotate-90" />
                    </span>
                  </summary>
                  <p className="pb-6 -mt-1 max-w-[560px] text-[16px] leading-relaxed text-muted fade-in">{a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </section>
      </Box>

      {/* Closing (on grey) */}
      <section>
        <Reveal className="mx-auto max-w-[1200px] px-6 py-28 md:py-36 flex flex-col items-center text-center">
          <h2 className="display text-[44px] md:text-[64px]">Send your first payment.</h2>
          <p className="mt-5 text-[18px] text-muted">One dollar is enough to try it.</p>
          <a href="#send" className="btn mt-9 h-12 px-7 rounded-full text-[16px] grid place-items-center">
            Send money
          </a>
        </Reveal>
      </section>

      <footer className="border-t border-black/5">
        <div className="mx-auto max-w-[1200px] px-6 py-10 flex flex-col md:flex-row gap-4 md:items-center justify-between text-[14px] text-muted">
          <Wordmark size={18} />
          <span>Built on Celo · Rates by Textile FX · Agent #{AGENT_ID}</span>
        </div>
      </footer>
    </main>
  );
}

// A white, very rounded box that sits on the grey page.
function Box({ children }: { children: React.ReactNode }) {
  return (
    <div className="sq bg-white my-2 md:my-2.5 first:mt-0 shadow-[0_0_0_1px_rgba(10,10,11,0.04)]" style={{ ["--r" as string]: "44px" }}>
      {children}
    </div>
  );
}

const STEPS = [
  { n: "01", title: "You send dollars", body: "Pick their country, paste their wallet, and approve one USD₮ transfer in your wallet." },
  { n: "02", title: "The agent converts", body: "It checks your transfer, gets a firm quote on Textile FX and swaps to their local stablecoin." },
  { n: "03", title: "They get paid", body: "Reais, pesos, naira or rupiah land in their wallet, with a receipt anyone can check." },
];

const FAQ: [string, string][] = [
  ["What does the person I'm paying need?", "Any Celo wallet, like MiniPay, MetaMask or Rabby. They receive a stablecoin worth their local currency, one to one."],
  ["How do they turn it into cash?", "Local exchanges and apps in each country cash stablecoins out to a bank account. Puffin gets the money to them; cashing out uses services they already use."],
  ["What does it cost?", "Puffin doesn't charge anything right now. You pay the market rate plus a tiny Textile FX fee, both shown before you send."],
  ["What if something goes wrong?", "If the agent can't convert your payment, it sends your dollars straight back to the wallet they came from."],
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
