import { clean } from './curves.js';
import { straighten } from './straighten.js';
import { signMaker } from './signs.js';
import { EFFECTS } from './effects.js';
// The letter-drawing model in a page: scores -> design code -> letter shapes -> outlines -> a real font file.
export const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?\'"-:;()&';
const HI = 68, WI = 84, S = 8, HO = HI * S, WO = WI * S, U = 1000 / 38;
export function openModel(buf) {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), t = {}; let at = 4 + n;
  for (const [k, d, s] of h.parts) { const len = s.reduce((a, b) => a * b, 1), T = { '|i1': Int8Array, '|u1': Uint8Array, '<f4': Float32Array }[d], b = len * T.BYTES_PER_ELEMENT; t[k] = new T(buf, at, len); at += (b + 3) & ~3; }
  return { ...h, t, F: h.names.length, N: h.T.length };
}
// ---- scores to a design code, the same way as the original: blend three of the 25 nearest fonts, plus a little of the straight prediction ----
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function designCode(m, want, seed = 1) {
  const { t, F, N } = m, a = m.T.map(k => want[k] || 0), al = Math.hypot(...a) || 1, near = [];
  for (let f = 0; f < F; f++) { let d = 0, l = 0; for (let j = 0; j < N; j++) { const v = t.A[f * N + j] / 100; d += v * a[j]; l += v * v; } near.push([d / al / (Math.sqrt(l) + 1e-9), f]); }
  near.sort((x, y) => y[0] - x[0]); const r = rng(seed), pool = near.slice(0, 25).map(x => x[1]), pick = [0, 1, 2].map(() => pool.splice(Math.floor(r() * pool.length), 1)[0]), g = pick.map(() => -Math.log(r() || 1e-9) - Math.log(r() || 1e-9)), sum = g[0] + g[1] + g[2], z = new Float32Array(48);
  for (let i = 0; i < 48; i++) { let v = 0, p = t.Wm[N * 48 + i]; pick.forEach((f, k) => { v += g[k] / sum * t.z[f * 48 + i] * t.z_s[i]; }); for (let j = 0; j < N; j++) p += a[j] * t.Wm[j * 48 + i]; z[i] = v * .85 + p * .15; }
  return { z, from: pick.map(f => m.names[f]), donors: pick.map(f => Float32Array.from({ length: 48 }, (_, i) => t.z[f * 48 + i] * t.z_s[i])) };
}
export function spacing(m, z, c) { const o = [0, 0], w = m.t.SP; for (let i = 0; i < 49; i++) for (let k = 0; k < 2; k++) o[k] += (i < 48 ? z[i] : 1) * w[(c * 49 + i) * 2 + k]; return o; }
// ---- the machine ----
function resample(n, N, w, start) { const basis = new Float64Array(n + 8), G = []; let gs = 0; for (let k = -10; k <= 10; k++) gs += G[k + 10] = Math.exp(-k * k / 12.5);
  for (let i = 0; i < N; i++) { basis.fill(0); for (let k = -10; k <= 10; k++) { let j = i + k; j = j < 0 ? -j - 1 : j >= N ? 2 * N - 1 - j : j; const x = j * (n - 1) / (N - 1), f = Math.min(n - 2, Math.floor(x)), u = x - f, g = G[k + 10] / gs, v = 1 - u, b = [v * v * v / 6, (4 - 6 * u * u + 3 * u * u * u) / 6, (4 - 6 * v * v + 3 * v * v * v) / 6, u * u * u / 6];
      for (let q = 0; q < 4; q++) { let p = f - 1 + q; p = p < 0 ? -p : p >= n ? 2 * n - 2 - p : p; basis[p] += g * b[q]; } }
    let s = 0; while (s < n - 1 && Math.abs(basis[s]) < 1e-9) s++; s = Math.min(s, n - 8); start[i] = s; for (let q = 0; q < 8; q++) w[i * 8 + q] = basis[s + q]; } }
