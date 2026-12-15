// Isometric line graphics for the landing page. Writes ../public/art/*.svg.
// Run: node art/build.mjs   then: node art/check.mjs art/build.mjs --display 320
// iso.js, check.mjs and render.mjs are unchanged copies of the iso-graphics skill's scripts.
import { Scene, fit, themeFrom } from './iso.js';
import { writeFileSync } from 'node:fs';

// Quiet on purpose: thin cool-grey lines, no labels, one pale Puffin blue on the part that matters.
const theme = () => new Scene(themeFrom({ bg: '#ffffff', ink: '#a6abb6', accent: '#c3d2fa' }),
  { width: 0.75, faint: 'rgba(110,118,135,0.24)', detail: 'rgba(110,118,135,0.3)' });
const save = (name, s, frame, title) =>
  writeFileSync(new URL(`../public/art/${name}.svg`, import.meta.url), s.toSVG({ view: frame, pad: 0, title, background: false }));
const corners = (s, x0, y0, w, d, z) => [[x0, y0], [x0 + w, y0], [x0 + w, y0 + d], [x0, y0 + d]].forEach(([x, y]) => s.node([x, y, z], { size: 2.2 }));
const plate = (s, x, y, w, d, h = 5) => { s.box(x, y, 0, w, d, h, { hatch: { face: 'left', step: 2.5, along: 2 } }); corners(s, x, y, w, d, h); };
const coins = (s, cx, cy, z, n, o = {}) => { for (let i = 0; i < n; i++) s.cylinder(cx, cy, z + i * 5, 22, 4, o); };

// Checked first: a payment with three checks, each one marked once it passes.
{
  const s = theme();
  plate(s, -16, -16, 152, 152, 4);
  s.box(0, 0, 4, 120, 120, 2);
  [0, 1, 2].forEach(i => {
    s.box(12, 14 + i * 34, 6, 70, 22, 0, { hatch: { face: 'top', step: 1.8, along: 2 }, stroke: 'none' });
    s.box(92, 14 + i * 34, 6, 16, 22, 6, { accent: true });
  });
  const frame = fit(s.bb, 1.25, 16);
  s.line([136, 136, 0], [136, 400, 0], { dash: '3 4', faint: true });
  s.line([-16, -16, 0], [-300, -16, 0], { dash: '3 4', faint: true });
  save('checks', s, frame, 'A payment with three checks, each marked as it passes');
}

// Refunds: the coins go out, cannot land, and come straight back to the wallet they left.
{
  const s = theme();
  plate(s, 0, 0, 90, 90);
  coins(s, 45, 45, 5, 3, { accent: true });
  plate(s, 190, 0, 90, 90);
  s.path([[205, 15, 5], [265, 15, 5], [265, 75, 5], [205, 75, 5]], { close: true, dash: '3 3' });
  s.curve([45, 30, 22], [235, 30, 6], { lift: 50 });
  s.curve([235, 60, 6], [45, 60, 22], { lift: 26, dash: '2 4' });
  const frame = fit(s.bb, 1.25, 16);
  s.line([280, 90, 0], [280, 400, 0], { dash: '3 4', faint: true });
  s.line([0, 0, 0], [-300, 0, 0], { dash: '3 4', faint: true });
  save('refund', s, frame, 'A payment that cannot land goes straight back to the wallet it left');
}

// Public: a chain of blocks on Celo; one of them is your payment.
{
  const s = theme();
  plate(s, -14, -14, 300, 74, 4);
  [0, 1, 2, 3].forEach(i => s.box(i * 72, 0, 4, 52, 46, 22, { accent: i === 2, dots: i === 2 ? undefined : { face: 'top', step: 6, r: 0.6, inset: 6 } }));
  [0, 1, 2].forEach(i => s.line([i * 72 + 52, 23, 15], [i * 72 + 72, 23, 15]));
  const frame = fit(s.bb, 1.25, 16);
  s.line([286, 60, 0], [286, 400, 0], { dash: '3 4', faint: true });
  s.line([-14, -14, 0], [-300, -14, 0], { dash: '3 4', faint: true });
  save('ledger', s, frame, 'A chain of public records, one of them marked as your payment');
}
