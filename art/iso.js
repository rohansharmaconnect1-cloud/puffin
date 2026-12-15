// iso.js — true isometric (30°) SVG builder. Place things in 3D world units; it does the projection.
// World axes: +x runs down-right on screen, +y runs down-left, +z is up. Visible box faces: top, +y ("left"), +x ("right").
// Works in Node (ESM) and the browser. No dependencies.

const C = Math.cos(Math.PI / 6);
const ELL_RX = Math.SQRT2 * C, ELL_RY = Math.SQRT2 / 2; // a circle of radius r on the ground → ellipse r*ELL_RX by r*ELL_RY

export const project = ([x, y, z = 0]) => [(x - y) * C, (x + y) / 2 - z];
// Grow a screen box [x0,y0,x1,y1] (e.g. a copy of s.bb) by pad, then to the aspect ratio w/h of the card it fills.
// Pass the result as toSVG({ view }); lines drawn past it bleed off the edges.
export const fit = (bb, ratio, pad = 16) => {
  let [x0, y0, x1, y1] = [bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad]; const w = x1 - x0, h = y1 - y0;
  if (w / h < ratio) { const e = (h * ratio - w) / 2; x0 -= e; x1 += e; } else { const e = (w / ratio - h) / 2; y0 -= e; y1 += e; }
  return [x0, y0, x1, y1];
};
const vec = ([x, y, z = 0]) => [(x - y) * C, (x + y) / 2 - z]; // projection of a direction (linear part)
// FNV-1a over the SVG body: the signature toSVG() writes and check.mjs verifies
export const isoHash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
const r2 = n => Math.round(n * 100) / 100;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], (a[2] || 0) + (b[2] || 0)];
const mul = (a, k) => [a[0] * k, a[1] * k, (a[2] || 0) * k];
const sum = p => p[0] + p[1] + (p[2] || 0);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const at = o => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false)
  .map(([k, v]) => `${k}="${esc(v)}"`).join(' ');

// Palettes distilled from the reference set. Faces are opaque so nearer shapes hide what is behind them.
export const THEMES = {
  hairline: { bg: '#ffffff', stroke: '#141414', top: '#ffffff', left: '#fafafa', right: '#f1f1f1', faint: '#e3e3e3', detail: '#9a9a9a', accent: '#2f54ff', accentLeft: '#2340d6', accentRight: '#1b33ad', text: '#6b6b6b', width: 1 },
  mist:     { bg: '#efefef', stroke: '#b9b9b9', top: '#f6f6f6', left: '#ededed', right: '#e5e5e5', faint: '#dddddd', detail: '#cfcfcf', accent: '#3a3a3a', accentLeft: '#2e2e2e', accentRight: '#252525', text: '#8a8a8a', width: 1 },
  dark:     { bg: '#1b1b1b', stroke: 'rgba(255,255,255,0.62)', top: '#1d1d1d', left: '#202020', right: '#171717', faint: 'rgba(255,255,255,0.10)', detail: 'rgba(255,255,255,0.28)', accent: '#f08a5d', accentLeft: '#d9764b', accentRight: '#bf653e', text: 'rgba(255,255,255,0.55)', width: 1 },
  ink:      { bg: '#0b0b0a', stroke: 'rgba(255,255,255,0.20)', top: '#060606', left: '#0f0f0e', right: '#131312', faint: 'rgba(255,255,255,0.06)', detail: 'rgba(255,255,255,0.22)', accent: '#e8e8e6', accentLeft: '#bdbdbb', accentRight: '#9a9a98', text: 'rgba(255,255,255,0.32)', width: 1 },
};

const dot = (x, y, r, fill, shape) => !(r > 0) ? '' : shape === 'square' ? `<rect x="${r2(x - r)}" y="${r2(y - r)}" width="${r2(2 * r)}" height="${r2(2 * r)}" fill="${fill}"/>` : `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(r)}" fill="${fill}"/>`;

const uv = (p, k) => k === 2 ? [p[0], p[1]] : k === 1 ? [p[0], p[2] || 0] : [p[1], p[2] || 0];
// point in polygon, or within tol of its outline
function inPoly([x, y], P, tol = 0) {
  let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; }
  if (c || !tol) return c;
  return P.some((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L));
    return Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy) <= tol; });
}
// convex polygons overlap (separating axis test), with 0.4px slack so shapes that merely touch pass
function polysOverlap(A, B) {
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], nx = a[1] - b[1], ny = b[0] - a[0], L = Math.hypot(nx, ny) || 1;
    const pr = Q => Q.map(([x, y]) => (x * nx + y * ny) / L), pa = pr(A), pb = pr(B);
    if (Math.max(...pa) - 0.4 <= Math.min(...pb) || Math.max(...pb) - 0.4 <= Math.min(...pa)) return false;
  }
  return true;
}