export function machine(m, module) {
  const x = new WebAssembly.Instance(module, {}).exports, B = x.memory.buffer, { t } = m, f = (i, n) => new Float32Array(B, x.ptr(i), n);
  const un = (k, cols) => { const q = t[k], s = t[k + '_s'], o = new Float32Array(q.length); for (let i = 0; i < q.length; i++) o[i] = q[i] * s[i % cols]; return o; }, block = (src, rows, cols, dst) => { for (let j = 0; j < cols; j += 16) for (let i = 0; i < rows; i++) for (let k = 0; k < 16; k++) dst[j * rows + i * 16 + k] = src[i * cols + j + k]; };
  f(0, 74 * 48).set(un('g', 48)); block(un('d1', 384), 96, 384, f(1, 96 * 384)); f(2, 384).set(t.b1); block(un('d2', 7680), 384, 7680, f(3, 384 * 7680)); f(4, 7680).set(t.b2);
  [[64, 'c0_0', 'e0_0', 9 * 96 * 64], [48, 'c1_0', 'e1_0', 9 * 64 * 48], [32, 'c2_0', 'e2_0', 9 * 48 * 32]].forEach(([c, k, e, n], l) => { f(5, n).set(un(k, c)); x.merge(l); f(6 + l, c).set(t[e]); });
  f(9, 288).set(un('out', 1)); f(10, 1)[0] = t.ob[0];
  resample(HI, HO, new Float32Array(B, x.rp(0), HO * 8), new Int32Array(B, x.rp(2), HO)); resample(WI, WO, new Float32Array(B, x.rp(1), WO * 8), new Int32Array(B, x.rp(3), WO));
  return { code: f(11, 48), map: f(12, 5120), big: new Float32Array(B, x.rp(4), HO * WO), letter: x.letter, enlarge: x.enlarge, seen: new Uint8Array(HO * WO) };
}
// ---- tracing ----
let T = .45;
/** room: the part of the picture that can hold ink ([left, right, top, bottom]); the whole picture when left out. */
export function trace(big, seen, room = [0, WO - 1, 1, HO - 1]) {
  seen.fill(0); const out = [], W = WO, [c0, c1, r0, r1] = room;
  for (let r = r0; r < r1; r++) for (let c = c0, i = r * W + c0, on = big[i] > T; c < c1; c++, i++) { const was = on; on = big[i + 1] > T; if (was === on || seen[i]) continue;
    // walk the edge with the inside on the left; an edge is kind 0 (between i and i+1) or 1 (between i and i+W)
    const pts = []; let R = r, C = c, k = 0, dr = big[i] > T ? -1 : 1, dc = 0, guard = 0;
    do { const p = R * W + C, a = big[p], b = k ? big[p + W] : big[p + 1], f = (T - a) / (b - a); pts.push(k ? C : C + f, k ? R + f : R); if (!k) seen[p] = 1;
      // the cell we are entering: its top left corner
      const cr = k ? R : dr > 0 ? R : R - 1, cc = k ? (dc > 0 ? C : C - 1) : C; if (cr < 0 || cc < 0 || cr >= HO - 1 || cc >= W - 1) break;
      const o = cr * W + cc, tl = big[o] > T, tr = big[o + 1] > T, bl = big[o + W] > T, br = big[o + W + 1] > T, side = k ? (dc > 0 ? 3 : 1) : dr > 0 ? 0 : 2; // side we came in by: 0 top 1 right 2 bottom 3 left
      let go; if (tl !== tr && tr !== br && br !== bl) go = tl ? 3 - side : side ^ 1; // touching corners: the inside parts stay apart
      else go = side !== 0 && tl !== tr ? 0 : side !== 1 && tr !== br ? 1 : side !== 2 && bl !== br ? 2 : 3;
      if (go === 0) { R = cr; C = cc; k = 0; dr = -1; } else if (go === 2) { R = cr + 1; C = cc; k = 0; dr = 1; } else if (go === 3) { R = cr; C = cc; k = 1; dc = -1; } else { R = cr; C = cc + 1; k = 1; dc = 1; }
    } while ((R !== r || C !== c || k) && ++guard < 40000);
    if (pts.length > 16) out.push(pts); }
  return out;
}
function simplify(p, tol) { const n = p.length / 2, keep = new Uint8Array(n + 1), X = i => p[(i % n) * 2], Y = i => p[(i % n) * 2 + 1], st = [[0, n]]; keep[0] = keep[n] = 1;
  while (st.length) { const [a, b] = st.pop(); if (b - a < 2) continue; const x0 = X(a), y0 = Y(a), dx = X(b) - x0, dy = Y(b) - y0, L = Math.hypot(dx, dy); let m = -1, best = tol; for (let i = a + 1; i < b; i++) { const ux = X(i) - x0, uy = Y(i) - y0; let d; if (!L) d = Math.hypot(ux, uy); else { const q = (ux * dx + uy * dy) / (L * L); d = q <= 0 ? Math.hypot(ux, uy) : q >= 1 ? Math.hypot(X(i) - X(b), Y(i) - Y(b)) : Math.abs(ux * dy - uy * dx) / L; } if (d > best) { best = d; m = i; } } if (m > 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
  const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push([X(i), -Y(i)]); return o; }
const area = c => { let a = 0; for (let i = 0; i < c.length; i++) { const [x, y] = c[i], [u, v] = c[(i + 1) % c.length]; a += x * v - u * y; } return a / 2; };
/** One letter as font curves: [[x, y, onCurve], ...] per outline, in 1000 units. */
export function outline(k, lsb, ref, plain, soft, lines = trace(k.big, k.seen)) {
  let cs = lines.map(p => { const v = plain ? null : clean(p, true, soft); return v ? v.map(q => [q[0], -q[1], q[2]]) : simplify(p, 1.6); }).filter(c => c.length >= 3).map(c => [c, area(c)]).filter(c => Math.abs(c[1]) > 1.2 * S * S); if (soft > 3 && cs.length > 2) { const holes = cs.filter(c => Math.abs(c[1]) > 4 * S * S); if (holes.length > 1) cs = holes; } // a pinhole beside a real opening is filled if (!cs.length) return [];
  const main = cs.reduce((a, b) => Math.abs(b[1]) > Math.abs(a[1]) ? b : a); cs = cs.map(c => main[1] > 0 ? c[0].reverse() : c[0]); let left = 1e9; for (const c of cs) for (const p of c) left = Math.min(left, p[0]); if (ref != null) { left = ref; lsb = 0; }
  return cs.map(c => { const q = c.map(([x, y, on]) => [((x - left) / S) * U + lsb * 1000, (y / S + 2 + .70 * 64) * U, on]), n = q.length; if (q[0][2] !== undefined) return straighten(q.map(p => [Math.round(p[0]), Math.round(p[1]), p[2]]));
    return q.map((p, i) => { const a = q[(i + n - 1) % n], b = q[(i + 1) % n], ax = p[0] - a[0], ay = p[1] - a[1], bx = b[0] - p[0], by = b[1] - p[1]; return [Math.round(p[0]), Math.round(p[1]), (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) + 1e-9) < .6 ? 1 : 0]; }); });
}
const RAW = new Set(['worn', 'drips', 'pixels']); // finishes whose rough edge is the point
const mixed = (z, how) => how && how.to ? z.map((v, i) => v * (1 - how.by) + how.to[i] * how.by) : z;
/** The part of the enlarged picture that holds the letter now on the map, grown by some map dots. */
function roomOf(map, grow = 0) { let x0 = 80, x1 = 0, y0 = 64, y1 = 0; for (let y = 0, i = 0; y < 64; y++) for (let x = 0; x < 80; x++, i++) if (map[i] > .15) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } const g = 4 + Math.ceil(grow); return [Math.max(0, (x0 - g) * S + 16), Math.min(WO - 1, (x1 + g + 3) * S), Math.max(1, (y0 - g) * S + 16), Math.min(HO - 1, (y1 + g + 3) * S)]; }
/** Draw letter c on the map and enlarge it. how.core: a lighter version of the design, thickened afterward by how.fat map dots. */
function ready(k, z, c, how) { k.code.set(how && how.core || mixed(z, how)); k.letter(c); const l = () => { k.enlarge(); if (how && how.fat) thicken(k.big, how.fat * S, how.fat * S * RISE); }; return l; }
const RISE = .75; // thickening grows a letter less upward than sideways, like a drawn bold
export const softFor = thick => Math.max(0, Math.min(14, (thick - 3) * 7)); // how much to calm the edges, by how heavy the letter is
export function drawLetter(m, k, z, c, how) { T = how && how.edge || .45; k.code.set(z); const twin = twinOf(k, z, c), go = ready(k, z, c, how); if (!how || !(how.to || how.edge || how.core)) keep(k, z, c); const l = judge(k, c, twin); if (how && how.core) l.ink = how.ink; go(); return finished(m, k, z, c, how, l, how && how.fx ? null : trace(k.big, k.seen, roomOf(k.map, how && how.fat || 0))); }
/** From the enlarged picture to the finished letter. lines: its traced edges, or null when a finish still has to be put on. */
function finished(m, k, z, c, how, l, lines) { const soft = how && how.soft != null ? how.soft : softFor(l.thick); if (how && how.fx) { EFFECTS[how.fx](k.big, c, how.seed || 1, { stem: how.stem || 30 }); } const [lsb, adv] = spacing(m, z, c), cs = outline(k, lsb, null, how && RAW.has(how.fx), soft, how && how.fx ? undefined : lines); T = .45; return { adv: Math.max(100, Math.round(adv * 1000)), cs, ...l, wob: lines ? wobble(lines, c) : 0, how: how && { ...how, soft } }; }
/** Try other ways to draw one letter that came out clogged or broken; returns the best one. base: { c, cost, lost, top } of the poor one, usual: { thick, ink } of the whole font. */
export function repairLetter(m, k, z, base, usual, donors, fx, heavier) { const c = base.c; fresh(z); k.code.set(z); const twin = twinOf(k, z, c), heavy = usual.thick > HEAVY && !LEAN.has(CHARS[c]), soft = heavy ? softFor(usual.thick) : undefined, ways = heavy && !base.lost ? [...(heavier ? [{ core: 2.4 }] : []), ...donors.map(to => ({ to, by: .7 })), { edge: .57 }] : [...(base.lost ? [{ edge: .34 }, { edge: .27 }] : [{ edge: .55 }, { edge: .65 }]), ...donors.flatMap(to => [{ to, by: .4 }, { to, by: .7 }])]; let best = null, cost = base.cost;
  let done = null; ways.forEach((way, i) => { if (cost < (heavy ? .6 : .3)) return; let w = way, go; const draw = () => { T = w.edge || .45; go = ready(k, z, c, w); return judge(k, c, twin); };
    // a helper font of another weight is first moved to the weight of this one, so the mended letter does not stand out
    const n = donors.indexOf(way.to), shifted = v => { w = { ...way, to: way.to.map((x, j) => x + heavier[j] * v / way.by) }; }, known = heavy && way.to; if (known) { const by = n + ':' + way.by; if (!shift.has(by)) { T = .45; k.code.set(mixed(z, way)); k.letter(MIDDLE); const r = judge(k, MIDDLE, null).ink / usual.ink; shift.set(by, r < .92 || r > 1.09 ? Math.max(-3, Math.min(3, Math.log(1 / r) * 6)) : 0); } if (shift.get(by)) shifted(shift.get(by)); }
    if (w.core) w = { core: z.map((x, j) => x - heavier[j] * way.core) }; let l = draw(), holes = 0;
    if (w.core) { const thin = l.ink; if (thin >= usual.ink) return; w.fat = Math.min(3, (usual.ink - thin) * INK[c] / 100 * 1.1); w.ink = usual.ink; l = { ...l, ink: usual.ink, thick: l.thick + w.fat }; }
    if (w.to && heavier && !known && !LEAN.has(CHARS[c])) { const r = l.ink / usual.ink; if (r < .92 || r > 1.09) { const v = Math.max(-3, Math.min(3, Math.log(1 / r) * 6)); shifted(v); l = draw(); } }
    let p = clogged({ c, ...l }, usual) + (heavy ? (Math.abs(l.top - base.top) + Math.abs(l.low - base.low)) * .35 : Math.max(0, Math.abs(l.top - base.top) - 1.5) * .2) + (i + 1) * .03; if (p >= cost - .15 || (heavy && Math.abs(l.top - base.top) + Math.abs(l.low - base.low) > 1)) return; /* a mended letter keeps its height */ let lines = null;
    if (heavy) { const room = roomOf(k.map, w.fat || 0); if (w.core) { k.enlarge(); holes = open(trace(k.big, k.seen, room)); } go(); lines = trace(k.big, k.seen, room); const turns = wobble(lines, c); p += rough(turns, c, usual.wob) + (usual.wob > .3 ? Math.max(0, Math.min(usual.wob, base.wob) - turns - .3) * 1.5 : 0) /* serifs must stay */ + (w.core ? Math.abs(open(lines) - holes) * 2 : 0); if (p >= cost - .15) return; }
    cost = p; best = w; done = heavy ? finished(m, k, z, c, { ...w, ...fx, soft }, l, fx ? null : lines) : null; }); T = .45; return best ? { ...(done || drawLetter(m, k, z, c, { ...best, ...fx, soft })), fixed: 1 } : null; }
