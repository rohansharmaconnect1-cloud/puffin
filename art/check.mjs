// Final check, run after a graphic is done:  node check.mjs <build.mjs | file.svg> [--display 400]
// --display: the narrowest width (px) the graphic will be shown at; text is judged at that size.
// Fails on: text off an iso plane, upside-down or too small, text running off its face, overlapping labels, occlusion
// cycles (shapes drawn over what should hide them), almost-isometric edges (hand-typed or 2:1 "pixel iso" coordinates),
// and the AI tells (blur, CSS 3D, filters, emoji). Exit code 1 on any failure.
import { Scene, isoHash } from './iso.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2), file = args.find(a => !a.startsWith('--'));
const display = Number(args[args.indexOf('--display') + 1]) || 400;
if (!file) { console.error('usage: node check.mjs <build.mjs | file.svg> [--display 400]'); process.exit(2); }

const C = Math.cos(Math.PI / 6), DIRS = { x: [C, 0.5], y: [-C, 0.5], z: [0, -1] };
const near = (u, v, t = 0.03) => Math.abs(u[0] - v[0]) < t && Math.abs(u[1] - v[1]) < t;
const dirOf = v => { for (const [k, d] of Object.entries(DIRS)) { if (near(v, d)) return k; if (near(v, [-d[0], -d[1]])) return '-' + k; } return null; };

function checkSVG(svg, name) {
  const fails = [], warns = [];
  const sig = (svg.match(/data-iso="([0-9a-f]+)"/) || [])[1], inner = svg.slice(svg.indexOf('>') + 2, svg.lastIndexOf('</svg>'));
  const signed = sig && isoHash(inner) === sig; // every point went through project(): its angles are exact by construction
  if (sig && !signed) fails.push('the SVG was edited after iso.js produced it: rebuild it instead of editing the output');
  const vb = (svg.match(/viewBox="([^"]+)"/) || [])[1]?.split(/\s+/).map(Number);
  const scale = vb ? display / vb[2] : 1;
  // text: on an iso plane, reading forwards, big enough at display size
  for (const m of svg.matchAll(/<text([^>]*)>([^<]*)<\/text>/g)) {
    const at = m[1], str = m[2].replace(/&amp;/g, '&').replace(/&lt;/g, '<').trim(), size = Number((at.match(/font-size="([\d.]+)"/) || [])[1] || 16);
    const mt = at.match(/matrix\(([^)]+)\)/);
    if (!mt) { fails.push(`text "${str}" is flat on the screen, not on an iso plane`); continue; }
    const [a, b, c, d] = mt[1].split(/[\s,]+/).map(Number), r = dirOf([a, b]), dn = dirOf([c, d]);
    if (!r || !dn || r.replace('-', '') === dn.replace('-', '') || r.includes('z')) fails.push(`text "${str}" is skewed off the iso planes (matrix ${mt[1]})`);
    else if (a < -0.01) fails.push(`text "${str}" reads backwards / upside down`);
    if (size * scale < 6) fails.push(`text "${str}" is ${(size * scale).toFixed(1)}px at ${display}px wide: too small (min 6px)`);
  }
  // straight edges: every long edge on an iso axis, or clearly off it (a deliberate diagonal); never "almost" on it
  const segs = [];
  const pts = s => [...s.matchAll(/-?[\d.]+(?:e-?\d+)?/g)].map(Number);
  for (const m of svg.matchAll(/<polygon points="([^"]+)"/g)) { const p = pts(m[1]); for (let i = 0; i < p.length; i += 2) segs.push([p[i], p[i + 1], p[(i + 2) % p.length], p[(i + 3) % p.length]]); }
  for (const m of svg.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) segs.push(m.slice(1, 5).map(Number));
  for (const m of svg.matchAll(/<path d="([^"]+)"/g)) {
    for (const run of m[1].split(/(?=M)/)) { if (/[ACQSTHV]/i.test(run)) continue; const p = pts(run); for (let i = 0; i + 3 < p.length; i += 2) segs.push([p[i], p[i + 1], p[i + 2], p[i + 3]]); }
  }
  let nearMiss = 0; const ex = [];
  for (const [x1, y1, x2, y2] of segs) {
    if (Math.hypot(x2 - x1, y2 - y1) < 14) continue;
    const ang = ((Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI) % 180 + 180) % 180;
    const dev = Math.min(...[30, 90, 150].map(t => Math.abs(ang - t)));
    if (dev > 0.4 && dev < 4) { nearMiss++; if (ex.length < 3) ex.push(`(${x1},${y1})→(${x2},${y2}) at ${ang.toFixed(1)}°`); }
  }
  if (nearMiss && !signed) fails.push(`${nearMiss} edge(s) almost but not exactly isometric, e.g. ${ex.join('; ')}. Build them with iso.js; never type projected coordinates`);
  if (/perspective|rotate[XY]\(|feGaussianBlur|blur\(|drop-shadow|filter=/.test(svg)) fails.push('uses blur / filters / CSS 3D: not part of this style');
  if (/\p{Extended_Pictographic}/u.test(svg.replace(/<style>[\s\S]*?<\/style>/, ''))) fails.push('contains emoji');
  if (/animation/.test(svg) && !/prefers-reduced-motion/.test(svg)) fails.push('animates without a prefers-reduced-motion fallback');
  return { name, fails, warns };
}

const reports = [];
if (/\.svg$/i.test(file)) reports.push(checkSVG(readFileSync(file, 'utf8'), file));
else {
  // run the build, catching every scene it renders and every warning iso.js prints
  const scenes = [], warnings = [], toSVG = Scene.prototype.toSVG, warn = console.warn;
  Scene.prototype.toSVG = function (o = {}) { const svg = toSVG.call(this, { ...o, audit: false }); scenes.push({ scene: this, svg }); return svg; };
  const log = console.log; console.log = () => {}; // builds that print their SVG would bury the report
  console.warn = (...m) => warnings.push(m.join(' '));
  try { await import(pathToFileURL(resolve(file)).href); } finally { console.warn = warn; console.log = log; Scene.prototype.toSVG = toSVG; }
  if (!scenes.length) { console.error('the build never called toSVG()'); process.exit(2); }
  scenes.forEach(({ scene, svg }, i) => {
    const r = checkSVG(svg, `${file} #${i + 1}`);
    r.fails.unshift(...scene.audit());
    r.fails.unshift(...warnings.filter(w => w.includes('cycle')));
    reports.push(r);
  });
}
let bad = 0;
for (const r of reports) {
  console.log(`${r.fails.length ? 'FAIL' : 'PASS'}  ${r.name}`);
  for (const f of r.fails) console.log('   ✗ ' + f);
  bad += r.fails.length;
}
process.exit(bad ? 1 : 0);
