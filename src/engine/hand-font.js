// Turns the hand-drawn pen paths into a real TrueType font: script (pointed pen), brush (sign brush), blade (carved, ragged) and gothic (broad pen).
// No DOM: paths use only M, L and C, so this runs in the worker and in Node tests.
import { createFont, addGlyph, exportFont, glyphNameFor, validateFont } from 'fontsketch/core';
import { SCRIPT, BRUSH, BLADE, CAPS, COMMON } from './hand-glyphs.js';
import { GOTHIC, nibShapes } from '../../next/nib.js';

export const HAND = {
  HandScript: { pen: 'script', own: SCRIPT, caps: CAPS, scale: 4, space: 70, gap: 0, x: 100, cap: 232, slant: 0.45, lift: 1.3, wght: 300, max: 1.9, boldMax: 2.2 },
  HandBrush: { pen: 'brush', own: BRUSH, caps: CAPS, scale: 4.3, space: 52, gap: 13, x: 100, cap: 170, slant: 0.08, lift: 1, wght: 450, max: 1.35 },
  HandBlade: { pen: 'blade', own: BLADE, caps: CAPS, scale: 4.3, space: 56, gap: 13, x: 105, cap: 184, slant: 0, lift: 1.06, wght: 300, max: 1.6, boldMax: 2 },
  HandGothic: { pen: 'nib', own: GOTHIC, caps: CAPS, scale: 4.6, space: 44, gap: 8, x: 100, cap: 148, slant: 0, lift: 1, wght: 500, max: 1.3, boldMax: 1.55 },
};

function points(d) {
  const t = d.match(/[MLC]|-?\d+(\.\d+)?/g), out = [];
  let i = 0, cmd = 'M', x = 0, y = 0;
  const num = () => Number(t[i++]);
  while (i < t.length) {
    if (/[MLC]/.test(t[i])) cmd = t[i++];
    if (cmd === 'M') { x = num(); y = num(); out.push({ x, y }); cmd = 'L'; }
    else {
      const c = cmd === 'C' ? [num(), num(), num(), num(), num(), num()] : null, ex = c ? c[4] : num(), ey = c ? c[5] : num();
      const n = Math.ceil(Math.hypot(ex - x, ey - y) / (c ? 1.5 : 3)) + (c ? 12 : 1);
      for (let k = 1; k <= n; k++) {
        const s = k / n, u = 1 - s;
        out.push(c ? { x: u * u * u * x + 3 * u * u * s * c[0] + 3 * u * s * s * c[2] + s * s * s * ex, y: u * u * u * y + 3 * u * u * s * c[1] + 3 * u * s * s * c[3] + s * s * s * ey }
          : { x: x + (ex - x) * s, y: y + (ey - y) * s });
      }
      x = ex; y = ey;
    }
  }
  return out;
}
// The same path sampled at even steps along its length.
function resample(d, step) {
  const p = points(d), len = [0];
  for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y));
  const L = len[len.length - 1], n = Math.max(1, Math.ceil(L / step)), out = [];
  for (let k = 0, i = 1; k <= n; k++) {
    const at = L * k / n;
    while (i < p.length - 1 && len[i] < at) i++;
    const f = (at - len[i - 1]) / ((len[i] - len[i - 1]) || 1), a = p[i - 1], b = p[i] || a;
    out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
  }
  return out;
}

// The outline around two circles: one short, rounded piece of a stroke. All pieces turn the same way, so overlaps fill solid.
function piece(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), out = [];
  const arc = (c, from, to) => {
    const n = Math.max(1, Math.ceil((to - from) / 1.3)), s = (to - from) / n;
    for (let i = 0; i <= n; i++) {
      out.push({ x: c.x + c.r * Math.cos(from + s * i), y: c.y + c.r * Math.sin(from + s * i), on: true });
      if (i < n) out.push({ x: c.x + c.r / Math.cos(s / 2) * Math.cos(from + s * (i + 0.5)), y: c.y + c.r / Math.cos(s / 2) * Math.sin(from + s * (i + 0.5)), on: false });
    }
  };
  if (d <= Math.abs(a.r - b.r) + 0.01) { const c = a.r > b.r ? a : b; arc(c, 0, Math.PI * 2); out.pop(); }
  else { const phi = Math.atan2(dy, dx), w = Math.acos((a.r - b.r) / d); arc(b, phi - w, phi + w); arc(a, phi + w, phi - w + Math.PI * 2); }
  return out.reverse();
}
// Join samples into as few pieces as keep the bend and the thickness.
function chain(P) {
  const out = [];
  let i = 0;
  while (i < P.length - 1) {
    let j = i + 1;
    while (j + 1 < P.length) {
      const k = j + 1, ax = P[k].x - P[i].x, ay = P[k].y - P[i].y, d = Math.hypot(ax, ay);
      if (d > 26) break;
      let fits = true;
      for (let m = i + 1; m < k && fits; m++) {
        const f = (m - i) / (k - i);
        fits = Math.abs((P[m].x - P[i].x) * ay - (P[m].y - P[i].y) * ax) / (d || 1) < 0.45 && Math.abs(P[i].r + (P[k].r - P[i].r) * f - P[m].r) < 0.35;
      }
      if (!fits) break;
      j = k;
    }
    out.push(piece(P[i], P[j])); i = j;
  }
  return out;
}

