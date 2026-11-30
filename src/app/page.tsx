import { PayCard } from "@/components/PayCard";
import { Rates } from "@/components/Rates";

const AGENT_ID = 10183;

export default function Home() {
  return (
    <main className="overflow-x-clip">
      {/* Nav */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl">
        <nav className="mx-auto max-w-[1180px] h-16 px-5 flex items-center justify-between">
          <a href="/" className="flex items-center gap-1.5 text-[22px] font-semibold tracking-[-0.04em]">
            puffin<span className="size-1.5 rounded-full bg-puffin translate-y-1.5" />
          </a>
          <div className="hidden md:flex items-center gap-8 text-[15px] text-muted">
            <a href="#how" className="hover:text-ink transition-colors">How it works</a>
            <a href="#countries" className="hover:text-ink transition-colors">Countries</a>
            <a href="#proof" className="hover:text-ink transition-colors">Proof</a>
          </div>
          <a href="#send" className="h-10 px-5 rounded-full bg-ink text-white text-[15px] font-semibold grid place-items-center">
            Send money
          </a>
        </nav>
      </header>

      {/* Hero + live pay card */}
      <section id="send" className="mx-auto max-w-[1180px] px-5 pt-14 md:pt-20 pb-20 flex flex-col items-center text-center">
        <span className="tag reveal">
          <span className="tag-dot" /> Live on Celo · 6 countries
        </span>
        <h1 className="reveal mt-6 text-[48px] md:text-[84px] leading-[0.95] font-semibold tracking-[-0.045em]" style={{ animationDelay: "60ms" }}>
          Send dollars.
          <br />
          They get local money.
        </h1>
        <p className="reveal mt-6 max-w-[520px] text-[18px] md:text-[20px] leading-[1.45] text-muted" style={{ animationDelay: "120ms" }}>
          Pay anyone in Brazil, Mexico, Argentina, Colombia, Nigeria or Indonesia. Puffin&apos;s agent converts at a live rate and
          delivers in seconds.
        </p>
        <div className="reveal mt-10 w-full flex justify-center" style={{ animationDelay: "180ms" }}>
          <PayCard />
        </div>
      </section>

      <div className="hatch" />

      {/* How it works */}
      <section id="how" className="mx-auto max-w-[1180px] px-5 py-24">
        <SectionHead tag="How it works" title="Three steps. About ten seconds." />
        <div className="mt-14 grid md:grid-cols-3 gap-4">
          <Step n="01" title="You send dollars" body="Type an amount, pick their country, paste their wallet. One tap in your wallet sends USD₮ to Puffin.">
            <MiniRow left="You send" right="$5.00" />
          </Step>
          <Step n="02" title="The agent converts" body="Puffin's agent gets a live quote on Textile FX, swaps to their local stablecoin, and checks every step.">
            <div className="flex items-center gap-2 font-mono text-[12px] uppercase tracking-wider text-muted">
              <span className="size-2 rounded-full bg-puffin animate-pulse" /> Quote · Swap · Pay
            </div>
          </Step>
          <Step n="03" title="They receive local money" body="Reais, pesos, naira or rupiah land in their wallet, with a receipt anyone can verify.">
            <MiniRow left="They receive" right="R$28.17" accent />
          </Step>
        </div>
      </section>

      <div className="hatch" />

      {/* Countries */}
      <section id="countries" className="mx-auto max-w-[1180px] px-5 py-24">
        <SectionHead tag="Live rates" title="Six countries. Real rates, right now." />
        <div className="mt-14">
          <Rates />
        </div>
        <p className="mt-5 text-[14px] text-muted">
          Rates come straight from Textile FX market makers and refresh every 30 seconds. If nobody is trading a currency, Puffin
          waits instead of giving you a bad price.
        </p>
      </section>

      <div className="hatch" />

      {/* Proof */}
      <section id="proof" className="mx-auto max-w-[1180px] px-5 py-24">
        <SectionHead tag="Proof, not promises" title="Every payment is public proof." />
        <div className="mt-14 grid md:grid-cols-3 gap-4">
          <Card title="Limits in code" body="Every payment is checked: $1 minimum, $25 maximum. Anything else is refunded automatically." stat="$1–$25" />
          <Card title="Every payment, public" body="Each transfer, swap and payout links to Celoscan and carries an attribution tag." stat="3 tx" />
          <Card title="A registered agent" body="Puffin's agent has its own on-chain identity on Celo's ERC-8004 registry." stat={`#${AGENT_ID}`} />
        </div>
      </section>

      <div className="hatch" />

      {/* FAQ */}
      <section className="mx-auto max-w-[760px] px-5 py-24">
        <SectionHead tag="FAQ" title="Questions" />
        <div className="mt-10 divide-y divide-line border-y border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between text-[18px] font-medium">
                {q}
                <span className="text-muted transition-transform group-open:rotate-45 text-[22px] leading-none">+</span>
              </summary>
              <p className="mt-3 text-muted leading-relaxed fade-in">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line">
        <div className="mx-auto max-w-[1180px] px-5 py-12 flex flex-col md:flex-row gap-6 md:items-center justify-between">
          <div className="flex items-center gap-1.5 text-[20px] font-semibold tracking-[-0.04em]">
            puffin<span className="size-1.5 rounded-full bg-puffin translate-y-1.5" />
          </div>
          <p className="font-mono text-[12px] uppercase tracking-wider text-muted">
            Built on Celo · Rates by Textile FX · Agent #{AGENT_ID}
          </p>
        </div>
      </footer>
    </main>
  );
}

const FAQ: [string, string][] = [
  ["What does the recipient need?", "Any Celo wallet, like MiniPay, MetaMask or Rabby. They get a stablecoin worth their local currency, one-to-one."],
  ["How do they turn it into cash?", "Local crypto exchanges and apps in each country let them cash out to a bank. Puffin delivers the money; cashing out uses services they already have."],
  ["What does it cost?", "Puffin is free right now. The only costs are the market rate and a tiny Textile FX fee, both shown before you pay."],
  ["What if something goes wrong?", "If the agent can't convert your payment, it sends your dollars straight back to your wallet."],
];

function SectionHead({ tag, title }: { tag: string; title: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <span className="tag">
        <span className="tag-dot" /> {tag}
      </span>
      <h2 className="mt-5 text-[36px] md:text-[56px] leading-[1] font-semibold tracking-[-0.04em] max-w-[760px]">{title}</h2>
    </div>
  );
}

function Step({ n, title, body, children }: { n: string; title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="sq bg-soft p-7 flex flex-col gap-6" style={{ ["--r" as string]: "28px" }}>
      <span className="font-mono text-[12px] tracking-[0.08em] uppercase text-muted">Step {n}</span>
      <div className="sq bg-white p-4 shadow-[0_0_0_1px_var(--line)]" style={{ ["--r" as string]: "18px" }}>
        {children}
      </div>
      <div>
        <h3 className="text-[22px] font-semibold tracking-[-0.03em]">{title}</h3>
        <p className="mt-2 text-muted leading-relaxed">{body}</p>
      </div>
    </div>
  );
}

function MiniRow({ left, right, accent }: { left: string; right: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[14px] text-muted">{left}</span>
      <span className={`text-[22px] font-semibold tracking-tight ${accent ? "text-puffin" : ""}`}>{right}</span>
    </div>
  );
}

function Card({ title, body, stat }: { title: string; body: string; stat: string }) {
  return (
    <div className="sq p-7 shadow-[0_0_0_1px_var(--line)] flex flex-col justify-between min-h-[240px]" style={{ ["--r" as string]: "28px" }}>
      <div className="text-[44px] font-semibold tracking-[-0.04em]">{stat}</div>
      <div>
        <h3 className="text-[20px] font-semibold tracking-[-0.03em]">{title}</h3>
        <p className="mt-2 text-muted leading-relaxed">{body}</p>
      </div>
    </div>
  );
}