/** Other ways to draw one letter, for "Change one letter": lean toward or away from one of the design's helper fonts, or take a finer or fuller edge. Saved files keep only the number, so the order must never change. */
export const RECIPES = [{ n: 0, by: .4 }, { n: 1, by: .4 }, { n: 2, by: .4 }, { n: 0, by: .8 }, { n: 1, by: .8 }, { n: 2, by: .8 }, { n: 0, by: -.4 }, { n: 1, by: -.4 }, { n: 2, by: -.4 }, { edge: .36 }, { edge: .58 }];
export function redraw(m, k, z, c, i, donors, usual, heavier, fx) {
  const r = RECIPES[i]; let how = { edge: r.edge };
  if (r.by) { let to = donors[r.n % donors.length]; if (heavier && !LEAN.has(CHARS[c])) { fresh(z); T = .45; k.code.set(mixed(z, { to, by: r.by })); k.letter(c); const q = judge(k, c, null).ink / usual.ink; if (q < .92 || q > 1.09) { const v = Math.max(-3, Math.min(3, Math.log(1 / q) * 6)); to = to.map((x, j) => x + heavier[j] * v / r.by); } } how = { to, by: r.by }; } // the helper is moved to this font's weight
  return drawLetter(m, k, z, c, { ...how, ...fx });
}
const open = lines => lines.filter(p => { let a = 0; for (let i = 0, n = p.length; i < n; i += 2) a += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1]; return Math.abs(a / 2) > 5 * S * S; }).length; // parts and openings large enough to see
const shift = new Map(), MIDDLE = CHARS.indexOf('n'); // how far each helper font is moved for a heavy design, always measured on the n so the same request draws the same font every time
// How many full turns the edge of each letter usually makes. A bumpy edge makes more.
export const HEAVY = 3.4;
const SPIN = [3.34,3.66,2.56,2.15,3.24,2.73,3.4,3.31,1.57,1.96,3.48,1.65,4.37,3.18,2,2.68,3.21,3.57,3.39,2.18,2.12,2.21,4.37,3.46,2.29,2.71,3.74,2.98,2.47,3.11,3.25,3.5,3.86,2.81,2.05,2.56,3.33,1.41,4.04,2.49,2,3.16,3.04,2.18,3.31,3.28,2.53,2.09,4.15,3.37,2.7,2.64,2.01,2.47,3.02,3.94,3.74,3.57,3.33,2.01,3.94,3.28,1,1.19,2.06,3.19,1.02,2.06,1.06,2,2.15,1.55,1.56,5.66], rough = (w, c, own = 0) => Math.max(0, w - own - .15) * 1.6 + (/[agIQ]/.test(CHARS[c]) ? 0 : Math.max(0, -w - .3) * 1.5); // too few turns: part of the letter has melted away
function wobble(lines, c) { let sum = 0; for (const p of lines) { const n0 = p.length / 2; if (n0 < 30) continue; let L = 0; for (let i = 0; i < n0; i++) { const j = (i + 1) % n0; L += Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]); } const n = Math.round(L / 6), X = [], Y = []; if (n < 8) { sum++; continue; } if (n < 13) sum += .5; // an opening this small reads as a pinhole
    for (let i = 0, q = 0, d = 0; q < n; i++) { const a = i % n0, b = (i + 1) % n0; if (d >= q * L / n) { X.push(p[a * 2]); Y.push(p[a * 2 + 1]); q++; } d += Math.hypot(p[b * 2] - p[a * 2], p[b * 2 + 1] - p[a * 2 + 1]); if (i > n0 * 2) break; }
    const N = X.length; let last = null, s = 0; for (let i = 0; i <= N; i++) { const a = (i + 2) % N, b = (i + N - 1) % N, t = Math.atan2(Y[a] - Y[b], X[a] - X[b]); if (last !== null) { const d = t - last; s += Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); } last = t; } sum += s / 2 / Math.PI; } return sum - SPIN[c]; }