// Dots, periods and the like are too short for a pen to swell, so they get a full drop of ink.
const isDot = P => Math.hypot(P[P.length - 1].x - P[0].x, P[P.length - 1].y - P[0].y) < 6 && P.length < 8;
function penScript(d, weight, { contrast = 1, tall = 1 } = {}) {
  const P = resample(d, 0.9).map(q => ({ x: q.x, y: q.y > 100 ? 100 + (q.y - 100) * tall : q.y < 0 ? q.y * tall : q.y })), n = P.length - 1;
  const raw = P.map((_, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(n, i + 2)], dy = b.y - a.y; return Math.pow(Math.max(0, -dy / (Math.hypot(b.x - a.x, dy) || 1)), 2.4); });
  return chain(P.map((q, i) => { let s = 0, k = 0; for (let j = -11; j <= 11; j++) if (raw[i + j] !== undefined) { const g = 12 - Math.abs(j); s += raw[i + j] * g; k += g; }
    return { x: q.x, y: q.y, r: (isDot(P) ? 9 : 2.5 / Math.sqrt(contrast) + s / k * 7.2 * contrast) * weight }; }));
}
function penBrush(d, weight) {
  const P = resample(d, 1.2), n = P.length - 1;
  return chain(P.map((q, i) => { const a = P[Math.max(0, i - 4)], b = P[Math.min(n, i + 4)], vy = b.y - a.y, down = Math.abs(vy / (Math.hypot(b.x - a.x, vy) || 1)), t = i / n;
    return { x: q.x, y: q.y, r: (17 + 11 * Math.pow(down, 1.5) + 5 * Math.pow(Math.abs(2 * t - 1), 6)) * weight / 2 }; }));
}
const clockwise = c => { let a = 0; for (let i = 0; i < c.length; i++) { const p = c[i], q = c[(i + 1) % c.length]; a += p.x * q.y - q.x * p.y; } return a > 0 ? c.reverse() : c; };
function penBlade(d, weight, rnd, heavy) {
  const ends = resample(d, 1), short = ends.length < 24 && Math.hypot(ends[ends.length - 1].x - ends[0].x, ends[ends.length - 1].y - ends[0].y) < 20;
  if (short) { const a = ends[0], b = ends[ends.length - 1], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    return [clockwise(Array.from({ length: 9 }, (_, i) => { const t = i / 9 * Math.PI * 2, r = 9 * weight * (0.75 + rnd() * 0.6); return { x: x + Math.cos(t) * r, y: y + Math.sin(t) * r * 1.15, on: true }; }))]; }
  const P = resample(d, 7), n = P.length - 1, closed = Math.hypot(P[0].x - P[n].x, P[0].y - P[n].y) < 14, L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], h = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / h, ny = (b.x - a.x) / h, t = i / n;
    const w = heavy * weight * (closed ? 0.62 + 0.45 * Math.abs((b.y - a.y) / h) : t < 0.06 ? 0.75 + t * 4 : Math.pow(1 - t, 0.55) * 1.12 + 0.06);
    const jag = () => (rnd() - 0.45) * 5 + (rnd() < 0.06 ? 6 + rnd() * 8 : 0), l = w / 2 + jag(), r = w / 2 + jag();
    L.push({ x: P[i].x + nx * l, y: P[i].y + ny * l, on: true }); R.push({ x: P[i].x - nx * r, y: P[i].y - ny * r, on: true });
  }
  if (!closed && n) { const a = P[n - 1], b = P[n], h = Math.hypot(b.x - a.x, b.y - a.y) || 1; L.push({ x: b.x + (b.x - a.x) / h * 16, y: b.y + (b.y - a.y) / h * 16, on: true }); }
  const out = [clockwise([...L, ...R.reverse()])];
  const low = P.filter(q => q.y < 12);
  if (low.length && rnd() < 0.14) {
    const q = low[low.length >> 1], len = 18 + rnd() * 40;
    out.push(clockwise([{ x: q.x - 3.5, y: q.y, on: true }, { x: q.x - 0.6, y: q.y - len * 0.6, on: false }, { x: q.x - 2.6, y: q.y - len, on: true },
      { x: q.x - 3, y: q.y - len - 4, on: false }, { x: q.x, y: q.y - len - 4, on: true }, { x: q.x + 3, y: q.y - len - 4, on: false }, { x: q.x + 2.6, y: q.y - len, on: true },
      { x: q.x + 0.6, y: q.y - len * 0.6, on: false }, { x: q.x + 3.5, y: q.y, on: true }]));
  }
  return out;
}