// screen outline(s) an item paints: its polygons, straight-edged filled paths and ellipses, plus any outline it declared
function footprint(m) {
  if (m._fp) return m._fp; const out = [...(m.polys || [])], num = s => [...s.matchAll(/-?[\d.]+(?:e-?\d+)?/g)].map(Number);
  for (const x of m.svg.matchAll(/<polygon points="([^"]+)"[^>]*fill="(?!none)/g)) { const p = num(x[1]); out.push(p.reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), [])); }
  for (const x of m.svg.matchAll(/<path d="([^"]+)"[^>]*fill="(?!none)/g)) for (const run of x[1].split(/(?=M)/)) { if (/[ACQ]/.test(run)) continue; const p = num(run); if (p.length >= 6) out.push(p.reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), [])); }
  for (const x of m.svg.matchAll(/<ellipse cx="([^"]+)" cy="([^"]+)" rx="([^"]+)" ry="([^"]+)"/g)) { const [cx, cy, rx, ry] = x.slice(1, 5).map(Number); out.push(Array.from({ length: 24 }, (_, i) => [cx + rx * Math.cos(i * Math.PI / 12), cy + ry * Math.sin(i * Math.PI / 12)])); }
  return (m._fp = out);
}
const boxCorners = b => [0, 1].flatMap(i => [0, 1].flatMap(j => [0, 1].map(k => [b[i * 3], b[1 + j * 3], b[2 + k * 3]])));
function hull(P) { // convex hull, monotone chain
  P = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = []; for (const p of P) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of P.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// A theme from a site's own colours: bg, ink (its text colour) and accent (its brand colour). Faces stay a step off bg.
export function themeFrom({ bg, ink, accent, stroke }) {
  const hex = c => { c = c.replace('#', ''); if (c.length === 3) c = [...c].map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
  const mix = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
  const rgba = (c, a) => `rgba(${hex(c).join(',')},${a})`, [r, g, b] = hex(bg), dark = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.45;
  return { bg, stroke: stroke ?? (dark ? rgba(ink, 0.62) : ink), width: 1,
    top: dark ? mix(bg, '#ffffff', 0.012) : mix(bg, '#ffffff', 0.6), left: dark ? mix(bg, '#ffffff', 0.03) : mix(bg, ink, 0.025), right: dark ? mix(bg, '#000000', 0.18) : mix(bg, ink, 0.06),
    faint: rgba(ink, dark ? 0.1 : 0.12), detail: rgba(ink, dark ? 0.3 : 0.4), text: rgba(ink, dark ? 0.6 : 0.65),
    accent, accentLeft: mix(accent, '#000000', 0.12), accentRight: mix(accent, '#000000', 0.25) };
}

// Estimated box a label covers: 4 world points (or screen points for flat text). Mono ≈ 0.6em per glyph, sans ≈ 0.56em.
function textBox(t) {
  const n = [...t.str].length, len = n * (t.sans ? 0.56 : 0.6) * t.size + Math.max(0, n - 1) * t.sp, asc = 0.72 * t.size, des = 0.2 * t.size;
  const a0 = t.anchor === 'middle' ? -len / 2 : t.anchor === 'end' ? -len : 0, C4 = [[a0, -asc], [a0 + len, -asc], [a0 + len, des], [a0, des]];
  if (t.flat) return C4.map(([a, b]) => [t.flat[0] + a, t.flat[1] + b]);
  return C4.map(([a, b]) => add(add(t.o, mul(t.r, a)), mul(t.d, b)));
}

// 2D outlines for extrude(). All return [[x,y],...] on the ground plane.
export const shapes = {
  rect: (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]],
  roundedRect(x, y, w, d, r, seg = 6) {
    r = Math.min(r, w / 2, d / 2); const out = [], cs = [[x + w - r, y + r, -90], [x + w - r, y + d - r, 0], [x + r, y + d - r, 90], [x + r, y + r, 180]];
    for (const [cx, cy, a0] of cs) for (let i = 0; i <= seg; i++) { const a = (a0 + 90 * i / seg) * Math.PI / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return out;
  },
  circle: (cx, cy, r, n = 48) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(2 * Math.PI * i / n), cy + r * Math.sin(2 * Math.PI * i / n)]),
  polygon: (cx, cy, r, n, rot = 0) => Array.from({ length: n }, (_, i) => { const a = rot + 2 * Math.PI * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }),
  star(cx, cy, R, r = R * 0.45, n = 5, rot = -Math.PI / 2) { return Array.from({ length: 2 * n }, (_, i) => { const a = rot + Math.PI * i / n, k = i % 2 ? r : R; return [cx + k * Math.cos(a), cy + k * Math.sin(a)]; }); },
  // ring segment from angle a0 to a1 (degrees), radii rIn..rOut — a "C", an arc band, a gauge
  arcBand(cx, cy, rIn, rOut, a0, a1, n = 40) {
    const pt = (r, a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)], out = [];
    for (let i = 0; i <= n; i++) out.push(pt(rOut, a0 + (a1 - a0) * i / n));
    for (let i = n; i >= 0; i--) out.push(pt(rIn, a0 + (a1 - a0) * i / n));
    return out;
  },
  plus: (cx, cy, arm, t) => [[cx - t, cy - arm], [cx + t, cy - arm], [cx + t, cy - t], [cx + arm, cy - t], [cx + arm, cy + t], [cx + t, cy + t], [cx + t, cy + arm], [cx - t, cy + arm], [cx - t, cy + t], [cx - arm, cy + t], [cx - arm, cy - t], [cx - t, cy - t]],
};

// A is fully on the far side of B along some axis (the viewer sits toward +x, +y, +z).
const behind = (A, B, e = 1e-6) => A[3] <= B[0] + e || A[4] <= B[1] + e || A[5] <= B[2] + e;
// Back-to-front order: real occlusion between bounded items, depth for the rest, insertion order to break ties.
function order(items) {
  const n = items.length, after = items.map(() => []), indeg = new Array(n).fill(0);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const A = items[i], B = items[j]; let first = null;
    if (A.b && B.b) {
      const ab = behind(A.b, B.b), ba = behind(B.b, A.b);
      if (ab && ba) { // separated on two axes in opposite senses: no view ray meets both, so they never overlap and need no
        // order, except to settle shared edges where they really meet. Resting on each other (zero gap in z, footprints
        // overlap): lower first (floor under blocks; marks on a top face keep insertion order). Marks overlapping on one
        // shared side plane: insertion order. Anything else: no edge, since needless edges are what create cycles.
        const P = A.b, Q = B.b, e = 1e-6, ov = m => P[m] < Q[m + 3] + e && Q[m] < P[m + 3] + e;
        const pl = k => Math.abs(P[k] - P[k + 3]) < e && Math.abs(Q[k] - Q[k + 3]) < e && Math.abs(P[k] - Q[k]) < e;
        const rest = ov(0) && ov(1);
        first = rest && Math.abs(P[5] - Q[2]) < e ? i : rest && Math.abs(Q[5] - P[2]) < e ? j : [0, 1].some(k => pl(k) && ov(1 - k) && ov(2)) ? i : null;
      } else first = ab ? i : ba ? j : null; // neither: no screen overlap in practice, leave unordered
      if (first === null) continue;
    } else first = A.depth < B.depth ? i : B.depth < A.depth ? j : i;
    const second = first === i ? j : i; after[first].push(second); indeg[second]++;
  }
  const done = new Array(n).fill(false), out = [];
  const better = (k, p) => p < 0 || items[k].depth < items[p].depth || (items[k].depth === items[p].depth && items[k].i < items[p].i);
  for (let c = 0; c < n; c++) {
    let pick = -1;
    for (let k = 0; k < n; k++) if (!done[k] && indeg[k] === 0 && better(k, pick)) pick = k;
    if (pick < 0) { // cycle: fall back to depth, and say so, because shapes may now hide what sits on them
      if (!order.warned) { order.warned = true; console.warn('iso.js: occlusion cycle, some shapes may draw out of order; split overlapping shapes or pass o.depth'); }
      for (let k = 0; k < n; k++) if (!done[k] && better(k, pick)) pick = k;
    }
    done[pick] = true; out.push(items[pick]); for (const m of after[pick]) indeg[m]--;
  }
  return out;
}

