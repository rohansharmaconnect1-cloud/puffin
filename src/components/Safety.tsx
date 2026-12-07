import { Flag } from "./Flag";
import { Reveal } from "./Reveal";

// Three cells, each a small piece of Puffin's own UI floating on a soft blue sky.
// The values shown are one sample $5 payment, not live data.
const CELLS = [
  {
    tag: "01 · Verify",
    title: "We check before we pay",
    body: "Puffin confirms your dollars arrived, the amount is right and the recipient is the one you chose, before anything is sent.",
    visual: <Verify />,
  },
  {
    tag: "02 · Refund",
    title: "Refunds are automatic",
    body: "If a payment can't go through, for example when no one is trading that currency, your dollars come straight back.",
    visual: <Refund />,
  },
  {
    tag: "03 · Public",
    title: "Everything is public",
    body: "Every payment is recorded on Celo, so anyone can look it up. Our agent is registered on-chain as #10183.",
    visual: <Public />,
  },
];

export function Safety() {
  return (
    <section id="proof" className="border-t border-line">
      <div className="mx-auto max-w-[1200px] px-6 py-24 md:py-32">
        <Reveal className="flex flex-col items-center text-center">
          <span className="badge">
            <span className="live-dot" /> Safety
          </span>
          <h2 className="title mt-5 text-[38px] md:text-[52px] max-w-[640px]">You can check every payment.</h2>
          <p className="mt-5 max-w-[520px] text-[17px] leading-relaxed text-muted">
            Your money only moves when everything checks out, and every step leaves a public record.
          </p>
        </Reveal>

        <Reveal delay={120} className="mt-16">
          <div className="grid md:grid-cols-3 gap-5">
            {CELLS.map((c) => (
              <div key={c.tag} className="flex flex-col">
                <div className="sf-sky" aria-hidden>
                  {c.visual}
                </div>
                <span className="mt-6 font-mono text-[11px] tracking-[0.08em] uppercase text-muted">{c.tag}</span>
                <h3 className="pt-2 text-[20px] title">{c.title}</h3>
                <p className="pt-2 text-[15px] leading-relaxed text-muted">{c.body}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// Puffin's own pay box, shrunk down, with the three checks the agent runs before paying.
function Verify() {
  return (
    <div className="sf-card w-[82%]">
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
    <div className="sf-card w-[82%]">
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
    <div className="sf-card w-[82%]">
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