// ---- thickening: every point of the edge moves outward by the same distance (a little less up and down) ----
const reach = new Float64Array(WO * HO), at1 = new Float64Array(WO), foot = new Int32Array(WO), edge1 = new Float64Array(WO + 1), col = new Float64Array(HO);
function nearest(n, from, to, w) { let k = -1; for (let i = 0; i < n; i++) { const a = from(i); if (a >= 1e8) continue; let s = -1e9; while (k >= 0) { const j = foot[k]; s = ((a - at1[k]) / w + (i * i - j * j)) / (2 * (i - j)); if (s <= edge1[k]) k--; else break; } k++; foot[k] = i; at1[k] = a; edge1[k] = k ? s : -1e9; } if (k < 0) return; for (let i = 0, t = 0; i < n; i++) { while (t < k && edge1[t + 1] < i) t++; to(i, (i - foot[t]) ** 2 * w + at1[t]); } }
export function thicken(big, rx, ry) { let x0 = WO, x1 = 0, y0 = HO, y1 = 0; for (let y = 0, i = 0; y < HO; y++) for (let x = 0; x < WO; x++, i++) if (big[i] > T) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } if (x1 < x0) return;
  const pad = Math.ceil(rx) + 3; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(WO - 1, x1 + pad); y1 = Math.min(HO - 1, y1 + pad); const w = x1 - x0 + 1, h = y1 - y0 + 1;
  for (let y = 0; y < h; y++) { const o = (y + y0) * WO + x0, q = y * w; for (let i = 0; i < w; i++) reach[q + i] = 1e9; nearest(w, i => big[o + i] > T ? 0 : 1e9, (i, d) => { reach[q + i] = d; }, 1); }
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) col[y] = reach[y * w + x]; nearest(h, i => col[i], (i, d) => { reach[i * w + x] = d; }, (rx / ry) ** 2); }
  // the letter is then pressed back to its old height between the baseline and the top of the capitals
  big.fill(0); const tall = 26 * S, base = 46.8 * S; for (let y = 0; y < HO; y++) { const v = base - (base - y) * (tall + 2 * ry) / tall + ry - y0, a = Math.floor(v); if (a < 0 || a + 1 >= h) continue; const u = v - a; for (let x = 0; x < w; x++) big[y * WO + x + x0] = T + (rx + .5 - Math.sqrt(reach[a * w + x]) * (1 - u) - Math.sqrt(reach[(a + 1) * w + x]) * u) * .05; } }
// Where a blend cannot decide between two shapes the map stays gray. This is the usual share of gray along the edge of each letter.
const USUAL = [86,83,74,77,82,85,81,81,78,83,80,81,91,85,75,79,85,83,82,78,77,77,87,77,81,80,86,80,71,79,81,90,90,78,77,82,83,78,86,79,73,80,83,85,88,81,76,76,86,79,84,82,79,90,90,97,114,97,90,93,90,100,70,85,78,93,79,89,97,81,86,91,89,120];
// and this is how thick each letter's strokes usually are beside the middle letter of its font
const INK = [100,109,92,108,104,105,98,108,105,102,98,103,108,104,99,107,101,107,94,104,102,95,103,90,95,97,98,104,87,106,95,100,102,104,91,95,100,107,105,102,95,105,106,101,87,100,102,90,98,85,92,92,102,106,95,95,110,98,100,94,101,100,68,77,89,86,75,76,78,70,76,92,91,106];
const LEAN = new Set('lIij1.,!?\'"-:;()');
/** How far a letter is from a clean one: wrong parts or holes, too thick or thin beside its neighbors, strokes too faint to show, or half-drawn. */
export const clogged = (g, usual) => { const w = g.thick / usual.thick, r = g.ink / usual.ink; return g.bad * 2 + Math.max(0, w - 1.4) * 4 + (LEAN.has(CHARS[g.c]) ? 0 : Math.max(0, .88 - r) * 7 + Math.max(0, r - 1.16) * 5) + Math.min(2, g.lost / 12) + Math.max(0, g.blur - 1.15) * 3 + (usual.thick > HEAVY && g.wob && !LEAN.has(CHARS[g.c]) ? rough(g.wob, g.c, usual.wob) : 0); };
/** What the letter now on the map is like. */
export function judge(k, c, twin) { let ink = 0, edge = 0, gray = 0, top = -1, low = 0; const map = k.map; for (let y = 1; y < 63; y++) for (let i = y * 80 + 1, n = i + 78; i < n; i++) { const p = map[i], on = p > T; if (on) { ink++; low = y; if (top < 0) top = y; } gray += p < .5 ? p : 1 - p; if (on !== map[i + 1] > T) edge++; if (on !== map[i + 80] > T) edge++; }
  let lost = 0; for (let y = 3; y < 61; y++) for (let i = y * 80 + 3, n = i + 74; i < n; i++) if (map[i] > .2 && map[i] <= T) { let far = true; for (let d = -2; d < 3 && far; d++) for (let e = -2; e < 3; e++) if (map[i + d * 80 + e] > T) { far = false; break; } if (far) lost++; }
  let bad = flaws(map, CHARS[c]); if (CHARS[c] === 'e' && holeLow > top + (low - top) * .68) bad++; /* the opening of an e ends at its bar */ if (twin) { const a = shapeOf(map); let s = 0; if (a) for (let i = 0; i < a.length; i++) s += a[i] * twin[i]; if (!a || s > TWIN[CHARS[c]][1]) bad++; } return { bad, thick: thickest(map), ink: ink / (edge + 1) * 100 / INK[c], blur: gray / (edge + 1) * 100 / USUAL[c], lost: lost < 5 ? 0 : lost, top, low }; }
