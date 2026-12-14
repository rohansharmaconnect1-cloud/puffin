import { Flag } from "./Flag";
import { Reveal } from "./Reveal";

// A dark section: three ruled cells, each a small piece of Puffin's own UI on a dotted surface.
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
    <section id="proof" className="bg-ink text-white">
      <div className="mx-auto max-w-[1200px] border-x border-white/10 px-6 py-20 md:py-28">
        <Reveal className="text-center">
          <div className="chip chip-dark">Safety</div>
          <h2 className="title mt-5 text-[36px] md:text-[48px]">
            You can check <span className="text-white/40">every payment.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-[480px] text-[17px] leading-relaxed text-white/60">
            Your money only moves when everything checks out, and every step leaves a public record.
          </p>
        </Reveal>

        <Reveal delay={120} className="mt-14">
          <div className="grid md:grid-cols-3 border-t border-l border-white/10">
            {CELLS.map((c) => (
              <div key={c.tag} className="flex flex-col p-5 border-r border-b border-white/10">
                <div className="sf-sky" aria-hidden>
                  {c.visual}
                </div>
                <span className="mono-label mt-6 text-white/40">{c.tag}</span>
                <h3 className="pt-2 text-[20px] title">{c.title}</h3>
                <p className="pt-2 text-[15px] leading-relaxed text-white/60">{c.body}</p>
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