// Marks for accented letters, drawn around x = 0 with their foot at y = 0.
const MARKS = { '\u0301': ['M-6 0 L10 24'], '\u0300': ['M6 0 L-10 24'], '\u0302': ['M-16 2 L0 20 L16 2'], '\u030c': ['M-16 20 L0 2 L16 20'], '\u0308': ['M-16 10 L-15 12', 'M15 10 L16 12'],
  '\u0303': ['M-20 4 C-8 24 8 -4 20 16'], '\u030a': ['M0 2 C-13 2 -13 26 0 26 C13 26 13 2 0 2'], '\u0307': ['M0 10 L1 12'], '\u0327': ['M2 -2 C16 -14 6 -34 -10 -26'], '\u0328': ['M6 -2 C-12 -12 -8 -34 10 -28'] };
const PUNCT_ALIAS = { '\u2019': "'", '\u2018': "'", '\u201c': '"', '\u201d': '"', '\u2013': '-', '\u2014': '-' };
const ACCENTED = 'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜÝŸàáâãäåçèéêëìíîïñòóôõöùúûüýÿĄąĆćČčĘęĚěŃńŇňŘřŚśŠšŮůŹźŻżŽž';

// What to draw for one character: { adv, strokes, rise, shared }, or null when the look has no drawing for it.
export function drawing(look, ch, plain) {
  const alias = PUNCT_ALIAS[ch];
  if (alias) return drawing(look, alias, plain);
  const own = (plain && /[A-Z]/.test(ch) && look.caps[ch]) || look.own[ch] || (/[A-Z]/.test(ch) ? look.caps[ch] : null);
  if (own) return { adv: own[0], strokes: own.slice(1), shared: false };
  if (COMMON[ch]) return { adv: COMMON[ch][0], strokes: COMMON[ch].slice(1), shared: true };
  if (ch === 'ł' || ch === 'Ł') { const base = drawing(look, ch === 'ł' ? 'l' : 'L', plain); const y = ch === 'ł' ? look.x * 1.05 : look.cap * 0.45;
    return { ...base, strokes: [...base.strokes, look.pen === 'script' ? `M${18} ${y - 12} L${58} ${y + 16}` : `M${2} ${y - 14} L${38} ${y + 14}`] }; }
  const [base, mark] = ch.normalize('NFD');
  if (!mark || !MARKS[mark]) return null;
  const d = drawing(look, base, plain);
  if (!d) return null;
  const strokes = base === 'i' && mark !== '\u0328' ? d.strokes.slice(0, 1) : d.strokes; // no dot under the accent
  const capital = base !== base.toLowerCase(), below = mark === '\u0327' || mark === '\u0328';
  const tall = /[bdfhklt]/.test(base), top = capital ? look.cap : tall ? look.cap * 0.92 : look.x;
  const at = { x: d.adv * 0.5 + (mark === '\u0328' ? d.adv * 0.2 : 0), y: below ? 0 : top + 18 };
  return { ...d, strokes, marks: MARKS[mark].map(m => ({ d: m, ...at })) };
}