const dist = new Float32Array(5120);
/** The thickest place in a letter, in map dots. A filled-in letter has one much thicker than its neighbors. */
export function thickest(map) { let best = 0; for (let y = 0, i = 0; y < 64; y++) for (let x = 0; x < 80; x++, i++) dist[i] = map[i] <= T ? 0 : !x || !y || x === 79 ? 1 : Math.min(dist[i - 1] + 1, dist[i - 80] + 1, dist[i - 81] + 1.4, dist[i - 79] + 1.4);
  for (let y = 63, i = 5119; y >= 0; y--) for (let x = 79; x >= 0; x--, i--) { if (dist[i]) { const d = x === 79 || y === 63 || !x ? 1 : Math.min(dist[i], dist[i + 1] + 1, dist[i + 80] + 1, dist[i + 81] + 1.4, dist[i + 79] + 1.4); dist[i] = d; if (d > best) best = d; } } return best; }
// ---- a plain TrueType file ----
export function fontFile(name, glyphs, kerns = [], bold = false) { // glyphs: [{ code, adv, cs }]
  const G = [{ adv: 500, cs: [] }, { code: 32, adv: 260, cs: [] }, ...[...glyphs].sort((a, b) => a.code - b.code)], by = [], w16 = (a, v) => a.push(v >> 8 & 255, v & 255), w32 = (a, v) => { w16(a, v >>> 16); w16(a, v & 65535); }; const glyf = [], loca = [], hmtx = []; let X0 = 0, Y0 = 0, X1 = 0, Y1 = 0, mp = 0, mc = 0, ma = 0;
  for (const g of G) { w32(loca, glyf.length); const P = g.cs.flat(), xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = P.length ? Math.min(...xs) : 0, y0 = P.length ? Math.min(...ys) : 0, x1 = P.length ? Math.max(...xs) : 0, y1 = P.length ? Math.max(...ys) : 0; w16(hmtx, g.adv); w16(hmtx, x0); ma = Math.max(ma, g.adv); if (!P.length) continue;
    X0 = Math.min(X0, x0); Y0 = Math.min(Y0, y0); X1 = Math.max(X1, x1); Y1 = Math.max(Y1, y1); mp = Math.max(mp, P.length); mc = Math.max(mc, g.cs.length); w16(glyf, g.cs.length); for (const v of [x0, y0, x1, y1]) w16(glyf, v); let e = -1; for (const c of g.cs) w16(glyf, e += c.length); w16(glyf, 0); for (const p of P) glyf.push(p[2]); let q = 0; for (const x of xs) { w16(glyf, x - q); q = x; } q = 0; for (const y of ys) { w16(glyf, y - q); q = y; } while (glyf.length & 3) glyf.push(0); }
  w32(loca, glyf.length); const enc = [...G].map((g, i) => [g.code, i]).filter(x => x[0]), seg = []; for (const [c, i] of enc) { const l = seg[seg.length - 1]; if (l && c === l[1] + 1 && i - c === l[2]) l[1] = c; else seg.push([c, c, i - c]); } seg.push([65535, 65535, 1]);
  const cmap = []; w16(cmap, 0); w16(cmap, 1); w16(cmap, 3); w16(cmap, 1); w32(cmap, 12); const n = seg.length, es = Math.floor(Math.log2(n)); w16(cmap, 4); w16(cmap, 16 + 8 * n); w16(cmap, 0); w16(cmap, 2 * n); w16(cmap, 2 << es); w16(cmap, es); w16(cmap, 2 * n - (2 << es)); seg.forEach(s => w16(cmap, s[1])); w16(cmap, 0); seg.forEach(s => w16(cmap, s[0])); seg.forEach(s => w16(cmap, s[2])); seg.forEach(() => w16(cmap, 0));
  const head = []; w32(head, 65536); w32(head, 65536); w32(head, 0); w32(head, 0x5F0F3CF5); w16(head, 11); w16(head, 1000); for (let i = 0; i < 4; i++) w32(head, 0); for (const v of [X0, Y0, X1, Y1, bold ? 1 : 0, 8, 2, 1, 0]) w16(head, v);
  const hhea = []; w32(hhea, 65536); for (const v of [1000, -300, 0, ma, X0, 0, X1, 1, 0, 0, 0, 0, 0, 0, 0, G.length]) w16(hhea, v); const maxp = []; w32(maxp, 65536); for (const v of [G.length, mp, mc, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0]) w16(maxp, v);
  const os2 = []; for (const v of [4, 500, bold ? 700 : 400, 5, 0, 650, 700, 0, 140, 650, 700, 0, 480, 50, 260, 0]) w16(os2, v); for (let i = 0; i < 10; i++) os2.push(0); for (const v of [1, 0, 0, 0]) w32(os2, v); os2.push(76, 70, 67, 70); for (const v of [bold ? 32 : 64, 32, 126, 1000, -300, 0, 1150, 450]) w16(os2, v); w32(os2, 1); w32(os2, 0); for (const v of [480, 700, 0, 32, 0]) w16(os2, v);
  const full = bold ? name + ' Bold' : name, recs = [[1, name], [2, bold ? 'Bold' : 'Regular'], [3, full], [4, full], [5, 'Version 1.000'], [6, name.replace(/[^A-Za-z0-9]/g, '') + (bold ? '-Bold' : '')]], str = [], nm = []; w16(nm, 0); w16(nm, recs.length); w16(nm, 6 + 12 * recs.length); for (const [id, s] of recs) { for (const v of [3, 1, 0x409, id, s.length * 2, str.length]) w16(nm, v); for (const c of s) w16(str, c.charCodeAt(0)); } for (const b of str) nm.push(b);
  const post = []; w32(post, 0x30000); for (let i = 0; i < 7; i++) w32(post, i === 1 ? -100 << 16 | 50 : 0);
  const at0 = new Map(G.map((g, i) => [g.code, i])), pairs = kerns.map(([a, b, v]) => [at0.get(a), at0.get(b), v]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 10000), kern = []; if (pairs.length) { const nP = pairs.length, e = Math.floor(Math.log2(nP)); for (const v of [0, 1, 0, 14 + 6 * nP, 1, nP, 6 << e, e, 6 * nP - (6 << e)]) w16(kern, v); for (const p of pairs) for (const v of p) w16(kern, v); }
  const tabs = [['OS/2', os2], ['cmap', cmap], ['glyf', glyf], ['head', head], ['hhea', hhea], ['hmtx', hmtx], ...(pairs.length ? [['kern', kern]] : []), ['loca', loca], ['maxp', maxp], ['name', nm], ['post', post]], nT = tabs.length, dir = []; w32(dir, 65536); w16(dir, nT); const e0 = Math.floor(Math.log2(nT)); w16(dir, 16 << e0); w16(dir, e0); w16(dir, nT * 16 - (16 << e0)); let at = 12 + 16 * nT; const sum = b => { let s = 0; for (let i = 0; i < b.length; i += 4) s = s + ((b[i] << 24 | (b[i + 1] | 0) << 16 | (b[i + 2] | 0) << 8 | (b[i + 3] | 0)) >>> 0) >>> 0; return s; };
  let ho = 0; for (const [t, b] of tabs) { for (const c of t) dir.push(c.charCodeAt(0)); w32(dir, sum(b)); w32(dir, at); w32(dir, b.length); if (t === 'head') ho = at; at += b.length + 3 & ~3; } const file = new Uint8Array(at); file.set(dir); at = dir.length; for (const [, b] of tabs) { file.set(b, at); at += b.length + 3 & ~3; } new DataView(file.buffer).setUint32(ho + 8, 0xB1B0AFBA - sum(file) >>> 0); return file;
}
// ---- how cleanly a letter came out: parts and holes against what the letter should have ----
const PARTS = { i: 2, j: 2, '!': 2, '?': 2, '"': 2, ':': 2, ';': 2 }, HOLES = { A: 1, B: 2, D: 1, O: 1, P: 1, Q: 1, R: 1, a: 1, b: 1, d: 1, e: 1, g: 1, o: 1, p: 1, q: 1, 0: 1, 4: 1, 6: 1, 8: 2, 9: 1, '&': 1 }, FREE = new Set(['g', 'a', '&', '4', 'Q', 'J']);
const stack = new Int32Array(5120 * 4), mark = new Uint8Array(5120);
let holeLow = 0; export function flaws(map, ch) { mark.fill(0); holeLow = 0; let parts = 0, holes = 0;
  for (let s = 0; s < 5120; s++) { if (mark[s]) continue; const ink = map[s] > T; let n = 0, edge = false, sp = 0, deep = 0; stack[sp++] = s; mark[s] = 1; while (sp) { const i = stack[--sp], x = i % 80, y = i / 80 | 0; n++; if (y > deep) deep = y; if (!x || !y || x === 79 || y === 63) edge = true;
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { if ((!dx && !dy) || (ink && dx && dy)) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X > 79 || Y > 63) continue; const j = Y * 80 + X; if (!mark[j] && (map[j] > T) === ink) { mark[j] = 1; stack[sp++] = j; } } }
    if (n < 2) continue; if (ink) parts++; else if (!edge) { holes++; holeLow = deep; } }
  const h = HOLES[ch] || 0; return Math.min(3, Math.abs(parts - (PARTS[ch] || 1))) + (FREE.has(ch) ? Math.max(0, holes - 2) : Math.min(3, Math.abs(holes - h))); }