export class Scene {
  constructor(theme = 'hairline', overrides = {}) {
    this.t = { ...(typeof theme === 'string' ? THEMES[theme] : theme), ...overrides };
    this.items = []; this.defs = []; this.bb = [Infinity, Infinity, -Infinity, -Infinity]; this._g = null; this._n = 0;
    this.texts = []; this.faces = []; // kept for audit(): every label's world placement and every flat face it may sit on
  }

  // ---- internals ----
  _bbox(x, y) { const b = this.bb; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  P(p) { const q = project(p); this._bbox(q[0], q[1]); return q; }
  _pts(list) { return list.map(p => this.P(p).map(r2).join(',')).join(' '); }
  _id(k) { return `${k}${++this._n}`; }
  // b = world bounds [x0,y0,z0,x1,y1,z1]; items with bounds are ordered by real occlusion, others (or an explicit o.depth) by depth.
  _push(svg, depth, b) { (this._g || this.items).push({ svg, depth, b, i: this._n++ }); return this; }
  _b(pts) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), zs = pts.map(p => p[2] || 0);
    return [Math.min(...xs), Math.min(...ys), Math.min(...zs), Math.max(...xs), Math.max(...ys), Math.max(...zs)]; }
  _line(o) {
    return { stroke: o.stroke ?? (o.accent ? this.t.accent : o.faint ? this.t.faint : this.t.stroke),
      'stroke-width': o.width ?? this.t.width, 'stroke-dasharray': o.dash === true ? '3 3' : o.dash,
      'stroke-linejoin': 'round', 'stroke-linecap': 'round', fill: 'none', opacity: o.opacity, class: o.class };
  }
  _face(origin, e1, e2, fill, o) { // one flat quad + its optional detail
    const pts = [origin, add(origin, e1), add(add(origin, e1), e2), add(origin, e2)];
    let s = `<polygon points="${this._pts(pts)}" ${at({ fill, stroke: o.stroke ?? this.t.stroke, 'stroke-width': o.width ?? this.t.width, 'stroke-opacity': o.ghost != null ? 1 - o.ghost : undefined, 'stroke-linejoin': 'round' })}/>`;
    return s;
  }
  _faceDetail(name, f, o) {
    let s = '';
    const h = o.hatch && (o.hatch.face || 'top') === name ? o.hatch : null;
    if (h) { // lines on the face, parallel to one of its edges
      const step = h.step ?? 6, along = h.along ?? 1, [a, b] = along === 1 ? [f.e1, f.e2] : [f.e2, f.e1];
      const len = Math.hypot(...b), n = Math.floor(len / step), col = h.stroke ?? this.t.detail;
      for (let i = 1; i < n; i++) {
        const p0 = add(f.o, mul(b, i / n)), p1 = add(p0, a);
        const [x0, y0] = this.P(p0), [x1, y1] = this.P(p1);
        s += `<line x1="${r2(x0)}" y1="${r2(y0)}" x2="${r2(x1)}" y2="${r2(y1)}" stroke="${col}" stroke-width="${h.width ?? 0.75}"/>`;
      }
    }
    const d = o.dots && (o.dots.face || 'top') === name ? o.dots : null;
    if (d) { // dot matrix, e.g. speaker grilles, LED panels, chip pads
      const step = d.step ?? 6, inset = d.inset ?? step, L1 = Math.hypot(...f.e1), L2 = Math.hypot(...f.e2);
      const u1 = mul(f.e1, 1 / L1), u2 = mul(f.e2, 1 / L2), col = typeof d.fill === 'string' ? d.fill : this.t.detail;
      for (let a = inset; a <= L1 - inset + 0.01; a += step)
        for (let b = inset; b <= L2 - inset + 0.01; b += step) {
          if (d.pattern && !d.pattern(a, b)) continue;
          const [x, y] = this.P(add(add(f.o, mul(u1, a)), mul(u2, b)));
          s += dot(x, y, typeof d.r === 'function' ? d.r(a, b) : d.r ?? 0.9, typeof d.fill === 'function' ? d.fill(a, b) : col, d.shape);
        }
    }
    for (const L of (o.labels || []).filter(l => (l.face || 'top') === name)) s += this._faceText(L, f);
    return s;
  }
  _faceText(L, f) { // text lying on a box face; at = [u, v] in world units from the face origin
    const [u, v] = L.at || [6, 10];
    let right = f.e1, down = f.e2, origin = add(add(f.o, mul(f.e1, u / Math.hypot(...f.e1))), mul(f.e2, v / Math.hypot(...f.e2)));
    if (f.name === 'left') down = mul(f.e2, -1), origin = add(add(f.o, mul(f.e1, u / Math.hypot(...f.e1))), add(f.e2, mul(f.e2, -v / Math.hypot(...f.e2))));
    if (f.name === 'right') { right = mul(f.e1, -1); down = mul(f.e2, -1); origin = add(add(f.o, add(f.e1, mul(f.e1, -u / Math.hypot(...f.e1)))), add(f.e2, mul(f.e2, -v / Math.hypot(...f.e2)))); }
    return this._text(L.text, origin, right, down, L);
  }
  _text(str, origin, right, down, o = {}) {
    const ru = mul(right, 1 / Math.hypot(...right)), du = mul(down, 1 / Math.hypot(...down));
    this.texts.push({ str: String(str), o: origin, r: ru, d: du, size: o.size ?? 7, sp: o.spacing ?? 0.6, sans: !!o.font && o.font !== 'mono', anchor: o.anchor });
    for (const p of textBox(this.texts[this.texts.length - 1])) this.P(p); // the whole label, not just its anchor, sets the frame
    const [a, b] = vec(ru), [c, d] = vec(du), [tx, ty] = this.P(origin);
    return `<text transform="matrix(${[a, b, c, d, tx, ty].map(r2).join(' ')})" ${at({ 'font-size': o.size ?? 7, fill: o.fill ?? (o.accent ? this.t.accent : this.t.text), 'letter-spacing': o.spacing ?? 0.6, 'text-anchor': o.anchor, 'font-weight': o.weight, opacity: o.opacity, style: o.font ? `font-family:${o.font === 'sans' ? 'Inter,ui-sans-serif,system-ui,sans-serif' : o.font}` : undefined })}>${esc(str)}</text>`;
  }

  // ---- shapes ----
  // Box at world (x,y,z), size w (along x) × d (along y) × h (up).
  // o: { accent, fill:{top,left,right}, opacity, class, depth, hatch:{face,step,along}, dots:{face,step,r,inset,pattern(a,b)}, labels:[{face,text,at:[u,v],size}] }
  box(x, y, z, w, d, h, o = {}) {
    const t = this.t, A = o.accent, F = o.fill || {};
    const faces = [
      { name: 'right', o: [x + w, y, z], e1: [0, d, 0], e2: [0, 0, h], fill: F.right ?? (A ? t.accentRight : t.right) },
      { name: 'left', o: [x, y + d, z], e1: [w, 0, 0], e2: [0, 0, h], fill: F.left ?? (A ? t.accentLeft : t.left) },
      { name: 'top', o: [x, y, z + h], e1: [w, 0, 0], e2: [0, d, 0], fill: F.top ?? (A ? t.accent : t.top) },
    ];
    let s = '';
    for (const f of faces) {
      if ((f.name !== 'top' && h <= 0)) continue;
      this._faceRec(f.o, [f.o, add(f.o, f.e1), add(add(f.o, f.e1), f.e2), add(f.o, f.e2)]);
      s += this._face(f.o, f.e1, f.e2, f.fill, o) + this._faceDetail(f.name, f, o);
    }
    // shortcut: boxes that overlap in all three axes have no correct order; split them or pass o.depth.
    return this._push(`<g ${at({ opacity: o.opacity, class: o.class })}>${s}</g>`, o.depth ?? x + w / 2 + y + d / 2 + z + h / 2, o.depth == null ? [x, y, z, x + w, y + d, z + h] : undefined);
  }

  // A stack of plates (layers, servers, cards). o.gap = space between plates; o.fade = 0..1 fades the lower plates.
  stack(x, y, z, w, d, count, h = 4, o = {}) {
    const gap = o.gap ?? 2;
    for (let i = 0; i < count; i++) {
      const op = o.fade ? 1 - o.fade * (count - 1 - i) / Math.max(1, count - 1) : o.opacity;
      const per = typeof o.each === 'function' ? o.each(i) || {} : {};
      this.box(x, y, z + i * (h + gap), w, d, h, { ...o, opacity: op, ...per });
    }
    return this;
  }

  // Upright cylinder centred at (cx,cy), base at z. o: { accent, fill:{top,side}, rings:n, dots:{step,r}, opacity, class }
  cylinder(cx, cy, z, r, h, o = {}) {
    const t = this.t, rx = r * ELL_RX, ry = r * ELL_RY, [bx, by] = this.P([cx, cy, z]), [tx, ty] = this.P([cx, cy, z + h]);
    this._bbox(bx - rx, by + ry); this._bbox(tx + rx, ty - ry);
    const st = at({ stroke: o.stroke ?? t.stroke, 'stroke-width': o.width ?? t.width, 'stroke-linejoin': 'round' });
    const side = o.fill?.side ?? (o.accent ? t.accentRight : t.right), top = o.fill?.top ?? (o.accent ? t.accent : t.top);
    let s = `<path d="M${r2(bx - rx)},${r2(by)} A${r2(rx)},${r2(ry)} 0 0 0 ${r2(bx + rx)},${r2(by)} L${r2(tx + rx)},${r2(ty)} L${r2(tx - rx)},${r2(ty)} Z" fill="${side}" ${st}/>`;
    for (let i = 1; i < (o.rings || 0) + 1; i++) { const yy = by - (by - ty) * i / ((o.rings || 0) + 1); s += `<path d="M${r2(bx - rx)},${r2(yy)} A${r2(rx)},${r2(ry)} 0 0 0 ${r2(bx + rx)},${r2(yy)}" fill="none" ${st}/>`; }
    s += `<ellipse cx="${r2(tx)}" cy="${r2(ty)}" rx="${r2(rx)}" ry="${r2(ry)}" fill="${top}" ${st}/>`;
    this._faceRec([cx, cy, z + h], shapes.circle(cx, cy, r, 32).map(([a, b]) => [a, b, z + h]));
    if (o.dots) { const step = o.dots.step ?? 5, lim = r - (o.dots.inset ?? step);
      for (let a = -lim; a <= lim; a += step) for (let b = -lim; b <= lim; b += step) if (a * a + b * b <= lim * lim) {
        const [x, y] = project([cx + a, cy + b, z + h]); s += `<circle cx="${r2(x)}" cy="${r2(y)}" r="${o.dots.r ?? 0.8}" fill="${o.dots.fill ?? t.detail}"/>`; } }
    this._push(`<g ${at({ opacity: o.opacity, class: o.class })}>${s}</g>`, o.depth ?? cx + cy + z + h / 2, o.depth == null ? [cx - r, cy - r, z, cx + r, cy + r, z + h] : undefined);
    (this._g || this.items).at(-1).polys = [hull(shapes.circle(cx, cy, r, 24).flatMap(([a, b]) => [project([a, b, z]), project([a, b, z + h])]))];
    return this;
  }

  // Prism from any 2D outline: stars, plus signs, C-shapes, rounded slabs, logos, letters, rings (o.holes).
  // o.axis 'z' (default): poly is [[x,y],...] lying on the ground at height `base`, extruded up by h.
  // o.axis 'y': poly is [[x,z],...] standing upright, extruded from y=base toward the viewer (+y) by h — coins, signs, standing letters.
  // o.axis 'x': poly is [[y,z],...] standing upright, extruded from x=base toward +x by h.
  // o: { accent, fill:{top,left,right}, smooth (true or a corner angle in degrees below which seams are hidden), holes:[poly],
  //      dots:{step,r,inset,fill} on the front cap, ghost (0..1 fades lines, faces stay opaque), opacity, class, depth }
  extrude(poly, base, h, o = {}) {
    const t = this.t, A = o.accent, F = o.fill || {}, axis = o.axis || 'z';
    const C3 = { top: F.top ?? (A ? t.accent : t.top), left: F.left ?? (A ? t.accentLeft : t.left), right: F.right ?? (A ? t.accentRight : t.right) };
    const map = axis === 'z' ? (u, v, w) => [u, v, base + w] : axis === 'y' ? (u, v, w) => [u, base + w, v] : (u, v, w) => [base + w, u, v];
    const n3 = axis === 'z' ? (a, b) => [a, b, 0] : axis === 'y' ? (a, b) => [a, 0, b] : (a, b) => [0, a, b];
    const capColor = axis === 'z' ? C3.top : axis === 'y' ? C3.left : C3.right;
    const shade = ([x, y, z]) => (z >= Math.max(x, y) ? C3.top : x >= y ? C3.right : C3.left);
    const smoothDeg = o.smooth === true ? 35 : o.smooth || 0, so = o.ghost != null ? 1 - o.ghost : undefined;
    const lineAt = at({ stroke: o.stroke ?? t.stroke, 'stroke-width': o.width ?? t.width, 'stroke-opacity': so, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
    const Q = v => this.P(v).map(r2).join(',');
    const walls = (p, outer) => { // outer loops show walls facing the viewer; holes show their far walls through the opening
      const ccw = area(p) > 0, n = p.length, out = [];
      const N = p.map((a, i) => { const b = p[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        const s = (ccw ? 1 : -1) * (outer ? 1 : -1); return [s * dy / L, -s * dx / L]; });
      const vis = N.map(([a, b]) => { const v = n3(a, b); return v[0] + v[1] + v[2] > 1e-9; });
      const turn = i => { const a = N[(i - 1 + n) % n], b = N[i]; return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) * 180 / Math.PI; };
      const vert = k => turn(k) > smoothDeg || vis[(k - 1 + n) % n] !== vis[k];
      for (let i = 0; i < n; i++) {
        if (!vis[i]) continue;
        const j = (i + 1) % n, a = p[i], b = p[j], c = [map(a[0], a[1], 0), map(b[0], b[1], 0), map(b[0], b[1], h), map(a[0], a[1], h)];
        const fill = shade(n3(...N[i])); this._faceRec(c[0], c);
        let e = `M${Q(c[0])} L${Q(c[1])}`;
        if (vert(i)) e += ` M${Q(c[0])} L${Q(c[3])}`;
        if (vert(j)) e += ` M${Q(c[1])} L${Q(c[2])}`;
        out.push({ d: c.reduce((s, v) => s + sum(v), 0) / 4, s: `<polygon points="${c.map(Q).join(' ')}" fill="${fill}" stroke="${fill}" stroke-width="0.6" stroke-linejoin="round"/><path d="${e}" ${lineAt}/>` });
      }
      return out;
    };
    const holes = o.holes || [];
    const all = [...holes.flatMap(hp => walls(hp, false)).sort((a, b) => a.d - b.d), ...walls(poly, true).sort((a, b) => a.d - b.d)];
    const loop = p => 'M' + p.map(([u, v]) => Q(map(u, v, h))).join(' L') + ' Z';
    let s = all.map(w => w.s).join('') + `<path d="${loop(poly)} ${holes.map(loop).join(' ')}" fill="${capColor}" fill-rule="evenodd" ${lineAt.replace('fill="none" ', '')}/>`;
    if (o.dots) { // dot matrix on the front cap, inside the outline and outside holes
      const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
      const us = poly.map(p => p[0]), vs = poly.map(p => p[1]), st = o.dots.step ?? 6, ins = o.dots.inset ?? st;
      for (let u = Math.min(...us) + ins; u <= Math.max(...us) - ins + 0.01; u += st) for (let v = Math.min(...vs) + ins; v <= Math.max(...vs) - ins + 0.01; v += st)
        if (inside(u, v, poly) && !holes.some(hp => inside(u, v, hp))) { const [px, py] = this.P(map(u, v, h)), D = o.dots; s += dot(px, py, typeof D.r === 'function' ? D.r(u, v) : D.r ?? 0.9, typeof D.fill === 'function' ? D.fill(u, v) : D.fill ?? t.detail, D.shape); }
    }
    this._faceRec(map(0, 0, h), poly.map(([u, v]) => map(u, v, h))); // the front cap, so labels on it can be audited
    const b = this._b(poly.flatMap(([u, v]) => [map(u, v, 0), map(u, v, h)]));
    return this._push(`<g ${at({ opacity: o.opacity, class: o.class })}>${s}</g>`, o.depth ?? (b[0] + b[3] + b[1] + b[4] + b[2] + b[5]) / 2, o.depth == null ? b : undefined);
  }

  // Box with rounded vertical corners (radius r): the soft "device" cube from hardware/security cards.
  roundedBox(x, y, z, w, d, h, r = 6, o = {}) { return this.extrude(shapes.roundedRect(x, y, w, d, r), z, h, { smooth: true, ...o }); }

  // Hemisphere (o.full: whole sphere) centred at (cx,cy) on height z. o: { meridians:12, parallels:4, grid stroke via o.detail, accent, fill, ghost }
  dome(cx, cy, z, r, o = {}) {
    const t = this.t, R = r * ELL_RX, ry = r * ELL_RY, [px, py] = this.P([cx, cy, z]), full = !!o.full;
    this._bbox(px - R, py - R); this._bbox(px + R, py + (full ? R : ry));
    const fill = o.fill ?? (o.accent ? t.accent : t.top), so = o.ghost != null ? 1 - o.ghost : undefined;
    const st = at({ stroke: o.stroke ?? t.stroke, 'stroke-width': o.width ?? t.width, 'stroke-opacity': so });
    const outline = full ? `M${r2(px - R)},${r2(py)} A${r2(R)},${r2(R)} 0 1 1 ${r2(px + R)},${r2(py)} A${r2(R)},${r2(R)} 0 1 1 ${r2(px - R)},${r2(py)} Z`
      : `M${r2(px - R)},${r2(py)} A${r2(R)},${r2(R)} 0 0 1 ${r2(px + R)},${r2(py)} A${r2(R)},${r2(ry)} 0 0 1 ${r2(px - R)},${r2(py)} Z`;
    let s = `<path d="${outline}" fill="${fill}" ${st}/>`;
    const v = 1 / Math.sqrt(3), seg = (pts) => { // visible runs only
      let d = '', pen = false;
      for (const [nx, ny, nz] of pts) { const vis = (nx + ny + nz) * v > -1e-6; if (!vis) { pen = false; continue; }
        const [x, y] = project([cx + r * nx, cy + r * ny, z + r * nz]); d += `${pen ? 'L' : 'M'}${r2(x)},${r2(y)} `; pen = true; }
      return d ? `<path d="${d}" fill="none" stroke="${o.detail ?? t.detail}" stroke-width="${o.gridWidth ?? 0.75}"${so != null ? ` stroke-opacity="${so}"` : ''}/>` : '';
    };
    const lo = full ? -Math.PI / 2 : 0, M = o.meridians ?? 12, Pn = o.parallels ?? 4, K = 48;
    for (let k = 0; k < M; k++) { const f = k / M * 2 * Math.PI; s += seg(Array.from({ length: K + 1 }, (_, i) => { const e = lo + (Math.PI / 2 - lo) * i / K; return [Math.cos(e) * Math.cos(f), Math.cos(e) * Math.sin(f), Math.sin(e)]; })); }
    for (let k = full ? -Pn + 1 : 1; k < Pn; k++) { const e = k / Pn * Math.PI / 2; s += seg(Array.from({ length: 97 }, (_, i) => { const f = i / 96 * 2 * Math.PI; return [Math.cos(e) * Math.cos(f), Math.cos(e) * Math.sin(f), Math.sin(e)]; })); }
    const sil = Array.from({ length: 32 }, (_, i) => [px + R * Math.cos(i * Math.PI / 16), py + (full || i >= 16 ? R : ry) * Math.sin(i * Math.PI / 16)]);
    this._push(`<g ${at({ opacity: o.opacity, class: o.class })}>${s}</g>`, o.depth ?? cx + cy + z + r / 2, o.depth == null ? [cx - r, cy - r, full ? z - r : z, cx + r, cy + r, z + r] : undefined);
    (this._g || this.items).at(-1).polys = [sil];
    return this;
  }

  // Flat polygon on the plane z (e.g. a platform outline, a selection rhombus). pts = [[x,y],...]
  plane(pts, z = 0, o = {}) {
    const s = `<polygon points="${this._pts(pts.map(([x, y]) => [x, y, z]))}" ${at({ ...this._line(o), fill: o.fill ?? 'none' })}/>`;
    return this._push(s, o.depth ?? -1e6 + z);
  }

  // ---- lines & annotation ----
  // o: { accent, faint, dash (true or "2 4"), width, opacity, fade:'start'|'end'|'both', depth }
  line(a, b, o = {}) { return this.path([a, b], o); }
  path(points, o = {}) {
    const L = this._line(o), q = points.map(p => this.P(p));
    if (o.fade) L.stroke = this._fadeGrad(q[0], q[q.length - 1], L.stroke, o.fade);
    const d = 'M' + q.map(p => p.map(r2).join(',')).join(' L') + (o.close || o.fill ? ' Z' : '');
    if (o.fill) L.fill = o.fill;
    this._push(`<path d="${d}" ${at(L)}/>`, o.depth ?? Math.max(...points.map(sum)) + 0.01, o.depth == null ? this._b(points) : undefined);
    if (!o.faint && !o.fill) (this._g || this.items).at(-1).segs = q; // audit(): a visible line must not run through a label
    return this;
  }
  // Curved connector that rises by `lift` world units between a and b (data flow, links between layers).
  curve(a, b, o = {}) {
    const lift = o.lift ?? 40, L = this._line(o);
    const [p0, p1, p2, p3] = [a, add(a, [0, 0, lift]), add(b, [0, 0, lift]), b].map(p => this.P(p));
    if (o.fade) L.stroke = this._fadeGrad(p0, p3, L.stroke, o.fade);
    return this._push(`<path d="M${p0.map(r2)} C${p1.map(r2)} ${p2.map(r2)} ${p3.map(r2)}" ${at(L)}/>`, o.depth ?? Math.max(sum(a), sum(b)) + 0.01, o.depth == null ? this._b([a, b]) : undefined);
  }
  // Dashed vertical from p down to z0: ties floating layers to what is under them.
  drop(p, z0 = 0, o = {}) { return this.line(p, [p[0], p[1], z0], { dash: '2 3', faint: !o.accent, ...o }); }
  // Small square handle or dot on a vertex (the "selection handle" detail).
  node(p, o = {}) {
    const [x, y] = this.P(p), s = o.size ?? 3, fill = o.fill ?? (o.accent ? this.t.accent : this.t.stroke);
    const el = o.shape === 'dot' ? `<circle cx="${r2(x)}" cy="${r2(y)}" r="${s / 2}" fill="${fill}"/>`
      : o.shape === 'ring' ? `<circle cx="${r2(x)}" cy="${r2(y)}" r="${s / 2}" fill="${this.t.bg}" stroke="${fill}" stroke-width="${this.t.width}"/>`
      : `<rect x="${r2(x - s / 2)}" y="${r2(y - s / 2)}" width="${s}" height="${s}" fill="${fill}"/>`;
    return this._push(el, o.depth ?? sum(p) + 0.02, o.depth == null ? this._b([p]) : undefined);
  }
  // Text: plane 'top' | 'top-y' | 'left' | 'right' lies on that iso plane; 'screen' is flat. Keep labels tiny.
  label(str, p, o = {}) {
    const planes = { top: [[1, 0, 0], [0, 1, 0]], 'top-y': [[0, -1, 0], [1, 0, 0]], left: [[1, 0, 0], [0, 0, -1]], right: [[0, -1, 0], [0, 0, -1]] };
    if (o.plane === 'screen') {
      const [x, y] = this.P(p);
      this.texts.push({ str: String(str), flat: [x, y], size: o.size ?? 7, sp: o.spacing ?? 0.6, anchor: o.anchor });
      return this._push(`<text x="${r2(x)}" y="${r2(y)}" ${at({ 'font-size': o.size ?? 7, fill: o.fill ?? this.t.text, 'letter-spacing': o.spacing ?? 0.6, 'text-anchor': o.anchor })}>${esc(str)}</text>`, o.depth ?? sum(p) + 0.03, o.depth == null ? this._b([p]) : undefined);
    }
    const [r, d] = planes[o.plane || 'top'];
    return this._push(this._text(str, p, r, d, o), o.depth ?? sum(p) + 0.03, o.depth == null ? this._b([p]) : undefined);
  }

  // Iso ground grid (x and y lines) that fades out toward its edges.
  grid(x0, y0, z, w, d, step = 20, o = {}) {
    const keep = o.crop === false ? [...this.bb] : null;
    const col = o.stroke ?? this.t.faint, sw = o.width ?? 0.75; let s = '';
    for (let x = x0; x <= x0 + w + 0.01; x += step) { const [a, b] = this.P([x, y0, z]), [c, e] = this.P([x, y0 + d, z]); s += `<line x1="${r2(a)}" y1="${r2(b)}" x2="${r2(c)}" y2="${r2(e)}"/>`; }
    for (let y = y0; y <= y0 + d + 0.01; y += step) { const [a, b] = this.P([x0, y, z]), [c, e] = this.P([x0 + w, y, z]); s += `<line x1="${r2(a)}" y1="${r2(b)}" x2="${r2(c)}" y2="${r2(e)}"/>`; }
    if (keep) this.bb = keep;
    const mask = o.fade === false ? '' : ` mask="url(#${this._radialMask()})"`;
    return this._push(`<g stroke="${col}" stroke-width="${sw}"${mask}>${s}</g>`, o.depth ?? -1e7 + z);
  }

  // Group everything added inside fn under one <g class> — for hover/animation targets. Sorted as one unit.
  group(cls, fn, o = {}) {
    const outer = this._g, mine = []; this._g = mine; fn(this); this._g = outer;
    const sorted = order(mine);
    const depth = o.depth ?? (mine.length ? mine.reduce((s, m) => s + (Number.isFinite(m.depth) ? m.depth : 0), 0) / mine.length : 0);
    const mk = o.fade ? ` mask="url(#${this._linearMask(o.fade)})"` : '';
    this._push(`<g${mk} ${at({ class: cls, opacity: o.opacity, style: o.style })}>${sorted.map(m => m.svg).join('')}</g>`, depth,
      o.depth == null && mine.length && mine.every(m => m.b) ? mine.reduce((u, m) => [0, 1, 2].map(k => Math.min(u[k], m.b[k])).concat([3, 4, 5].map(k => Math.max(u[k], m.b[k]))), mine[0].b) : undefined);
    (this._g || this.items).at(-1).polys = mine.flatMap(m => m.polys || []);
    return this;
  }

  _fadeGrad([x1, y1], [x2, y2], color, mode) {
    const id = this._id('fd'), on = 1, off = 0;
    const stops = mode === 'start' ? [[0, off], [0.6, on]] : mode === 'end' ? [[0.4, on], [1, off]] : [[0, off], [0.3, on], [0.7, on], [1, off]];
    this.defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(x2)}" y2="${r2(y2)}">${stops.map(([k, a]) => `<stop offset="${k}" stop-color="${color}" stop-opacity="${a}"/>`).join('')}</linearGradient>`);
    return `url(#${id})`;
  }
  _linearMask(dir) { // 'down': opaque at top, gone at bottom (a reflection under an object); 'up' the reverse
    const id = this._id('lm'), [a, b] = dir === 'up' ? ['#000', '#fff'] : ['#fff', '#000'];
    this.defs.push(`<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><mask id="${id}" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#${id}g)"/></mask>`);
    return id;
  }
  _radialMask() {
    if (this._rm) return this._rm;
    const id = this._rm = this._id('rm');
    this.defs.push(`<radialGradient id="${id}g"><stop offset="0.35" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="${id}" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#${id}g)"/></mask>`);
    return id;
  }

  // A flat face (all points share one world coordinate k), stored in the two other coordinates for audit().
  _faceRec(p0, pts) { const k = [0, 1, 2].find(k => pts.every(p => Math.abs((p[k] || 0) - (p0[k] || 0)) < 1e-6)); if (k == null) return;
    this.faces.push({ k, c: p0[k] || 0, poly: pts.map(p => uv(p, k)) }); }

  // Bent sheet with thickness o.t (default 2): a curl, fold, wave or ramp. profile = open polyline; o.axis as in extrude
  // ('x': [y,z], 'y': [x,z], 'z': [x,y]), extruded by width. Thickness goes to the right of the walking direction (o.flip for
  // the other side). Curved stretches get ruling lines at every vertex (they shade the bend); o.rules:false hides them.
  sheet(profile, base, width, o = {}) {
    const t = o.t ?? 2, n = profile.length, sgn = o.flip ? -1 : 1;
    const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [sgn * dy / L, -sgn * dx / L]; };
    const off = profile.map((p, i) => { // mitred offset so sharp folds keep their thickness
      const n1 = nrm(profile[Math.max(0, i - 1)], profile[Math.max(1, i)]), n2 = nrm(profile[Math.min(n - 2, i)], profile[Math.min(n - 1, i + 1)]);
      const m = [n1[0] + n2[0], n1[1] + n2[1]], L = Math.hypot(...m) || 1, k = t / Math.max(0.25, (m[0] * n1[0] + m[1] * n1[1]) / L);
      return [p[0] + m[0] / L * k, p[1] + m[1] / L * k]; });
    return this.extrude([...profile, ...off.reverse()], base, width, { ...o, smooth: o.rules === false ? 35 : 0.5 });
  }

  // Problems a person would see: text not on an iso plane, text too small, text running off the face it sits on, labels
  // overlapping. toSVG() prints these; check.mjs fails on them.
  audit() {
    const out = [], q = s => `"${s.length > 24 ? s.slice(0, 23) + '·' : s}"`;
    const T = this.texts.map(t => {
      if (t.flat) return { ...t, quad: textBox(t) };
      const W = textBox(t);
      const k = [0, 1, 2].find(k => Math.abs(t.r[k]) < 1e-6 && Math.abs(t.d[k]) < 1e-6);
      return { ...t, W, k, quad: W.map(project) };
    });
    for (const t of T) {
      if (t.flat) out.push(`${q(t.str)} is flat screen text, not set on an iso plane`);
      if (t.size < 5.5) out.push(`${q(t.str)} is ${t.size}px: too small to read on a card`);
      if (t.flat || t.k == null) continue;
      const on = this.faces.filter(f => f.k === t.k && Math.abs(f.c - (t.o[t.k] || 0)) < 0.6 && inPoly(uv(t.o, t.k), f.poly, 0.6));
      if (on.length && !on.some(f => t.W.every(p => inPoly(uv(p, t.k), f.poly, 0.8)))) out.push(`${q(t.str)} runs off the face it sits on`);
    }
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++)
      if (polysOverlap(T[i].quad, T[j].quad)) out.push(`${q(T[i].str)} overlaps ${q(T[j].str)}`);
    // Text vs the final draw order. The nth label with a text belongs to the nth item (insertion order) that paints it.
    const drawn = order(this.items), owners = {}, seen = {};
    for (const m of this.items) for (const s of m.svg.match(/>[^<>]*<\/text>/g) || []) (owners[s] ||= []).push(m);
    const covered = (p, from, to) => drawn.slice(from + 1, to).some(m => footprint(m).some(P => inPoly(p, P)));
    for (const t of T) {
      const key = `>${esc(t.str)}</text>`, k = seen[key] = (seen[key] ?? -1) + 1;
      const at = drawn.indexOf((owners[key] || [])[k]);
      if (at < 0) continue;
      // partly hidden: a filled shape drawn after the label covers a probe along the middle of the text line
      const [a, b, c, d] = t.quad, mid = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], end = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
      const probes = [0.04, 0.2, 0.36, 0.5, 0.64, 0.8, 0.96].map(k => [mid[0] + (end[0] - mid[0]) * k, mid[1] + (end[1] - mid[1]) * k]);
      const over = drawn.slice(at + 1).find(m => footprint(m).some(P => probes.some(p => inPoly(p, P))));
      if (over) out.push(`${q(t.str)} is partly hidden: a shape is drawn over it (the one at world [${over.b ? over.b.slice(0, 3).map(r2) : '?'}])`);
      // struck through: a solid line crosses the glyph core (quad shrunk 20%) where it can be seen, i.e. it is drawn after
      // the label, or no filled shape drawn between the two (or the label's own item: faces paint before labels) covers that spot
      const cx = (a[0] + b[0] + c[0] + d[0]) / 4, cy = (a[1] + b[1] + c[1] + d[1]) / 4, core = t.quad.map(([x, y]) => [cx + (x - cx) * 0.8, cy + (y - cy) * 0.8]);
      const hit = drawn.some((m, li) => m.segs && m.segs.some((p, i) => i && Array.from({ length: 25 }, (_, j) => [m.segs[i - 1][0] + (p[0] - m.segs[i - 1][0]) * j / 24, m.segs[i - 1][1] + (p[1] - m.segs[i - 1][1]) * j / 24])
        .some(s => inPoly(s, core) && (li > at || !covered(s, li, at + 1)))));
      if (hit) out.push(`${q(t.str)} has a line running through it`);
    }
    return out;
  }

  // Finish. o: { pad, width (output px; height follows), background: true|false, css (extra <style>), title }
  toSVG(o = {}) {
    const pad = o.pad ?? 24, [x0, y0, x1, y1] = o.view ?? this.bb, vb = [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad].map(r2);
    const W = o.width ?? vb[2], H = r2(W * vb[3] / vb[2]);
    if (o.audit !== false) for (const m of this.audit()) console.warn('iso.js audit: ' + m);
    const body = order(this.items).map(m => m.svg).join('\n');
    let bg = o.background === false ? '' : `<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="${this.t.bg}"/>`;
    if (o.dotGrid) { // flat screen-space dot grid behind everything (Griffin-style backdrop)
      const g = o.dotGrid === true ? {} : o.dotGrid, st = g.step ?? 14;
      this.defs.push(`<pattern id="dg" width="${st}" height="${st}" patternUnits="userSpaceOnUse"><circle cx="${st / 2}" cy="${st / 2}" r="${g.r ?? 0.6}" fill="${g.fill ?? this.t.faint}"/></pattern>`);
      bg += `<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="url(#dg)"/>`;
    }
    const css = `text{font-family:ui-monospace,"JetBrains Mono","SF Mono",Menlo,Consolas,monospace}${o.css || ''}`;
    const inner = `<style>${css}</style><defs>${this.defs.join('')}</defs>${bg}\n${body}\n`;
    // data-iso signs the drawing: check.mjs knows untouched iso.js output is projected exactly, and spots hand edits
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${r2(W)}" height="${H}" role="img"${o.title ? ` aria-label="${esc(o.title)}"` : ''} data-iso="${isoHash(inner)}">\n${inner}</svg>`;
  }
}