export function handFont(base, names = {}) {
  const look = HAND[base.id];
  if (!look) throw new Error(`Unknown drawn look: ${base.id}`);
  const k = look.scale, sx = base.shape?.sx || 1, lean = look.slant + Math.tan((base.shape?.slant || 0) * Math.PI / 180), track = (base.shape?.track || 0) * 1000;
  // each look has the weight its own words usually ask for; heavier or lighter requests move the pen from there
  const weight = Math.max(0.85, Math.min(names.style === 'Bold' && look.boldMax || look.max, 1 + ((base.variation?.wght ?? look.wght) - look.wght) / 300));
  const style = base.shape || {}, tall = style.tall || 1, wide = look.pen === 'nib' ? sx : 1, across = look.pen === 'nib' ? 1 : sx;
  const cap = Math.round((look.x + (look.cap - look.x) * tall) * k), font = createFont({ family: names.family || 'Drawn Look', style: names.style || 'Regular', designer: names.designer || '',
    copyright: names.copyright || '', license: names.license || '', unitsPerEm: 1000, ascender: 1050, descender: -520, capHeight: Math.min(cap, 950), xHeight: Math.round(look.x * k) });
  const chars = new Set([...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', ...Object.keys(COMMON), ...ACCENTED, ...Object.keys(PUNCT_ALIAS), 'ł', 'Ł']);
  for (const ch of chars) {
    const g = drawing(look, ch, style.bounce > 0);
    if (!g) continue;
    let seed = ch.codePointAt(0) * 7919 + 11;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const lift = g.shared || (look.pen !== 'script' && /[A-Z]/.test(ch.normalize('NFD')[0]) && !look.own[ch]) ? look.lift : 1;
    const thin = look.pen === 'script' && g.shared ? 0.9 : 1;
    const draw = (d, w) => look.pen === 'nib' ? nibShapes([d], { ...style, pen: (style.pen || 24) * weight * w, wide }).shapes.map(s => clockwise(s.map(([x, y]) => ({ x, y, on: true }))))
      : look.pen === 'script' ? penScript(d, weight * w, style) : look.pen === 'brush' ? penBrush(d, weight) : penBlade(d, weight, rnd, /[a-z]/.test(ch) ? 16.5 : 21);
    let contours = g.strokes.flatMap(d => draw(d, thin).map(c => c.map(p => ({ ...p, x: p.x * lift, y: p.y * lift }))));
    for (const m of g.marks || []) contours = contours.concat(draw(m.d, 0.85).map(c => c.map(p => ({ ...p, x: p.x + m.x * lift, y: p.y + (m.y > 100 ? 100 + (m.y - 100) * tall : m.y) }))));
    // bouncy script: each small letter has its own height and hop, both fading out where letters join; capitals tip a little
    if (style.bounce > 0 && /\p{L}/u.test(ch)) {
      const b = style.bounce, u = (ch.normalize('NFD').codePointAt(0) * 7) % 11 / 10 - 0.5, w = g.adv * lift, small = ch === ch.toLowerCase();
      contours = contours.map(c => c.map(p => { if (!small) return { ...p, x: p.x * 1.16 - p.y * u * 0.16 * b, y: p.y * 0.94 + (p.x - w / 2) * u * 0.14 * b };
        const e = Math.sin(Math.PI * Math.min(1, Math.max(0, p.x / w))); return { ...p, y: 35 + (p.y - 35) * (1 + u * 0.34 * b * e) + u * 20 * b * e }; }));
    }
    const plain = style.bounce > 0 && /\p{Lu}/u.test(ch), pad = look.gap / 2 + (look.pen === 'script' && g.shared ? 8 : 0) + (plain ? 11 : 0);
    const out = contours.map(c => ({ closed: true, points: c.map(p => ({ x: Math.round(((p.x + pad) * across + p.y * lean) * k), y: Math.round(p.y * k), on: p.on })) }));
    let left = Infinity;
    for (const c of out) for (const p of c.points) if (p.x < left) left = p.x;
    const advanceWidth = Math.max(0, Math.round((g.adv * (plain ? 1.16 : 1) * lift * (look.pen === 'nib' ? nibShapes([], { pen: (style.pen || 24) * weight, wide }).wide : 1) + pad * 2) * across * k + track));
    addGlyph(font, { name: glyphNameFor(ch.codePointAt(0)), unicodes: [ch.codePointAt(0)], advanceWidth, leftSideBearing: Number.isFinite(left) ? left : 0, contours: out });
  }
  font.glyphs.space.advanceWidth = Math.round(look.space * sx * k + track);
  const problems = validateFont(font);
  if (Array.isArray(problems) && problems.length) throw new Error(`Font model validation failed: ${problems.map(p => typeof p === 'string' ? p : p.message).join('; ')}`);
  return exportFont(font, { format: 'ttf', hinting: 'none', timestamp: new Date('2024-01-01T00:00:00Z'), onWarning: () => {} });
}