// Small letters must not turn into small capitals, and Q needs its tail: each is compared with the letter it must not look like.
const TWIN = { a: ['A', .8], b: ['B', .82], d: ['D', .7], e: ['E', .78], g: ['G', .8], h: ['H', .82], m: ['M', .8], n: ['N', .78], q: ['Q', .85], r: ['R', .72], t: ['T', .85], Q: ['O', .93] }, GRID = 12;
function shapeOf(map) { let x0 = 99, x1 = -1, y0 = 99, y1 = -1; for (let y = 0; y < 64; y++) for (let x = 0; x < 80; x++) if (map[y * 80 + x] > .45) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } if (x1 < 0) return null;
  const o = new Float32Array(GRID * GRID), w = (x1 - x0 + 1) / GRID, h = (y1 - y0 + 1) / GRID, near = (n, at, step) => Array.from({ length: n }, (_, i) => { const c = (i + .5) / step - .5; return Array.from({ length: GRID }, (_, g) => Math.exp(-((g - c) ** 2) / 1.2)); }), X = near(x1 - x0 + 1, x0, w), Y = near(y1 - y0 + 1, y0, h), line = new Float32Array(GRID);
  for (let y = y0; y <= y1; y++) { line.fill(0); for (let x = x0; x <= x1; x++) { const v = map[y * 80 + x]; if (v > .02) for (let g = 0; g < GRID; g++) line[g] += v * X[x - x0][g]; } for (let a = 0; a < GRID; a++) { const q = Y[y - y0][a]; if (q > .001) for (let g = 0; g < GRID; g++) o[a * GRID + g] += q * line[g]; } }
  let s = 0, q = 0; for (const v of o) s += v / o.length; for (let i = 0; i < o.length; i++) { o[i] -= s; q += o[i] ** 2; } q = Math.sqrt(q) || 1; for (let i = 0; i < o.length; i++) o[i] /= q; return o; }
// the shape of the letter that c must not look like, drawn with the same design and remembered until the design changes
let last = null; const fresh = z => { if (last !== z && !(last && last.every((v, i) => v === z[i]))) { known.clear(); shift.clear(); } last = z; }; const known = new Map(), WANTED = new Set(Object.values(TWIN).map(t => t[0]));
/** Remember the letter just drawn if another one is compared with it, so it is not drawn twice. */
export function keep(k, z, c) { const ch = CHARS[c]; if (!WANTED.has(ch)) return; fresh(z); known.set(ch, shapeOf(k.map)); }
export function twinOf(k, z, c) { const t = TWIN[CHARS[c]]; if (!t) return null; fresh(z); if (!known.has(t[0])) { k.letter(CHARS.indexOf(t[0])); known.set(t[0], shapeOf(k.map)); } return known.get(t[0]); }

