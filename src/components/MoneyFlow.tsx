// One payment, start to finish: your dollars go to Puffin's agent, Textile FX converts them,
// and the money splits out to whichever country you picked. A streak of light runs the route
// and fans out at the end; a dashed line shows the refund path. Pure SVG, no JS.
import { TOKENS, type LocalSymbol } from "../../agent/constants";

const SYMBOLS: LocalSymbol[] = ["wBRL", "wMXN", "wARS", "wCOP", "cNGN", "IDRX"];
const MID = 150;
const LANES = SYMBOLS.map((s, i) => {
  const y = 50 + i * 40;
  return { s, y, d: `M190 ${MID} L716 ${MID} C 780 ${MID}, 790 ${y}, 850 ${y}` };
});

const W = 176;
const NODES = [
  { x: 30, title: "You", value: "$10 USD₮" },
  { x: 290, title: "Puffin agent", value: "Checks the price" },
  { x: 540, title: "Textile FX", value: "Converts" },
];

export function MoneyFlow() {
  return (
    <figure className="mf">
      <svg className="hidden md:block" viewBox="0 22 1000 244" role="img" aria-label="Your dollars go to Puffin's agent, Textile FX converts them, and local money arrives in Brazil, Mexico, Argentina, Colombia, Nigeria or Indonesia. If anything fails, the dollars go back to you.">
        {/* Refund path, back to the sender */}
        <path className="mf-refund" d="M620 112 C 560 20, 170 20, 110 112" />
        <text className="mf-note" x="365" y="40" textAnchor="middle">If anything fails, your dollars come back</text>

        {/* Route lines */}
        {LANES.map((l) => (
          <path key={l.s} className="mf-line" d={l.d} />
        ))}

        {/* A short streak of light runs the route, bending with each curve, then splits into six */}
        {LANES.map((l) => (
          <path key={l.s} className="mf-dot" d={l.d} pathLength="1" />
        ))}

        {/* The three stops; streaks pass behind them */}
        {NODES.map((n) => (
          <g key={n.title}>
            <rect className="mf-card" x={n.x} y={MID - 34} width={W} height="68" rx="14" />
            <text className="mf-title" x={n.x + 20} y={MID - 4}>{n.title}</text>
            <text className="mf-value" x={n.x + 20} y={MID + 17}>{n.value}</text>
          </g>
        ))}

        {/* Where the money lands */}
        {LANES.map((l) => (
          <g key={l.s}>
            <image href={`https://hatscripts.github.io/circle-flags/flags/${TOKENS[l.s].iso}.svg`} x="858" y={l.y - 10} width="20" height="20" />
            <text className="mf-dest" x="886" y={l.y + 4}>{TOKENS[l.s].currency}</text>
          </g>
        ))}
      </svg>

      <ol className="mf-steps">
        <li><b>1</b>You sign once<span>Pay in USD₮ on Celo. No gas needed.</span></li>
        <li><b>2</b>The agent checks<span>It gets a firm price before taking anything.</span></li>
        <li><b>3</b>Textile converts<span>Your dollars become their local currency.</span></li>
        <li><b>4</b>They get paid<span>It lands in their wallet in about 10 seconds.</span></li>
      </ol>
    </figure>
  );
}
