import { Flag } from "./Flag";
import { PuffinMark } from "./PuffinMark";
import { Reveal } from "./Reveal";

// Three soft cards: a sentence on top, a small piece of Puffin's own UI below.
// The values shown are one sample $5 payment, not live data.
const CELLS = [
  {
    title: "We check before we pay",
    body: "Puffin confirms your dollars arrived, the amount is right and the recipient is the one you chose, before anything is sent.",
    bg: "bg-sky",
    visual: <Verify />,
  },
  {
    title: "Refunds are automatic",
    body: "If a payment can't go through, for example when no one is trading that currency, your dollars come straight back.",
    bg: "bg-mint",
    visual: <Refund />,
  },
  {
    title: "Everything is public",
    body: "Every payment is recorded on Celo, so anyone can look it up. Our agent is registered on-chain as #10183.",
    bg: "bg-lilac",
    visual: <Public />,
  },
];

export function Safety() {
  return (
    <section id="proof" className="mx-auto max-w-[1200px] px-5 md:px-6 py-16 md:py-24">
      <Reveal className="text-center">
        <h2 className="title mx-auto max-w-[760px] text-[40px] md:text-[60px]">
          You can check <PuffinMark className="pm-inline" /> every payment
        </h2>
        <p className="mx-auto mt-5 max-w-[480px] text-[17px] leading-relaxed text-muted">
          Your money only moves when everything checks out, and every step leaves a public record.
        </p>
      </Reveal>

      <Reveal delay={120} className="mt-12 grid md:grid-cols-3 gap-3">
        {CELLS.map((c) => (
          <div key={c.title} className={`flex flex-col rounded-[32px] p-7 ${c.bg}`}>
            <h3 className="text-[22px] title">{c.title}</h3>
            <p className="pt-2 text-[16px] leading-relaxed text-ink/65">{c.body}</p>
            <div className="mt-8 flex-1 grid place-items-center min-h-[280px]" aria-hidden>
              {c.visual}
            </div>
          </div>
        ))}
      </Reveal>
    </section>
  );
}

// Puffin's own pay box, shrunk down, with the three checks the agent runs before paying.
function Verify() {
  return (
    <div className="sf-card w-full max-w-[300px]">
      <div className="sf-field">
        <span className="sf-label">You send</span>
        <span className="sf-amt">5.00 <em>USD₮</em></span>
      </div>
      <div className="sf-field mt-1.5">
        <span className="sf-label">They receive</span>
        <span className="sf-amt">26.56 <em className="inline-flex items-center gap-1"><Flag iso="br" size={14} /> BRL</em></span>
      </div>
      <ul className="mt-3 space-y-1.5 px-1">
        {["Dollars arrived", "Amount matches", "Right recipient"].map((t) => (
          <li key={t} className="flex items-center gap-2 text-[13px]">
            <span className="sf-tick">✓</span>
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

// What happens when a payment can't finish: a short timeline that ends with your money back.
function Refund() {
  const steps: [string, string, string][] = [
    ["You sent $5.00", "To Argentina, in ARS", "done"],
    ["Paused", "No one is trading ARS right now", "warn"],
    ["Refunded", "$5.00 USD₮ back in your wallet", "back"],
  ];
  return (
    <div className="sf-card w-full max-w-[300px]">
      <span className="sf-label px-1">Payment status</span>
      <ol className="sf-line mt-3">
        {steps.map(([t, s, k]) => (
          <li key={t} className={`sf-step sf-${k}`}>
            <span className="sf-node">{k === "back" ? "↺" : k === "warn" ? "!" : "✓"}</span>
            <div>
              <div className="text-[14px] font-medium">{t}</div>
              <div className="text-[12px] text-muted">{s}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

// A Puffin receipt: the same facts anyone can confirm on Celo.
function Public() {
  const rows: [string, React.ReactNode][] = [
    ["Status", <span key="s" className="inline-flex items-center gap-1.5"><span className="live-dot" /> Delivered</span>],
    ["Paid by", "Agent #10183"],
    ["Network", "Celo"],
  ];
  return (
    <div className="sf-card w-full max-w-[300px]">
      <div className="flex items-center gap-2.5 px-1">
        <Flag iso="co" size={28} />
        <div>
          <div className="text-[15px] font-medium tracking-[-0.02em]">$5.00 to Colombia</div>
          <div className="sf-label !normal-case !tracking-normal">Paid in wCOP · sample receipt</div>
        </div>
      </div>
      <dl className="mt-3 border-t border-line">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between py-2 px-1 border-b border-line text-[13px]">
            <dt className="text-muted">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="sf-btn mt-3">View on Celo ↗</div>
    </div>
  );
}