// ---- even gaps: every letter gets the room its own shape needs ----
const ROWS = 40, Y0 = -200, DY = 25;
function sides(cs) { const L = new Float64Array(ROWS).fill(1e9), R = new Float64Array(ROWS).fill(-1e9); for (const c of cs) for (let i = 0; i < c.length; i++) { let [x, y] = c[i], [u, v] = c[(i + 1) % c.length]; if (y > v) { [x, y, u, v] = [u, v, x, y]; } const a = Math.max(0, Math.ceil((y - Y0) / DY)), b = Math.min(ROWS - 1, Math.floor((v - Y0) / DY)); for (let r = a; r <= b; r++) { const q = v === y ? x : x + (u - x) * (Y0 + r * DY - y) / (v - y); if (q < L[r]) L[r] = q; if (q > R[r]) R[r] = q; } } return { L, R }; }
const row = y => Math.max(0, Math.min(ROWS - 1, Math.round((y - Y0) / DY)));
/** Set the room on both sides of every letter and return the pairs that need their own gap. */
export function evenGaps(glyphs) {
  const by = new Map(glyphs.map(g => [String.fromCharCode(g.code), g])), top = ch => Math.max(1, ...(by.get(ch)?.cs.flat().map(p => p[1]) || [500])), med = a => a.sort((x, y) => x - y)[a.length >> 1], xh = med([...'xzvnu'].map(top)), cap = med([...'HEITN'].map(top)), D = 130, info = [];
  for (const [ch, g] of by) { const kind = /[a-z]/.test(ch) ? 0 : /[A-Z0-9&]/.test(ch) ? 1 : 2; if (!g.cs.length) continue; const s = sides(g.cs), lo = row(20), hi = row(kind ? cap - 20 : xh - 20), bx = Math.min(...g.cs.flat().map(p => p[0])), bX = Math.max(...g.cs.flat().map(p => p[0]));
    let zl = 1e9, zr = -1e9; for (let r = lo; r <= hi; r++) { zl = Math.min(zl, s.L[r]); zr = Math.max(zr, s.R[r]); } if (zl > zr) { zl = bx; zr = bX; } let al = 0, ar = 0; for (let r = lo; r <= hi; r++) { al += Math.min(D, Math.max(0, s.L[r] - zl)); ar += Math.min(D, Math.max(0, zr - s.R[r])); } al /= hi - lo + 1; ar /= hi - lo + 1; info.push({ ch, g, kind, s, zl, zr, al, ar, pl: zl + al, pr: g.adv - zr + ar }); }
  const goal = [0, 1].map(k => { const v = info.filter(i => i.kind === k); return Math.max(28, v.reduce((a, i) => a + i.pl + i.pr, 0) / v.length / 2); });
  for (const i of info) { if (i.kind === 2) { i.dx = 0; continue; } const t = goal[i.kind], l = Math.max(-10, t - i.al), r = Math.max(-10, t - i.ar); i.dx = Math.round(l - i.zl); for (const c of i.g.cs) for (const p of c) p[0] += i.dx; i.g.adv = Math.max(60, Math.round(i.zr + i.dx + r)); for (let k = 0; k < ROWS; k++) { i.s.L[k] += i.dx; i.s.R[k] += i.dx; } }
  const kerns = [], least = Math.max(30, goal[0] * .9);
  for (const a of info) for (const b of info) { if (a.kind === 2 || (b.kind === 2 && !/[.,]/.test(b.ch))) continue; const low = !b.kind || !a.kind, lo = row(20), hi = row(low ? xh - 20 : cap - 20), C = 170; let sum = 0, near = 1e9; for (let r = lo; r <= hi; r++) sum += Math.min(C, a.g.adv - a.s.R[r]) + Math.min(C, b.s.L[r]);
    for (let r = 0; r < ROWS; r++) for (let q = Math.max(0, r - 1); q <= Math.min(ROWS - 1, r + 1); q++) near = Math.min(near, a.g.adv - a.s.R[r] + b.s.L[q]); let k = 0; if (b.kind !== 2) { const want = (a.kind ? goal[1] : goal[0]) + (b.kind ? goal[1] : goal[0]); k = Math.max(-90, Math.min(30, (want - sum / (hi - lo + 1)) * .8)); if (k > 0) k *= .5; } else if (near > least * 2) k = -Math.min(90, near - least * 2); if (near + k < least) k = Math.min(110, least - near); if (Math.abs(k) >= 10) kerns.push([a.g.code, b.g.code, Math.round(k)]); }
  return kerns; }

// ---- choosing designs: near in feel, right in shape, clean to draw ----
/** traits: Uint8Array of F x 7: weight, width, slant (128 = upright), serifs, thick and thin, x-height, flaws. need: what the words asked for outright. */
export const TRAIT = { weight: v => v / 600, width: v => v / 250, slant: v => (v - 128) / 100, serif: v => v / 36, contrast: v => v / 36, xh: v => v / 250, bad: v => v / 5 };
export function chooseDesigns(m, traits, want, need = {}, { page = 0, count = 12, amp = 1.15, seed = 1 } = {}) {
  const { t, F, N } = m, formal = m.T.indexOf('/Script/Formal'), rare = m.rare ||= m.T.map((_, j) => { let n = 1; for (let f = 0; f < F; f++) if (t.A[f * N + j] > 40) n++; return Math.min(2.6, Math.log(F / n) ** .8); }), a = m.T.map((k, j) => (want[k] || 0) * rare[j]), al = Math.hypot(...a) || 1, near = [], loose = need.loose, over = (v, lo, hi, s) => v < lo ? (lo - v) / s : v > hi ? (v - hi) / s : 0;
  for (let f = 0; f < F; f++) { let d = 0, l = 0; for (let j = 0; j < N; j++) { const v = t.A[f * N + j] / 100 * rare[j]; d += v * a[j]; l += v * v; } const q = traits.subarray(f * 7, f * 7 + 7), [w, wd, sl, sf, co, xh, bd] = Object.values(TRAIT).map((g, i) => g(q[i])); let p = d / al / (Math.sqrt(l) + 1e-9);
    if (need.weight) p -= Math.min(1, over(w, need.weight[0], need.weight[1], .06)); if (need.width) p -= Math.min(1, over(wd, need.width[0], need.width[1], .15)); if (need.serifs === true) p -= sf < 1.7 ? .6 : 0; if (need.serifs === false) p -= sf > 1.35 ? .6 : 0; if (need.contrast) p -= Math.min(.6, over(co, need.contrast[0], need.contrast[1], 1.5));
    if (need.slant) p -= sl < .08 || sl > .6 ? .5 : 0; else if (!loose && Math.abs(sl) > .09) p -= .35; p -= Math.min(.3, bd * .012); if (t.A[f * N + formal] > 45) p -= 1; if (xh > .93) p -= .22; if (q[6] === 255) p -= 1; near.push([p, f]); }
  near.sort((x, y) => y[0] - x[0]); const z0 = i => { const f = near[i][1], z = new Float32Array(48); for (let k = 0; k < 48; k++) z[k] = t.z[f * 48 + k] * t.z_s[k]; return z; }, r = rng(seed + page * 977), mean = m.mean ||= (() => { const z = new Float64Array(48); for (let f = 0; f < F; f++) for (let k = 0; k < 48; k++) z[k] += t.z[f * 48 + k] * t.z_s[k] / F; return z; })(), out = [];
  // leads: the nearest fonts, then fitting ones whose weight, width, serifs or contrast set them apart from those
  const look = i => { const q = traits.subarray(near[i][1] * 7, near[i][1] * 7 + 7); return [Math.min(q[0] / 600, .26) / .045, q[1] / 250 / .11, Math.min(q[3] / 36, 3) / .9, Math.min(q[4] / 36, 4) / .9]; }, gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), first = page * 7, leads = Array.from({ length: Math.min(count, 7) }, (_, i) => first + i), floor = near[first][0] - .18;
  for (const min of [1.7, 1.1, 0]) for (let i = first + 7; i < first + 200 && leads.length < count; i++) if (near[i][0] > floor - (min ? 0 : 9) && !leads.includes(i) && leads.every(l => gap(look(l), look(i)) > min)) leads.push(i);
  // each design leans on one font for at most six tenths and takes the rest from two others of its kind, so no design is a copy
  for (let i = 0; i < count; i++) { const lead = leads[i], mine = look(lead), kin = Array.from({ length: 60 }, (_, q) => first + q).filter(q => q !== lead).sort((p, q) => gap(look(p), mine) + p * .012 - gap(look(q), mine) - q * .012).slice(0, 12), rest = [0, 1].map(() => kin.splice(Math.floor(r() * kin.length), 1)[0]), w = .45 + r() * .15, u = (1 - w) * (.35 + r() * .3), zs = [lead, ...rest].map(z0), z = new Float32Array(48); for (let k = 0; k < 48; k++) { const v = zs[0][k] * w + zs[1][k] * u + zs[2][k] * (1 - w - u); z[k] = mean[k] + (v - mean[k]) * amp; }
    out.push({ z, donors: zs, from: [lead, ...rest].map(q => m.names[near[q][1]]), rank: i, look: mine }); }
  return out; }
