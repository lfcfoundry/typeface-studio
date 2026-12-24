// ttf-instance.js: make a static TrueType font from a TrueType variable font (glyf + gvar) at one axis location.
// Pure JS, no dependencies. Round 24c prototype (2026.11.07). Handles avar, gvar (shared and private points, intermediate regions),
// inferred (IUP) deltas, composite glyphs, phantom points for advance and side bearing, name/OS2/head/hhea/hmtx rewrite.
// Not handled: GPOS/GDEF variations (kerning stays at the default location), MVAR, CFF outlines.
const rd = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const f2 = v => v / 16384, fx = v => v / 65536;

// Round 27: resolve GPOS variation deltas (kerning, single adjustments, mark anchors) at the chosen location, in place.
// Pair kerning changes a lot with weight (Roboto Flex AV -76 at 400, -39 at 900), so a static export must not keep default-weight values.
function resolveGPOS(gposIn, gdefIn, norm, scalarFn) {
  const gp = gposIn.slice(), P = rd(gp), gd = rd(gdefIn);
  if (gd.getUint16(0) !== 1 || gd.getUint16(2) < 3) return gp;
  const vsO = gd.getUint32(14); if (!vsO) return gp;
  const vd = new DataView(gdefIn.buffer, gdefIn.byteOffset + vsO), rl = vd.getUint32(2), nD = vd.getUint16(6), nA = vd.getUint16(rl), nR = vd.getUint16(rl + 2);
  const regions = []; for (let r = 0; r < nR; r++) { const st = [], pk = [], en = []; for (let a = 0; a < nA; a++) { const o = rl + 4 + (r * nA + a) * 6; st.push(f2(vd.getInt16(o))); pk.push(f2(vd.getInt16(o + 2))); en.push(f2(vd.getInt16(o + 4))); } regions.push(scalarFn(pk, st, en)); }
  const dOff = []; for (let i = 0; i < nD; i++) dOff.push(vd.getUint32(8 + i * 4));
  const delta = (outer, inner) => { const o = dOff[outer], cnt = vd.getUint16(o), wc = vd.getUint16(o + 2), long = !!(wc & 0x8000), nw = wc & 0x7fff, rc = vd.getUint16(o + 4); const w = long ? 4 : 2, b = long ? 2 : 1; const rowLen = nw * w + (rc - nw) * b; let p = o + 6 + rc * 2 + inner * rowLen, d = 0;
    for (let k = 0; k < rc; k++) { let v; if (k < nw) { v = long ? vd.getInt32(p) : vd.getInt16(p); p += w; } else { v = long ? vd.getInt16(p) : vd.getInt8(p); p += b; } d += v * regions[vd.getUint16(o + 6 + k * 2)]; } return d; };
  const dev = (base, off) => { if (!off) return 0; const o = base + off; if (P.getUint16(o + 4) !== 0x8000) return 0; return delta(P.getUint16(o), P.getUint16(o + 2)); };
  const vSize = f => { let n = 0; for (let i = 0; i < 8; i++) if (f & (1 << i)) n++; return n * 2; };
  // value record at p with format f (base = subtable start for device offsets); adds device deltas into XPla/YPla/XAdv/YAdv and zeroes the offsets
  const fixValue = (p, f, base) => { let o = p; const idx = {}; for (let i = 0; i < 4; i++) if (f & (1 << i)) { idx[i] = o; o += 2; } let dp = o; const dI = {}; for (let i = 4; i < 8; i++) if (f & (1 << i)) { dI[i - 4] = dp; dp += 2; }
    for (const k in dI) { const off = P.getUint16(dI[k]); const d = dev(base, off); if (d && idx[k] !== undefined) P.setInt16(idx[k], Math.round(P.getInt16(idx[k]) + d)); P.setUint16(dI[k], 0); } };
  const fixAnchor = (aBase) => { if (P.getUint16(aBase) !== 3) return; let dx = dev(aBase, P.getUint16(aBase + 6)), dy = dev(aBase, P.getUint16(aBase + 8)); P.setInt16(aBase + 2, Math.round(P.getInt16(aBase + 2) + dx)); P.setInt16(aBase + 4, Math.round(P.getInt16(aBase + 4) + dy)); P.setUint16(aBase + 6, 0); P.setUint16(aBase + 8, 0); };
  const seen = new Set();
  const sub = (st, type) => { if (seen.has(st)) return; seen.add(st);
    if (type === 9) { const t = P.getUint16(st + 2), o = P.getUint32(st + 4); return sub(st + o, t); }
    const fmt = P.getUint16(st);
    if (type === 1) { const vf = P.getUint16(st + 4); if (fmt === 1) fixValue(st + 6, vf, st); else { const n = P.getUint16(st + 6), sz = vSize(vf); for (let i = 0; i < n; i++) fixValue(st + 8 + i * sz, vf, st); } }
    else if (type === 2) { const vf1 = P.getUint16(st + 4), vf2 = P.getUint16(st + 6), s1 = vSize(vf1), s2 = vSize(vf2);
      if (fmt === 1) { const n = P.getUint16(st + 8); for (let i = 0; i < n; i++) { const ps = st + P.getUint16(st + 10 + i * 2), c = P.getUint16(ps); let p = ps + 2; for (let k = 0; k < c; k++) { p += 2; if (vf1) fixValue(p, vf1, ps); p += s1; if (vf2) fixValue(p, vf2, ps); p += s2; } } }
      else { const c1 = P.getUint16(st + 12), c2 = P.getUint16(st + 14); let p = st + 16; for (let i = 0; i < c1 * c2; i++) { if (vf1) fixValue(p, vf1, st); p += s1; if (vf2) fixValue(p, vf2, st); p += s2; } } }
    else if (type === 3) { const n = P.getUint16(st + 4); for (let i = 0; i < n; i++) { for (const k of [2, 4]) { const ao = P.getUint16(st + 6 + i * 4 + (k - 2)); if (ao) fixAnchor(st + ao); } } }
    else if (type === 4 || type === 6) { const mc = P.getUint16(st + 6), ma = st + P.getUint16(st + 8), ba = st + P.getUint16(st + 10);
      const mn = P.getUint16(ma); for (let i = 0; i < mn; i++) { const ao = P.getUint16(ma + 2 + i * 4 + 2); if (ao) fixAnchor(ma + ao); }
      const bn = P.getUint16(ba); for (let i = 0; i < bn; i++) for (let k = 0; k < mc; k++) { const ao = P.getUint16(ba + 2 + (i * mc + k) * 2); if (ao) fixAnchor(ba + ao); } } };
  const ll = P.getUint16(8); const nL = P.getUint16(ll);
  for (let i = 0; i < nL; i++) { const lo = ll + P.getUint16(ll + 2 + i * 2), type = P.getUint16(lo), nS = P.getUint16(lo + 4); for (let k = 0; k < nS; k++) sub(lo + P.getUint16(lo + 6 + k * 2), type); }
  return gp;
}
export function instanceTTF(src, loc, names = {}) {
  const TM = names.timing, _t = () => performance.now(), _t0 = _t();
  const buf = src instanceof Uint8Array ? src : new Uint8Array(src), dv = rd(buf);
  const T = {}; const nt = dv.getUint16(4);
  for (let i = 0; i < nt; i++) { const o = 12 + i * 16, tag = String.fromCharCode(buf[o], buf[o + 1], buf[o + 2], buf[o + 3]); T[tag] = { o: dv.getUint32(o + 8), l: dv.getUint32(o + 12) }; }
  const tb = t => buf.subarray(T[t].o, T[t].o + T[t].l), tv = t => rd(tb(t));
  const head = tv('head'), maxp = tv('maxp'), hhea = tv('hhea');
  const upem = head.getUint16(18), locFmt = head.getInt16(50), nG = maxp.getUint16(4), nHM = hhea.getUint16(34);
  // axes and normalized coordinates
  const fv = tv('fvar'), axOff = fv.getUint16(4), nAx = fv.getUint16(8), axSz = fv.getUint16(10), axes = [];
  const tg = (d, o) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));
  for (let i = 0; i < nAx; i++) { const o = axOff + i * axSz; axes.push({ tag: tg(fv, o), min: fx(fv.getInt32(o + 4)), def: fx(fv.getInt32(o + 8)), max: fx(fv.getInt32(o + 12)) }); }
  let norm = axes.map(a => { const v = Math.min(a.max, Math.max(a.min, loc[a.tag] ?? a.def)); return v < a.def ? -(a.def - v) / (a.def - a.min) : v > a.def ? (v - a.def) / (a.max - a.def) : 0; });
  if (T.avar) { const av = tv("avar"); let o = 8; norm = norm.map(n => { const cnt = av.getUint16(o); o += 2; const seg = []; for (let k = 0; k < cnt; k++) { seg.push([f2(av.getInt16(o)), f2(av.getInt16(o + 2))]); o += 4; }
    if (cnt < 3) return n; for (let k = 1; k < seg.length; k++) { const [a, b] = seg[k - 1], [c, d] = seg[k]; if (n === c) return d; if (n < c) return a === c ? b : b + (n - a) * (d - b) / (c - a); } return n; }); }
  // hmtx
  const hm = tv('hmtx'), adv = new Array(nG), lsb = new Array(nG);
  for (let g = 0; g < nG; g++) { if (g < nHM) { adv[g] = hm.getUint16(g * 4); lsb[g] = hm.getInt16(g * 4 + 2); } else { adv[g] = adv[nHM - 1]; lsb[g] = hm.getInt16(nHM * 4 + (g - nHM) * 2); } }
  // loca / glyf
  const lo = tv('loca'), glyf = tb('glyf'), gdv = rd(glyf), gOff = g => locFmt ? lo.getUint32(g * 4) : lo.getUint16(g * 2) * 2;
  // gvar
  const gv = tv('gvar'), gvb = tb('gvar'), gAx = gv.getUint16(4), nShared = gv.getUint16(6), shOff = gv.getUint32(8), gCount = gv.getUint16(12), gFlags = gv.getUint16(14), gdOff = gv.getUint32(16);
  const shared = []; for (let i = 0; i < nShared; i++) { const t = []; for (let a = 0; a < gAx; a++) t.push(f2(gv.getInt16(shOff + (i * gAx + a) * 2))); shared.push(t); }
  const gvOffs = g => (gFlags & 1) ? gv.getUint32(20 + g * 4) : gv.getUint16(20 + g * 2) * 2;
  function packedPoints(b, o) { let n = b[o++]; if (n & 0x80) n = ((n & 0x7f) << 8) | b[o++]; if (n === 0) return [null, o]; const pts = []; let last = 0; while (pts.length < n) { const c = b[o++], run = (c & 0x7f) + 1, w = c & 0x80; for (let k = 0; k < run; k++) { let v; if (w) { v = (b[o] << 8) | b[o + 1]; o += 2 } else v = b[o++]; last += v; pts.push(last); } } return [pts, o]; }
  function packedDeltas(b, o, n) { const out = []; while (out.length < n) { const c = b[o++], run = (c & 0x3f) + 1; if (c & 0x80) { for (let k = 0; k < run; k++) out.push(0); } else if (c & 0x40) { for (let k = 0; k < run; k++) { out.push(((b[o] << 24) >> 16) | b[o + 1]); o += 2; } } else { for (let k = 0; k < run; k++) out.push((b[o++] << 24) >> 24); } } return [out.slice(0, n), o]; }
  function scalar(peak, start, end) { let s = 1; for (let a = 0; a < gAx; a++) { const p = peak[a], v = norm[a]; if (p === 0) continue; const lo = start ? start[a] : Math.min(p, 0), hi = end ? end[a] : Math.max(p, 0); if (lo > p || p > hi) continue; if (v === p) continue; if (v <= lo || hi <= v) return 0; s *= v < p ? (v - lo) / (p - lo) : (v - hi) / (p - hi); } return s; }
  function iup(orig, d, ends) { const n = orig.length, out = new Array(n).fill(0); let st = 0; for (const e of ends) { const idx = []; for (let i = st; i <= e; i++) idx.push(i); const refs = idx.filter(i => d[i] != null); if (refs.length === 1) { for (const i of idx) out[i] = d[refs[0]]; } else if (refs.length > 1) {
      for (const r of refs) out[r] = d[r];
      for (let k = 0; k < refs.length; k++) { const a = refs[k], b = refs[(k + 1) % refs.length]; let i = a + 1; const seq = []; while (true) { if (i > e) i = st; if (i === b) break; seq.push(i); i++; if (seq.length > idx.length) break; }
        let c1 = orig[a], c2 = orig[b], d1 = d[a], d2 = d[b]; let lo = c1, dl = d1, hi = c2, dh = d2; if (lo > hi) { [lo, hi] = [hi, lo]; [dl, dh] = [dh, dl]; }
        for (const p of seq) { const c = orig[p]; if (lo === hi) out[p] = dl === dh ? dl : 0; else if (c <= lo) out[p] = dl; else if (c >= hi) out[p] = dh; else out[p] = dl + (c - lo) * (dh - dl) / (hi - lo); } } }
      st = e + 1; } return out; }
  const shapedCache = new Map(), rawCache = new Map();
  // Optional shaping for looks the font has no axis for: { sx width scale, contrast (0 = the font's own, up to 1 = hairline horizontals, below 0 = heavier ones), slant in degrees, track in em }.
  // Stroke thickness is held while the width changes (black letters give up a little when narrowed, or their insides would close), by moving each outline point along its corner normal (the idea of FreeType's FT_Outline_EmboldenXY).
  let shp = null; const wish = names.shape;
  if (wish && (wish.sx !== 1 || wish.contrast || wish.slant || wish.track)) { const st = stemsOf(glyph(glyphOf(72)));
    const sx = wish.sx || 1, up = upem / 1000, bar = Math.max(Math.min(st.h, 16 * up), Math.min(st.v * 1.6, st.h * (1 - Math.min(0.58, wish.contrast || 0)))), stem = Math.min(st.v, Math.max(st.v * sx, st.w * sx * 0.27)), ey = wish.contrast ? (bar - st.h) / 2 : 0;
    shp = { sx, ex: (stem - st.v * sx) / 2, ey, ky: st.cap / (st.cap + 2 * ey), t: Math.tan((wish.slant || 0) * Math.PI / 180), track: Math.round((wish.track || 0) * upem) }; }
  function glyphOf(cp) { const cm = tv('cmap'), n = cm.getUint16(2); for (let i = 0; i < n; i++) { const o = cm.getUint32(4 + i * 8 + 4); if (cm.getUint16(o) !== 4) continue; const sc = cm.getUint16(o + 6) / 2; for (let k = 0; k < sc; k++) { const e = cm.getUint16(o + 14 + k * 2); if (cp > e) continue; const so = o + 16 + sc * 2 + k * 2, s = cm.getUint16(so); if (cp < s) return 0; const d = cm.getUint16(so + sc * 2), ro = so + sc * 4, r = cm.getUint16(ro); return r ? (cm.getUint16(ro + r + (cp - s) * 2) + d) & 65535 : (cp + d) & 65535; } } return 0; }
  // Upright and bar thickness and height of the capital H, read from its outline.
  function stemsOf(G) { const cross = (P, Q, at) => { const out = []; let st = 0; for (const e of G.ends) { for (let i = st; i <= e; i++) { const j = i === e ? st : i + 1; if ((P[i] <= at) !== (P[j] <= at)) out.push(Q[i] + (at - P[i]) * (Q[j] - Q[i]) / (P[j] - P[i])); } st = e + 1; } return out.sort((a, b) => a - b); };
    const [x0, y0, x1, y1] = G.bbox, h = cross(G.ys, G.xs, y0 + (y1 - y0) * 0.27), v = cross(G.xs, G.ys, (x0 + x1) / 2); return { v: h.length > 1 ? h[1] - h[0] : upem * 0.09, h: v.length > 1 ? v[1] - v[0] : upem * 0.08, cap: y1, w: x1 - x0 }; }
  function reshape(xs, ys, ends) { const { sx, ex, ey, ky, t } = shp, X = xs.map(x => x * sx), nx = X.slice(), ny = ys.slice(); let st = 0, area = 0;
    for (const e of ends) { for (let i = st, j = e; i <= e; j = i++) area += X[j] * ys[i] - X[i] * ys[j]; st = e + 1; } const side = area > 0 ? -1 : 1; st = 0;
    if (ex || ey) for (const e of ends) { const n = e - st + 1; if (n > 2) for (let i = st; i <= e; i++) {
      let a = i, b = i, ax, ay, bx, by, la = 0, lb = 0, k = 0; do { a = a === st ? e : a - 1; ax = X[i] - X[a]; ay = ys[i] - ys[a]; la = Math.hypot(ax, ay); } while (!la && ++k < n); k = 0; do { b = b === e ? st : b + 1; bx = X[b] - X[i]; by = ys[b] - ys[i]; lb = Math.hypot(bx, by); } while (!lb && ++k < n);
      if (!la || !lb) continue; ax /= la; ay /= la; bx /= lb; by /= lb; const d = 1 + ax * bx + ay * by; if (d < 0.0625) continue; // side: which way the outside lies; a few glyphs run the other way round
      const m = Math.min(1 / d, 1.6), q = Math.abs(ax * by - ay * bx), lim = Math.min(la, lb), cut = s => Math.abs(s) * q <= lim * d ? s : Math.sign(s) * lim * d / q;
      nx[i] -= side * (ay + by) * m * cut(ex); ny[i] += side * (ax + bx) * m * cut(ey); } st = e + 1; }
    for (let i = 0; i < nx.length; i++) { ny[i] = (ny[i] + ey) * ky; nx[i] += ny[i] * t; } return [nx, ny]; }
  // Parts that a glyph flips, turns or shrinks cannot be reshaped one by one, so such glyphs are drawn out in full first.
  function flatten(G, xs, ys) { const F = { xs: [], ys: [], on: [], ends: [] }; G.comp.forEach((c, i) => { let s = glyph(c.gi, true); if (s.comp) s = flatten(s, s.xs, s.ys); const T = c.tr || [1, 0, 0, 1], flip = T[0] * T[3] - T[1] * T[2] < 0; let st = 0;
      for (const e of s.ends) { const ids = []; for (let k = st; k <= e; k++) ids.push(k); if (flip) ids.reverse(); for (const k of ids) { F.xs.push(s.xs[k] * T[0] + s.ys[k] * T[2] + xs[i]); F.ys.push(s.xs[k] * T[1] + s.ys[k] * T[3] + ys[i]); F.on.push(s.on[k]); } F.ends.push(F.xs.length - 1); st = e + 1; } }); return F; }
  function glyph(g, raw = !shp) {
    const cache = raw ? rawCache : shapedCache; if (cache.has(g)) return cache.get(g);
    const o0 = gOff(g), o1 = gOff(g + 1); let G;
    if (o1 === o0) G = { empty: true, xs: [], ys: [], ends: [] }; else {
      const nC = gdv.getInt16(o0); let p = o0 + 10;
      if (nC >= 0) { const ends = []; for (let i = 0; i < nC; i++) { ends.push(gdv.getUint16(p)); p += 2; } const nP = nC ? ends[nC - 1] + 1 : 0; const il = gdv.getUint16(p); p += 2 + il; const flags = []; while (flags.length < nP) { const f = glyf[p++]; flags.push(f); if (f & 8) { let r = glyf[p++]; while (r--) flags.push(f); } }
        const xs = [], ys = []; let v = 0; for (let i = 0; i < nP; i++) { const f = flags[i]; if (f & 2) { const d = glyf[p++]; v += (f & 16) ? d : -d; } else if (!(f & 16)) { v += gdv.getInt16(p); p += 2; } xs.push(v); } v = 0; for (let i = 0; i < nP; i++) { const f = flags[i]; if (f & 4) { const d = glyf[p++]; v += (f & 32) ? d : -d; } else if (!(f & 32)) { v += gdv.getInt16(p); p += 2; } ys.push(v); }
        G = { xs, ys, on: flags.map(f => f & 1), ends, bbox0: [gdv.getInt16(o0 + 2), gdv.getInt16(o0 + 4), gdv.getInt16(o0 + 6), gdv.getInt16(o0 + 8)] };
      } else { const comps = []; let more = true; while (more) { const fl = gdv.getUint16(p), gi = gdv.getUint16(p + 2); p += 4; let a1, a2; if (fl & 1) { a1 = fl & 2 ? gdv.getInt16(p) : gdv.getUint16(p); a2 = fl & 2 ? gdv.getInt16(p + 2) : gdv.getUint16(p + 2); p += 4; } else { a1 = fl & 2 ? gdv.getInt8(p) : glyf[p]; a2 = fl & 2 ? gdv.getInt8(p + 1) : glyf[p + 1]; p += 2; }
          let tr = null; if (fl & 8) { tr = [gdv.getInt16(p) / 16384, 0, 0, gdv.getInt16(p) / 16384]; p += 2; } else if (fl & 0x40) { tr = [gdv.getInt16(p) / 16384, 0, 0, gdv.getInt16(p + 2) / 16384]; p += 4; } else if (fl & 0x80) { tr = [gdv.getInt16(p) / 16384, gdv.getInt16(p + 2) / 16384, gdv.getInt16(p + 4) / 16384, gdv.getInt16(p + 6) / 16384]; p += 8; }
          comps.push({ fl: fl & ~0x20 & ~0x100, gi, a1, a2, tr, raw: tr ? [gdv.getInt16(p - (fl & 8 ? 2 : fl & 0x40 ? 4 : 8))] : null }); more = !!(fl & 0x20); }
        G = { comp: comps, xs: comps.map(c => c.a1), ys: comps.map(c => c.a2), ends: [], bbox0: [gdv.getInt16(o0 + 2), gdv.getInt16(o0 + 4), gdv.getInt16(o0 + 6), gdv.getInt16(o0 + 8)] }; }
    }
    // phantom points and deltas
    const n = G.xs.length; const xmin0 = G.empty ? 0 : G.bbox0[0], pp1 = xmin0 - lsb[g], pp2 = pp1 + adv[g];
    const ox = [...G.xs, pp1, pp2, 0, 0], oy = [...G.ys, 0, 0, 0, 0]; const dx = new Array(n + 4).fill(0), dy = new Array(n + 4).fill(0);
    const gs = gvOffs(g), ge = gvOffs(g + 1);
    if (ge > gs) { const base = gdOff + gs, cnt = gv.getUint16(base), hasShared = !!(cnt & 0x8000), nT = cnt & 0x0fff; let dOff = base + gv.getUint16(base + 2), hp = base + 4;
      let sharedPts = null; if (hasShared) { const [pts, no] = packedPoints(gvb, dOff); sharedPts = pts; dOff = no; }
      for (let t = 0; t < nT; t++) { const size = gv.getUint16(hp), ti = gv.getUint16(hp + 2); hp += 4; let peak, start = null, end = null;
        if (ti & 0x8000) { peak = []; for (let a = 0; a < gAx; a++) { peak.push(f2(gv.getInt16(hp))); hp += 2; } } else peak = shared[ti & 0x0fff];
        if (ti & 0x4000) { start = []; end = []; for (let a = 0; a < gAx; a++) { start.push(f2(gv.getInt16(hp))); hp += 2; } for (let a = 0; a < gAx; a++) { end.push(f2(gv.getInt16(hp))); hp += 2; } }
        let q = dOff; const s = scalar(peak, start, end); let pts = sharedPts;
        if (ti & 0x2000) { const [pp, no] = packedPoints(gvb, q); pts = pp; q = no; }
        if (s !== 0) { const np = pts ? pts.length : n + 4; const [ddx, q2] = packedDeltas(gvb, q, np); const [ddy] = packedDeltas(gvb, q2, np);
          const tx = new Array(n + 4).fill(null), ty = new Array(n + 4).fill(null); for (let k = 0; k < np; k++) { const pi = pts ? pts[k] : k; if (pi < n + 4) { tx[pi] = ddx[k]; ty[pi] = ddy[k]; } }
          let ix, iy; if (G.ends.length) { const m = G.ends[G.ends.length - 1] + 1; ix = iup(ox.slice(0, m), tx.slice(0, m), G.ends); iy = iup(oy.slice(0, m), ty.slice(0, m), G.ends); for (let i = 0; i < m; i++) { dx[i] += ix[i] * s; dy[i] += iy[i] * s; } } else { for (let i = 0; i < n; i++) { dx[i] += (tx[i] ?? 0) * s; dy[i] += (ty[i] ?? 0) * s; } }
          for (let i = n; i < n + 4; i++) { dx[i] += (tx[i] ?? 0) * s; dy[i] += (ty[i] ?? 0) * s; } }
        dOff += size; } }
    const R = v => Math.floor(v + 0.5);
    let xs = G.xs.map((v, i) => R(v + dx[i])), ys = G.ys.map((v, i) => R(v + dy[i])), np1 = pp1 + dx[n], np2 = pp2 + dx[n + 1];
    if (!raw) { if (G.comp && G.comp.some(c => c.tr)) { const F = flatten(G, xs, ys); G = { xs: F.xs, ys: F.ys, on: F.on, ends: F.ends }; xs = F.xs; ys = F.ys; }
      if (G.comp) { ys = ys.map(y => y * shp.ky); xs = xs.map((x, i) => R(x * shp.sx + ys[i] * shp.t)); ys = ys.map(R); } else if (!G.empty) { const s = reshape(xs, ys, G.ends); xs = s[0].map(R); ys = s[1].map(R); }
      const w = np2 - np1; np1 *= shp.sx; np2 = np1 + w * shp.sx + (w > 0 ? shp.track : 0); }
    const out = { ...G, xs, ys, advN: R(np2 - np1), pp1N: np1 };
    if (!G.empty && !G.comp) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < xs.length; i++) { const x = xs[i], y = ys[i]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } out.bbox = [x0, y0, x1, y1]; }
    else if (G.comp) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; G.comp.forEach((cp, i) => { const sg = glyph(cp.gi, raw); if (sg.bbox) { const T = cp.tr || [1, 0, 0, 1]; for (const [x, y] of [[sg.bbox[0], sg.bbox[1]], [sg.bbox[2], sg.bbox[1]], [sg.bbox[0], sg.bbox[3]], [sg.bbox[2], sg.bbox[3]]]) { const X = x * T[0] + y * T[2] + xs[i], Y = x * T[1] + y * T[3] + ys[i]; a = Math.min(a, X); b = Math.min(b, Y); c = Math.max(c, X); d = Math.max(d, Y); } } }); out.bbox = a > 1e8 ? [0, 0, 0, 0] : [R(a), R(b), R(c), R(d)]; }
    out.lsbN = out.bbox ? R(out.bbox[0] - np1) : 0; cache.set(g, out); return out; }
  if (TM) TM.setup = _t() - _t0;
  // serialize glyphs
  const parts = [], offs = [0]; let total = 0; const W = (n) => { const a = new Uint8Array(n); return a; };
  const bb = [1e9, 1e9, -1e9, -1e9], advs = [], lsbs = [];
  for (let g = 0; g < nG; g++) { const G = glyph(g); advs.push(G.advN); lsbs.push(G.lsbN); let bytes = new Uint8Array(0);
    if (!G.empty) { const bx = G.bbox; bb[0] = Math.min(bb[0], bx[0]); bb[1] = Math.min(bb[1], bx[1]); bb[2] = Math.max(bb[2], bx[2]); bb[3] = Math.max(bb[3], bx[3]);
      const a = []; const p16 = v => a.push((v >> 8) & 255, v & 255);
      if (G.comp) { p16(-1); bx.forEach(p16); G.comp.forEach((c, i) => { const last = i === G.comp.length - 1; let fl = c.fl; const x = G.xs[i], y = G.ys[i]; const isWords = !(x >= -128 && x < 128 && y >= -128 && y < 128); fl = (fl & ~1) | (isWords ? 1 : 0) | (last ? 0 : 0x20); p16(fl); p16(c.gi); if (isWords) { p16(x); p16(y); } else a.push(x & 255, y & 255);
          if (c.tr) { if (c.fl & 8) p16(Math.round(c.tr[0] * 16384)); else if (c.fl & 0x40) { p16(Math.round(c.tr[0] * 16384)); p16(Math.round(c.tr[3] * 16384)); } else { c.tr.forEach(v => p16(Math.round(v * 16384))); } } }); }
      else { p16(G.ends.length); bx.forEach(p16); G.ends.forEach(p16); p16(0); const fl = [], xb = [], yb = []; let px = 0, py = 0;
        G.xs.forEach((x, i) => { let f = G.on[i] ? 1 : 0; const dX = x - px, dY = G.ys[i] - py; px = x; py = G.ys[i];
          if (dX === 0) f |= 16; else if (Math.abs(dX) < 256) { f |= 2 | (dX > 0 ? 16 : 0); xb.push(Math.abs(dX)); } else { xb.push((dX >> 8) & 255, dX & 255); }
          if (dY === 0) f |= 32; else if (Math.abs(dY) < 256) { f |= 4 | (dY > 0 ? 32 : 0); yb.push(Math.abs(dY)); } else { yb.push((dY >> 8) & 255, dY & 255); } fl.push(f); });
        for (let i = 0; i < fl.length;) { let r = 0; while (i + r + 1 < fl.length && fl[i + r + 1] === fl[i] && r < 255) r++; if (r > 0) { a.push(fl[i] | 8, r); } else a.push(fl[i]); i += r + 1; }
        for (let i = 0; i < xb.length; i++) a.push(xb[i]); for (let i = 0; i < yb.length; i++) a.push(yb[i]); }
      while (a.length % 4) a.push(0); bytes = Uint8Array.from(a); }
    parts.push(bytes); total += bytes.length; offs.push(total); }
  if (TM) TM.glyphs = _t() - _t0 - TM.setup;
  const glyfN = new Uint8Array(total); let po = 0; for (const p of parts) { glyfN.set(p, po); po += p.length; }
  const locaN = new Uint8Array((nG + 1) * 4), lov = rd(locaN); offs.forEach((v, i) => lov.setUint32(i * 4, v));
  const hmN = new Uint8Array(nG * 4), hmv = rd(hmN); for (let g = 0; g < nG; g++) { hmv.setUint16(g * 4, advs[g]); hmv.setInt16(g * 4 + 2, lsbs[g]); }
  // head, hhea, OS/2, name
  const headN = tb('head').slice(), hdv = rd(headN); hdv.setUint32(8, 0); hdv.setInt16(36, bb[0]); hdv.setInt16(38, bb[1]); hdv.setInt16(40, bb[2]); hdv.setInt16(42, bb[3]); hdv.setInt16(50, 1);
  const wght = Math.round(loc.wght ?? 400), italic = !!names.italic || /Italic|Oblique/.test(names.style || ''), bold = /\bBold\b/.test(names.style || ''); /* round 26: bold bit follows the style name, not the weight number */ let mac = hdv.getUint16(44) & ~3; if (bold) mac |= 1; if (italic) mac |= 2; hdv.setUint16(44, mac);
  const hheaN = tb('hhea').slice(), hhv = rd(hheaN); hhv.setUint16(34, nG); let mxa = 0; for (let g = 0; g < nG; g++) if (advs[g] > mxa) mxa = advs[g]; hhv.setUint16(10, mxa); let minL = 1e9, minR = 1e9, maxE = -1e9; for (let g = 0; g < nG; g++) { const G = glyph(g); if (!G.empty) { minL = Math.min(minL, G.lsbN); const rsb = advs[g] - (G.lsbN + G.bbox[2] - G.bbox[0]); minR = Math.min(minR, rsb); maxE = Math.max(maxE, G.lsbN + G.bbox[2] - G.bbox[0]); } } hhv.setInt16(12, minL); hhv.setInt16(14, minR); hhv.setInt16(16, maxE);
  const os2N = tb('OS/2').slice(), ov = rd(os2N); ov.setUint16(4, Math.max(1, Math.min(1000, wght))); const wd = (loc.wdth ?? 100) * (shp ? shp.sx : 1); ov.setUint16(6, wd < 56 ? 1 : wd < 69 ? 2 : wd < 81 ? 3 : wd < 94 ? 4 : wd < 106 ? 5 : wd < 119 ? 6 : wd < 144 ? 7 : wd < 175 ? 8 : 9);
  let fs = ov.getUint16(62) & ~(1 | 32 | 64); fs |= (italic ? 1 : 0) | (bold ? 32 : 0) | (!italic && !bold ? 64 : 0); ov.setUint16(62, fs);
  // name table
  const nm = tb('name'), nv = rd(nm), nrec = nv.getUint16(2), strOff = nv.getUint16(4), recs = [];
  for (let i = 0; i < nrec; i++) { const o = 6 + i * 12; recs.push({ pid: nv.getUint16(o), eid: nv.getUint16(o + 2), lid: nv.getUint16(o + 4), id: nv.getUint16(o + 6), len: nv.getUint16(o + 8), off: nv.getUint16(o + 10) }); }
  const dec = r => { const b = nm.subarray(strOff + r.off, strOff + r.off + r.len); if (r.pid === 1) return String.fromCharCode(...b); let s = ''; for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode((b[i] << 8) | b[i + 1]); return s; };
  const family = names.family || 'Instance', style = names.style || 'Regular', full = family + ' ' + style, ps = (family + '-' + style).replace(/[^A-Za-z0-9-]/g, '');
  const NEW = { 1: family, 2: 'Regular', 3: ps + ';instanced', 4: full, 6: ps }; const drop = new Set([16, 17, 21, 22, 25]);
  const outRecs = []; for (const r of recs) { if (drop.has(r.id)) continue; const s = NEW[r.id] !== undefined ? NEW[r.id] : dec(r); outRecs.push({ ...r, s }); }
  const enc = r => { if (r.pid === 1) return Uint8Array.from([...r.s].map(c => c.charCodeAt(0) & 255)); const o = new Uint8Array(r.s.length * 2); for (let i = 0; i < r.s.length; i++) { o[i * 2] = r.s.charCodeAt(i) >> 8; o[i * 2 + 1] = r.s.charCodeAt(i) & 255; } return o; };
  if (style !== 'Regular') { for (const r of outRecs) if (r.id === 2) r.s = /Bold|Italic/.test(style) ? style.replace(/^(?!Bold|Italic).*/, 'Regular') : 'Regular'; const t16 = [...new Set(outRecs.filter(r => r.id === 1).map(r => r.pid + ',' + r.eid + ',' + r.lid))]; for (const k of t16) { const [pid, eid, lid] = k.split(',').map(Number); outRecs.push({ pid, eid, lid, id: 16, s: family }, { pid, eid, lid, id: 17, s: style }); } }
  outRecs.sort((a, b) => a.pid - b.pid || a.eid - b.eid || a.lid - b.lid || a.id - b.id);
  const sb = outRecs.map(enc), sl = sb.reduce((a, b) => a + b.length, 0), nmN = new Uint8Array(6 + outRecs.length * 12 + sl), nw = rd(nmN); nw.setUint16(2, outRecs.length); nw.setUint16(4, 6 + outRecs.length * 12); let so = 0; outRecs.forEach((r, i) => { const o = 6 + i * 12; nw.setUint16(o, r.pid); nw.setUint16(o + 2, r.eid); nw.setUint16(o + 4, r.lid); nw.setUint16(o + 6, r.id); nw.setUint16(o + 8, sb[i].length); nw.setUint16(o + 10, so); nmN.set(sb[i], 6 + outRecs.length * 12 + so); so += sb[i].length; });
  // assemble
  const keep = Object.keys(T).filter(t => !['fvar', 'avar', 'gvar', 'HVAR', 'MVAR', 'STAT', 'cvar', 'VVAR'].includes(t)); const tabs = {};
  for (const t of keep) tabs[t] = tb(t); if (T.GPOS && T.GDEF) { try { tabs.GPOS = resolveGPOS(tb('GPOS'), tb('GDEF'), norm, (pk, st, en) => scalar(pk, st, en)); } catch (e) { if (names.timing) names.timing.gposError = String(e); } } tabs.glyf = glyfN; tabs.loca = locaN; tabs.hmtx = hmN; tabs.head = headN; tabs.hhea = hheaN; tabs['OS/2'] = os2N; tabs.name = nmN;
  const tags = Object.keys(tabs).sort(); const hdrLen = 12 + tags.length * 16; let size = hdrLen; for (const t of tags) size += (tabs[t].length + 3) & ~3; const outB = new Uint8Array(size), ow = rd(outB);
  ow.setUint32(0, 0x00010000); ow.setUint16(4, tags.length); let es = 1, lg = 0; while (es * 2 <= tags.length) { es *= 2; lg++; } ow.setUint16(6, es * 16); ow.setUint16(8, lg); ow.setUint16(10, tags.length * 16 - es * 16);
  const sum = (b) => { let s = 0; const v = rd(b), n = b.length & ~3; for (let i = 0; i < n; i += 4) s = (s + v.getUint32(i)) >>> 0; const rem = b.length - n; if (rem) { let w = 0; for (let k = 0; k < 4; k++) w = (w << 8) | (k < rem ? b[n + k] : 0); s = (s + (w >>> 0)) >>> 0; } return s; };
  let cur = hdrLen, headOff = 0; tags.forEach((t, i) => { const b = tabs[t], o = 12 + i * 16; for (let k = 0; k < 4; k++) outB[o + k] = t.charCodeAt(k); ow.setUint32(o + 4, sum(b)); ow.setUint32(o + 8, cur); ow.setUint32(o + 12, b.length); outB.set(b, cur); if (t === 'head') headOff = cur; cur += (b.length + 3) & ~3; });
  ow.setUint32(headOff + 8, (0xB1B0AFBA - sum(outB)) >>> 0); if (TM) TM.total = _t() - _t0; return outB;
}
