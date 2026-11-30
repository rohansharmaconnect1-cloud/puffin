import { AsciiField } from "./AsciiField";
import { Reveal } from "./Reveal";

// Payflow-style grid: hairline cells, a visual on top (ASCII art behind a small UI chip),
// then a title cell and a description cell.
const CELLS = [
  {
    tag: "01 · Verify",
    title: "We check before we pay",
    body: "Puffin confirms your dollars arrived, the amount is right and the recipient is the one you chose, before anything is sent.",
    shape: "shield" as const,
    chip: (
      <Chip>
        <Dot ok /> Transfer verified · $5.00
      </Chip>
    ),
  },
  {
    tag: "02 · Refund",
    title: "Refunds are automatic",
    body: "If a payment can't go through, for example when no one is trading that currency, your dollars come straight back.",
    shape: "loop" as const,
    chip: (
      <Chip>
        <span className="text-puffin">↺</span> Refund sent · $5.00
      </Chip>
    ),
  },
  {
    tag: "03 · Public",
    title: "Everything is public",
    body: "Every payment is recorded on Celo, so anyone can look it up. Our agent is registered on-chain as #10183.",
    shape: "globe" as const,
    chip: (
      <Chip>
        <Dot /> On Celo · Agent #10183
      </Chip>
    ),
  },
];

export function Safety() {
  return (
    <section id="proof" className="border-t border-line">
      <div className="hatch" />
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
          <div className="grid md:grid-cols-3 border-l border-t border-line">
            {CELLS.map((c) => (
              <div key={c.tag} className="border-r border-b border-line flex flex-col">
                <div className="relative h-[240px] overflow-hidden bg-soft/70 grid place-items-center border-b border-line">
                  <AsciiField shape={c.shape} className="absolute inset-0 grid place-items-center m-0 overflow-hidden flex items-center justify-center" />
                  <div className="relative">{c.chip}</div>
                </div>
                <div className="px-6 pt-5">
                  <span className="font-mono text-[11px] tracking-[0.08em] uppercase text-muted">{c.tag}</span>
                </div>
                <h3 className="px-6 pt-2 text-[20px] title">{c.title}</h3>
                <p className="px-6 pt-2 pb-7 text-[15px] leading-relaxed text-muted">{c.body}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
      <div className="hatch" />
    </section>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <div className="sq flex items-center gap-2 bg-white px-4 h-11 text-[14px] font-medium shadow-[0_0_0_1px_var(--line),0_12px_30px_-14px_rgba(10,20,60,0.3)]" style={{ ["--r" as string]: "14px" }}>
      {children}
    </div>
  );
}

function Dot({ ok }: { ok?: boolean }) {
  return ok ? (
    <span className="size-4 rounded-full bg-puffin text-white grid place-items-center text-[10px]">✓</span>
  ) : (
    <span className="size-2 rounded-full bg-puffin" />
  );
}