/** Of the clean designs keep three that look unlike each other. */
export function pickThree(list) { const s = [...list].sort((a, b) => a.bad + a.rank * .3 - b.bad - b.rank * .3), out = [s[0]], far = (a, b) => { let d = 0, e = 0; for (let k = 0; k < 48; k++) d += (a.z[k] - b.z[k]) ** 2; for (let k = 0; k < 4; k++) e += (a.look[k] - b.look[k]) ** 2; return Math.min(2.2, Math.sqrt(d) * .7) + Math.min(3, Math.sqrt(e)) * .8; };
  while (out.length < 3) { let best = null, top = -1e9; for (const c of s) { if (out.includes(c)) continue; const v = Math.min(...out.map(o => far(o, c))) - Math.max(0, c.bad - s[0].bad) * .45 - c.rank * .03; if (v > top) { top = v; best = c; } } out.push(best); } return out; }

/** Accented letters and signs. hows: how each repaired letter was drawn. Returns outlines measured from the left edge of the letter they grow from. */
export function drawSigns(m, k, z, chars, hows = {}, fx, soft = 0) { const make = signMaker(ch => { const c = CHARS.indexOf(ch), how = hows[c]; T = how && how.edge || .45; ready(k, z, c, how)(); T = .45; if (how && how.edge) { const d = how.edge - .45; for (let i = 0; i < k.big.length; i++) k.big[i] -= d; } }, k.big), out = [];
  for (const ch of chars) { const g = make(ch); if (!g) continue; k.big.set(g.big); if (fx) EFFECTS[fx.fx](k.big, ch.charCodeAt(0), fx.seed, { stem: fx.stem }); out.push({ code: ch.charCodeAt(0), from: g.from, cs: outline(k, 0, g.left, fx && RAW.has(fx.fx), soft) }); } return out; }
/** Give the extra signs their place beside the 74 letters, after the gaps are set. */
export function placeSigns(glyphs, signs, kerns) { const by = new Map(glyphs.map(g => [g.code, g])), left = g => Math.min(...g.cs.flat().map(p => p[0])), H = by.get(72), side = Math.max(24, (left(H) + H.adv - Math.max(...H.cs.flat().map(p => p[0]))) / 2 * .8), out = [];
  for (const s of signs) { if (!s.cs.length) continue; if (s.from) { const b = by.get(s.from.charCodeAt(0)), dx = b.cs.length ? left(b) : 0; for (const c of s.cs) for (const p of c) p[0] = Math.round(p[0] + dx); out.push({ code: s.code, adv: b.adv, cs: s.cs, from: b.code }); }
    else { const a = left(s), r = Math.max(...s.cs.flat().map(p => p[0])), q = /[\u2018-\u201e.,`\u2026]/.test(String.fromCharCode(s.code)) ? side * .6 : side; for (const c of s.cs) for (const p of c) p[0] = Math.round(p[0] - a + q); out.push({ code: s.code, adv: Math.round(r - a + 2 * q), cs: s.cs }); } }
  const kids = new Map(); for (const g of out) if (g.from) kids.set(g.from, [...kids.get(g.from) || [], g.code]); const more = []; for (const [a, b, v] of kerns) if (Math.abs(v) >= 40) { for (const x of kids.get(a) || []) more.push([x, b, v]); for (const y of kids.get(b) || []) more.push([a, y, v]); }
  return { glyphs: [...glyphs, ...out], kerns: [...kerns, ...more].slice(0, 9900) }; }

/** Move a design along one trait and keep the rest of its character. moves: [[row, amount], ...]; rows 0 to 5 are weight, width, slant, serifs, contrast, x-height; then the style scores in the model's order. */
export function moved(z, dirs, moves) { const o = Float32Array.from(z); for (const [r, v] of moves) for (let i = 0; i < 48; i++) o[i] += dirs[r * 48 + i] * v; return o; }

/** The matching Bold: the same design moved only along weight. tries: how each step in BOLD came out. Null when the font is already too heavy for a Bold to stand out. */
export const BOLD = [1, 1.4, 1.8, 2.3, 2.8, 3.4, 4, 4.6];
export function pickBold(from, tries) { const goal = Math.max(from.stem * 1.35, Math.min(from.stem * 1.7, Math.max(from.stem * 1.5, 7))), cost = t => Math.abs(t.stem - goal) + Math.max(0, t.bad - from.bad) * .35; if (from.stem >= 10) return null; const t = tries.reduce((a, b) => cost(b) < cost(a) ? b : a); return t.stem < from.stem * 1.2 ? null : t; }

/** A font near this design that has much more (or less) of one thing; the design is then drawn halfway toward it. ask: { tag: index, less } or { serifs: true | false } */
export function toward(m, traits, z, ask, skip = new Set()) { const { t, F, N } = m, formal = m.T.indexOf('/Script/Formal'); let best = -1, top = -1e9; for (let f = 0; f < F; f++) { const q = traits.subarray(f * 7, f * 7 + 7); if (skip.has(f) || t.A[f * N + formal] > 45 || q[6] === 255) continue; const v = ask.tag == null ? 0 : t.A[f * N + ask.tag] / 100, sf = TRAIT.serif(q[3]); if (ask.serifs === true && sf < 1.8) continue; if (ask.serifs === false && sf > 1.25) continue; if (ask.tag != null && (ask.less ? v > .1 : v < .55)) continue; if (Math.abs(TRAIT.slant(q[2])) > .15 && ask.tag == null) continue;
    let d = 0; for (let k = 0; k < 48; k++) { const u = z[k] - t.z[f * 48 + k] * t.z_s[k]; d += u * u; } const p = (ask.less || ask.tag == null ? 0 : v * 1.2) - Math.sqrt(d) * .45 - TRAIT.bad(q[6]) * .02; if (p > top) { top = p; best = f; } }
  if (best < 0) return null; const o = new Float32Array(48), g = ask.serifs != null ? .3 : .42; for (let k = 0; k < 48; k++) o[k] = z[k] * g + t.z[best * 48 + k] * t.z_s[k] * (1 - g); return { z: o, id: best }; }
export const donorOf = (m, f) => Float32Array.from({ length: 48 }, (_, k) => m.t.z[f * 48 + k] * m.t.z_s[k]);
export function lean(glyphs, by) { for (const g of glyphs) for (const c of g.cs) for (const p of c) p[0] = Math.round(p[0] + p[1] * by); }
