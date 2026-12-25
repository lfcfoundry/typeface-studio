// understand(): reads a plain request the way a helper would. No model runs here: a word table, spelling repair and grammar rules.
// The engine (Words, understand) knows nothing about fonts; everything about fonts is in SCHEMA at the bottom.
const VOWEL = 'aeiouy', ALIKE = ['ck', 'fp', 'cs', 'sz', 'gj', 'fv', 'ks', 'qk', 'iy', 'mn', 'td', 'bp'];
const alike = (a, b) => ALIKE.some(p => p.includes(a) && p.includes(b));
// how far a typed word is from a real one; people drop and swap vowels, double letters and trade neighbors far more often than other letters
const CLS = new Uint8Array(128 * 128); // 0 same, 5 easy to mix up, 10 plain wrong (in tenths)
for (let a = 97; a < 123; a++) for (let b = 97; b < 123; b++) { const x = String.fromCharCode(a), y = String.fromCharCode(b); CLS[a * 128 + b] = a === b ? 0 : (VOWEL.includes(x) && VOWEL.includes(y)) || alike(x, y) ? 5 : 10; }
const SOFT = new Uint8Array(128); for (const c of VOWEL + 'h') SOFT[c.charCodeAt(0)] = 1;
let R0 = new Float64Array(64), R1 = new Float64Array(64), R2 = new Float64Array(64); const GA = new Float64Array(64), GB = new Float64Array(64), CA = new Uint8Array(64), CB = new Uint8Array(64);
const load = (w, C, G) => { const n = Math.min(w.length, 60); for (let i = 0; i < n; i++) C[i] = w.charCodeAt(i) & 127; C[n] = 0; for (let i = 0; i < n; i++) G[i] = (i && C[i] === C[i - 1]) || C[i] === C[i + 1] ? 0.35 : SOFT[C[i]] ? 0.65 : 1; return n; };
export function typoCost(a, b, max, loaded) {
  const n = loaded || load(a, CA, GA), m = load(b, CB, GB); let p2 = R0, p = R1, c = R2; p[0] = 0;
  for (let j = 1; j <= m; j++) p[j] = p[j - 1] + GB[j - 1];
  for (let i = 1; i <= n; i++) { const x = CA[i - 1], ga = GA[i - 1]; let low = c[0] = p[0] + ga;
    for (let j = 1; j <= m; j++) { const y = CB[j - 1]; let v = p[j - 1] + CLS[x * 128 + y] / 10, t = p[j] + ga; if (t < v) v = t; t = c[j - 1] + GB[j - 1]; if (t < v) v = t;
      if (i > 1 && j > 1 && x === CB[j - 2] && y === CA[i - 2] && x !== y) { t = p2[j - 2] + 0.55; if (t < v) v = t; } c[j] = v; if (v < low) low = v; }
    if (low > max) return 99; const t = p2; p2 = p; p = c; c = t; }
  return p[m] + (CA[0] === CB[0] ? 0 : 0.5);
}
const letters = w => { let b = 0; for (let i = 0; i < w.length; i++) b |= 1 << (w.charCodeAt(i) - 97 & 31); return b; };
const bits = x => { x -= x >>> 1 & 0x55555555; x = (x & 0x33333333) + (x >>> 2 & 0x33333333); return Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24; };
export class Words {
  constructor(data, known = []) { for (const _ of this.fill(data, known)); }
  // the same work in slices of a few milliseconds, so a page never stutters while the table loads
  static async load(data, known, pause = () => new Promise(r => setTimeout(r, 0))) { const w = Object.create(Words.prototype); let t = performance.now(); for (const _ of w.fill(data, known)) if (performance.now() - t > 5) { await pause(); t = performance.now(); } return w; }
  *fill(data, known) {
    this.empty = !!data.empty; this.map = new Map(); this.phrases = new Map(); this.list = []; this.seen = new Map(); this.carrier = new Set(data.carrier); this.mood = new Set(data.mood); this.remedy = new Set(data.remedy);
    let prev = '', at = 0, va = 0; const W = data.words, V = data.vals;
    for (let i = 0; at < W.length; i++) { let e = W.indexOf(' ', at); if (e < 0) e = W.length; let ve = V.indexOf(',', va); if (ve < 0) ve = V.length; prev = prev.slice(0, parseInt(W[at], 36)) + W.slice(at + 1, e); this.map.set(prev, { r: +data.ranks[i], v: V.slice(va, ve) }); at = e + 1; va = ve + 1; if (i % 500 === 499) yield; }
    for (const p in data.phrases) if (p.includes(' ')) this.phrases.set(p, data.phrases[p]); else this.map.set(p, { r: 7, v: data.phrases[p] });
    for (const w of known) { const e = this.map.get(w); if (e) e.k = 1; else this.map.set(w, { r: 6, v: '', k: 1 }); }
    let n = 0; for (const [w, e] of this.map) { if (w.length > 2 && /^[a-z]+$/.test(w)) (this.list[w.length] ||= []).push([w, letters(w), e, w.charCodeAt(0)]); if (++n % 500 === 0) yield; }
  }
  stems(w) { const o = [w]; const a = (re, to) => { if (re.test(w)) o.push(w.replace(re, to)); };
    a(/'s$/, ''); a(/s'$/, 's'); a(/s'$/, ''); a(/s$/, ''); a(/es$/, ''); a(/ies$/, 'y'); a(/ing$/, ''); a(/ing$/, 'e'); a(/([a-z])\1ing$/, '$1'); a(/ed$/, ''); a(/ed$/, 'e'); a(/ier$|iest$|ily$/, 'y'); a(/er$|est$/, ''); a(/er$|est$/, 'e'); a(/([a-z])\1(er|est|ed)$/, '$1'); a(/ly$/, ''); a(/ish$|like$|ness$/, ''); a(/y$/, ''); return o; }
  value(w) { for (const s of this.stems(w)) { const e = this.map.get(s); if (e && e.v) return e.v; if (e && s === w && e.k) return ''; } return ''; }
  phrase(ws) { const t = ws.join(' '); return this.phrases.get(t) || this.phrases.get([...ws.slice(0, -1), this.stems(ws[ws.length - 1])[1] || ''].join(' ')) || ''; }
  known(w) { return this.empty || w.length < 3 || this.stems(w).some((s, i) => { const e = this.map.get(s); return e && (i === 0 || s.length > 2); }); }
  fix(w) { // the nearest real word; words the request can act on are preferred, a made-up name is left alone
    if (this.seen.has(w)) return this.seen.get(w); if (w.length > 40) return null;
    const len = w.length, max = len < 5 ? 1 : len < 7 ? 1.45 : len < 9 ? 2.1 : 2.6, m = letters(w), n = load(w, CA, GA), f0 = CA[0], f1 = CA[1], wide = len < 7 ? 3 : 4; let best = null, bs = 9, bd = 0;
    // same first letter, first two swapped, or an easily mixed-up first letter; nearest lengths first
    for (const L of [len, len + 1, len - 1, len + 2, len - 2, len + 3]) for (const x of this.list[L] || []) { const c0 = x[3]; if (c0 !== f0 && c0 !== f1 && CLS[f0 * 128 + c0] > 5) continue; if (bits(m ^ x[1]) > wide) continue;
      const e = x[2], pull = e.r * 0.07 - (e.k ? 0.55 : e.v ? 0.3 : 0), room = Math.min(max, bs - pull); if (room <= 0) continue; const d = typoCost(w, x[0], room, n); if (d > max) continue; const s = d + pull; if (s < bs) { bs = s; bd = d; best = x; } }
    const r = best && bd <= (best[2].k || best[2].v ? max : Math.min(max, 1.1)) ? best[0] : null; if (this.seen.size > 500) this.seen.clear(); this.seen.set(w, r); return r; }
}
const parse = v => { const o = []; v.replace(/([a-zA-Z])(-?\d)/g, (_, a, n) => o.push([a, n / 10])); return o; };
const NEG = "(?:not|no|never|don't|dont|doesn't|isn't|aren't|wasn't|shouldn't|can't|cannot|won't|wouldn't|without|avoid|hate|dislike|nothing|none|neither|nor|sick of|tired of|can't stand|anything (?:but|except|other than)|everything (?:but|except)|except(?: for)?|instead of|rather than|as opposed to|stop(?: with)?|enough with|minus|skip|zero)";
const LESS = "(?:less|fewer|reduce|reduced|lower|decrease|dial (?:it |that )?(?:back|down)|tone (?:it |that )?down|cut(?: back| down)?(?: on)?|ease (?:off|up)(?: on)?|lose|drop|remove|ditch|kill|delete|get rid of|take (?:off|away|out|down)|strip|trim|hardly any|barely any|hardly|barely|little|minimal|undo|nix|back off|shrink)";
const BREAK = /\b(but|just|only|make|give|use|want|need|keep|go|try|though|please|should|because|so|for)\b/g, HELD = new RegExp("\\b(?:stop|enough|except|anything|everything|nothing|" + NEG.slice(3) + "\\s*$");
const END = s => new RegExp(s + '\\s*$'), DEG = [[/\b(very|really|super|extremely|extra|ultra|so|insanely|crazy|mega|seriously|incredibly|as|way|much|lots|a lot|twice|double|far)\s*(more\s+|less\s+|too\s+)?$/, 1.5], [/\b(slightly|a bit|a little|little bit|a touch|a tad|a hair|just a|somewhat|kind of|kinda|sort of|sorta|bit|fairly|mildly|barely|smidge)\s*(more\s+|less\s+|too\s+|of\s+)?$/, 0.5]];
/** understand(text, words, schema, { follow }) -> { text, fixes, set: {axis:{v, k, kind, because}}, cap, heard, follow, concepts } */
export function understand(raw, words, schema, { follow = false } = {}) {
  let s = String(raw).toLowerCase().replace(/[‘’`]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, ', '); const fixes = [], keep = new Set((String(raw).match(/(?<=[a-z,] )[A-Z][a-z]+/g) || []).map(w => w.toLowerCase()));
  s = s.replace(/[a-z][a-z']*/g, w => { if (w.includes("'") || words.known(w) || schema.names?.has(w)) return w; const f = words.fix(w); if (!f || (keep.has(w) && typoCost(w, f, 3) > 0.7)) return w; fixes.push([w, f]); return f; });
  for (const [a, b] of schema.rewrite || []) s = s.replace(a, b);
  const unwanted = follow && /\b(fix|change|not what i|don't want|don't like|no good)\b/.test(s);
  const set = {}, cap = {}, heard = [], concepts = [], clauses = []; let at = 0; for (const m of s.matchAll(/[^,;.!?]+/g)) clauses.push(m[0]);
  const ev = {}; let excess = false, direct = 0;
  clauses.forEach((c0, ci) => { let c = ' ' + c0.replace(/[^a-z0-9'\- ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' '; const hits = [];
    let mask = c; for (const [re, ax, v, o] of schema.direct) { const g = new RegExp(re.source, 'g'); for (const m of [...mask.matchAll(g)]) { if (!m[0].trim()) continue; const i = m.index, j = i + m[0].length; hits.push({ i, j, t: m[0].trim(), ax, v, o: o || {} }); mask = mask.slice(0, i) + '#'.repeat(j - i) + mask.slice(j); } }
    // concepts: the longest known phrase first, then single words
    const tk = [...mask.matchAll(/[a-z0-9'][a-z0-9'\-]*/g)].map(m => [m[0], m.index]);
    for (let k = 0; k < tk.length;) { let n = 1, v = ''; for (let q = Math.min(6, tk.length - k); q > 1; q--) { const w = tk.slice(k, k + q).flatMap(t => t[0].split('-')); if ((v = words.phrase(w))) { n = q; break; } }
      if (!v) { v = words.value(tk[k][0]); if (!v && tk[k][0].includes('-')) v = words.phrase(tk[k][0].split('-')); }
      if (v) { const l = tk[k + n - 1]; hits.push({ i: tk[k][1], j: l[1] + l[0].length, t: tk.slice(k, k + n).map(t => t[0]).join(' '), con: parse(v), o: words.remedy.has(tk.slice(k, k + n).map(t => t[0]).join(' ')) ? { fixed: 1 } : {} }); } k += n; }
    hits.sort((a, b) => a.i - b.i);
    const old = c.match(schema.old || /$^/) || (follow && (c.match(schema.looks) || (unwanted && !/\b(fix|change)\b/.test(c) && [c, ].map(x => ({ index: 0 }))[0])));
    for (const h of hits) { let pre = c.slice(0, h.i), post = c.slice(h.j); BREAK.lastIndex = 0; let cut = 0; for (const m of pre.matchAll(BREAK)) if (!HELD.test(pre.slice(0, m.index))) cut = m.index + (m[0] === 'but' ? 3 : 0); const near = pre.slice(cut);
      let neg = new RegExp('\\b' + NEG + '\\b').exec(near), less = new RegExp('\\b' + LESS + '\\b(?:\\s+[a-z\']+){0,3}\\s*$').test(near) && !/\ba little\s*(bit)?\s*(more|\w+er)?\s*$/.test(near) && !/\bas little\b/.test(near); // "a little bolder" is not "little"
      if (less && /\b(a|the) little\b/.test(near) && !/\b(less|lose|drop|remove|reduce)\b/.test(near)) less = false;
      if (neg && /\b(instead of|rather than|as opposed to)\b/.test(neg[0]) && near.slice(neg.index).trim().split(' ').length > 5) neg = null;
      const too = (/\b(too|overly)\s+(\w+\s+)?$/.test(pre) && !/\bme too\b/.test(pre)) || /^\s*(is |are |looks? |feels? )?((way|just|a bit|a little|kind of|still) )*too (much|big|strong|intense|obvious|heavy-handed|distracting)\b/.test(post), enough = neg && /^\s*enough\b/.test(post), capped = neg && (too || /\b(that|so|very|overly|super|extra)\s+$/.test(pre));
      const inOld = old && h.i >= old.index && !/\b(like|as)\s*$/.test(pre.slice(0, old.index));
      let k = 1; for (const [re, d] of DEG) if (re.test(pre)) { k = d; break; } if (h.o.k) k *= h.o.k;
      let mode = 'yes'; if (h.o.fixed) mode = 'yes'; else if (enough) mode = 'yes'; else if (capped) mode = 'cap'; else if (too || inOld) { mode = neg ? 'cap' : 'flip'; excess = true; if (too) k = Math.max(k, 1); } else if (less !== !!neg) mode = less ? 'flip' : 'no'; else if (less && neg) mode = 'cap';
      if (h.o.followOnly && !follow) continue;
      if (h.o.need && mode === 'yes' && !/\b(more|extra|add|added|increase|raise|up|bump|higher|greater|with|some|needs?)\b[^,]*$/.test(near)) continue;
      heard.push({ words: h.t, mode, concept: !!h.con });
      if (h.con) { concepts.push(h.t); const carry = words.carrier.has(h.t) || words.carrier.has(words.stems(h.t)[1]), mood = words.mood.has(h.t) || words.stems(h.t).some(x => words.mood.has(x)); const g = (k > 1 ? 1.25 : k < 1 ? 0.6 : 1) * (mode === 'yes' ? 1 : mode === 'flip' ? -0.9 : mode === 'no' ? -0.6 : -0.55);
        for (const [a, v] of h.con) { if (g < 0 && v < 0 && (a === 'm' || a === 'i')) continue; if (g < 0 && (Math.abs(v) < 0.4 || (a === 'f' && v < 0 && v > -0.75))) continue; if (follow && a === 'f' && Math.abs(v) < 0.65) continue; if (g < 0 && mode !== 'flip' && !schema.bool.has(a) && a !== 'c') { if (v) cap[a] ??= Math.sign(v); continue; } (ev[a] ||= []).push([v * g, h.t, carry, mood, g < 0]); } continue; }
      direct++; const b = schema.bool.has(h.ax), sg = mode === 'flip' ? -h.v : h.v;
      if (mode === 'cap' && !b) { if (follow) { set[h.ax] = { v: -h.v, k: 0.5, because: h.t, ci }; } else cap[h.ax] = h.v; continue; }
      if (mode === 'no' && !b && !schema.opposite.has(h.ax)) { if (follow) set[h.ax] = { v: -h.v, k: 0.7, because: h.t, ci }; else cap[h.ax] = h.v; continue; }
      const val = mode === 'no' || mode === 'cap' ? -h.v : sg; if (h.o.weak && set[h.ax]) continue;
      if (h.o.also && !set[h.o.also[0]]) (ev[h.o.also[0]] ||= []).push([h.o.also[1] * 0.7 * (val === h.v ? 1 : -1), h.t]);
      set[h.ax] = { v: val, k: too ? Math.max(1, k) : k, because: c.trim(), at: h.t, ci, slab: h.o.slab && val > 0, soften: mode === 'flip' && (too || k < 1) }; } });
  // what the pictures and uses in the words suggest, only where nothing was said outright
  for (const a in ev) { if (set[a]) continue; let p = 0, n = 0, P = 0, M = 0, who = new Map(); const some = ev[a].some(e => !e[2] && !e[4]), plus = ev[a].some(e => !e[4] && e[0] > 0.35);
    for (let [v, t, carry, mood, neg] of ev[a]) { if (neg && plus && v < 0 && schema.bool.has(a)) continue; if (carry && some) v *= 0.4; v *= schema.trust(a, v, mood); if (v > 0) { p = Math.max(p, v); P += v; } else { n = Math.min(n, v); M += v; } who.set(t, (who.get(t) || 0) + v); }
    let x = p + 0.35 * (P - p) + n + 0.35 * (M - n); if (cap[a] && x * cap[a] > 0) x = 0; const th = schema.least[a] ?? 0.25; if (Math.abs(x) < th) continue;
    set[a] = { v: Math.sign(x), k: Math.min(1.2, Math.abs(x) * 1.3), guess: true, because: [...who].filter(([, v]) => v * x > 0).sort((q, r) => Math.abs(r[1]) - Math.abs(q[1])).slice(0, 2).map(w => w[0]).join(', ') }; }
  return { text: s, fixes, set, cap, heard, concepts, excess, direct };
}

// ---- everything about fonts ----
const NAMED = "(?:letters?|letterforms?|characters?|them|it|things|everything|each other)";
const D = (re, ax, v, o) => [re, ax, v, o];
export const FONT = {
  // what the letters are for decides serifs, the mood decides roundness; "no serifs" and "square" are already the starting point
  trust: (a, v, mood) => a === 'f' ? (mood ? 0.8 : 1.15) * (v < 0 ? 0.55 : 1) : a === 'r' ? (mood ? 1.2 : 0.9) * (v < 0 ? 0.6 : 1) : 1,
  bool: new Set(['f', 'r', 'm', 'i']), opposite: new Set(['c']), least: { f: 0.3, r: 0.3, m: 0.5, i: 0.4, c: 0.3, w: 0.25, W: 0.28, s: 0.28 },
  looks: /\b(looks|feels|seems|reminds|comes (off|across)|(they|letters|corners|lines) (look|feel|seem))\b(?! (good|great|nice|better|perfect))/,
  rewrite: [[/\b(?:all |any |every |some |different |various )?(?:kind|sort|type)s? of\b/g, 'sorta'], [/\bheavy[- ](metal|duty)\b/g, 'heavy$1'], [/\bquick brown fox\b/g, ''], [/\bdark and handsome\b/g, 'handsome'], [/\b(?:tiny|wee|teeny|small|little) (bit|touch)\b/g, 'a $1'], [/\ba a\b/g, 'a'], [/^\s*((i )?(really )?(love|like|liked|loved) (it|this|that|them)|perfect|great|nice|awesome|cool|good|ok(ay)?|yes|yeah|hmm+|ugh|wow)\b(?!\s+(font|style|look|for|like))[\s,.!]*/, ' '],
    [/\b(spacing|gaps?|space|kerning|tracking|room)( between( the)?( letters| them)?)? (is|are|looks?|feels?|seems?) ((a bit|a little|way|just|still|kind of|much) )*too (wide|big|large|loose|much|open|far|airy)\b/g, 'too much space'], [/\b(spacing|gaps?|space|kerning|tracking|room)( between( the)?( letters| them)?)? (is|are|looks?|feels?|seems?) ((a bit|a little|way|just|still|kind of|much) )*too (narrow|small|tight|little|close|tiny)\b/g, 'not enough space'],
    [/\b(?:not|isn't|aren't) (?:quite |nearly |so )?(?:as|so) (\w+) as\b/g, 'less $1 than'], [/\bsan[- ]serif\b/g, 'sans serif'], [/\bt shirt\b/g, 't-shirt'], [/\bmono space(d)?\b/g, 'monospace'], [/\btype writer\b/g, 'typewriter']],
  old: /\b(old|last|current|previous|existing|first|other) (one|font|logo|sign|version|letters|lettering|typeface|design|try|attempt)\b(?!s? (style|school))/,
  direct: [
    // a follow-up that only says "calmer" or "further"
    D(/\b(tone|calm|dial|bring|take|turn) (it|that|this|things) (down|back)( a (notch|bit|little|touch))?\b|\bover the top\b|\boverkill\b|\btoo much\b(?= *$)|\bin your face\b/, 'w', -1, { fixed: 1, k: 0.6, weak: 1, also: ['c', -1], followOnly: 1 }),
    D(/\b(amp|crank|turn) (it|that|this|things) up\b|\bgo (bigger|all out|harder)\b|\bpush it (further|harder)\b|\bmore (punch|oomph|impact|presence|power)\b|\bstand out( more)?\b/, 'w', 1, { fixed: 1, k: 0.8, weak: 1 }),
    // gaps between letters
    D(/\b(crowded|cramped|jumbled|smushed|smooshed|squashed together|run(ning)? together|running into each other|bump(ing)? into each other|on top of each other)\b/, 's', 1, { fixed: 1 }),
    D(/\b(too little|too small|not enough|not much|isn't enough|needs? (some )?more) (\w+ )?(space|spacing|room|gaps?|air)( (in )?between( the)?( letters| them)?)?\b|\bloosen( \w+)?( up)?\b/, 's', 1, { fixed: 1 }),
    D(/\btighten( \w+)?( up)?\b|\b(letters|them|it) (closer|nearer)\b/, 's', -1, { fixed: 1 }),
    D(/\b(no|little|less|reduced?|tight|tighter|narrow|narrower|small|smaller|close|closer|minimal|decreased?|shrink the|cut the) (letter[- ]?)?(space|spacing|room|gaps?|air|tracking|kerning)( (in )?between( the)?( letters| them)?)?\b/, 's', -1, { fixed: 1 }),
    D(/\b(too much|too many|way too much|so much) (letter[- ]?)?(space|spacing|room|gaps?|air|tracking)( (in )?between( the)?( letters| them)?)?\b/, 's', -1, { fixed: 1 }),
    D(/\b(more|extra|lots of|plenty of|a lot of|wide|wider|generous|big|bigger|loose|looser|open|airy|large|larger|added?|increased?|enough|some|needs?|good|give (it|them)|has) (\w+ )?(letter[- ]?)?(space|spacing|room|gaps?|air|breathing (room|space)|tracking|kerning)( (in )?between( the)?( letters| them)?)?\b/, 's', 1),
    D(/\b(tightly|closely|densely) (spaced|set|packed)\b/, 's', -1),
    D(/\b(let|lets|letting) (\w+ ){1,3}breathe\b|\b(room|space) to breathe\b|\bbreathing room\b/, 's', 1),
    D(/\b(space|spaces|spaced|spread|spreads|set|pull|push|move|stretch|opened|open|air)( \w+){0,2} (out|apart|up)\b|\b(far|farther|further|wide|wider) apart\b|\bapart\b|\bspacious\b|\broomy\b|\broomier\b|\bairy\b|\bairier\b|\b(widely|loosely|generously) (spaced|set)\b|\bspaced\b/, 's', 1),
    D(/\b(close|closer|tight|tighter|packed|pack|squeezed?|crammed?|jammed|jam|near|nearer|snug|bunched?|squished?|pushed?|pull|bring|scoot|smoosh)( \w+){0,2} (together|to each other|each other|up)\b|\bhug(ging)?( \w+)? each other\b|\b(touch|kiss|touching|kissing)( each other)?\b|\b(tightly|closely|densely) (spaced|set|packed)\b|\btight(er|ly)?\b|\bdense(r)?\b/, 's', -1),
    D(/\b(gaps?|spacing|space|room)( (in )?between( the)?( letters| them)?)?\b/, 's', 1, { need: 1 }),
    // one width for every letter (before "wide")
    D(/\b(same|equal|identical|even|one) (exact )?(width|widths|amount of (space|room)|spacing)\b|\bequally wide\b|\bmono ?spac(ed?|ing)\b|\bmono\b|\bfixed[- ]?(width|pitch|space)\b|\btypewriters?\b|\b(columns?|numbers|digits|everything|letters|rows)( \w+){0,3} (lines? up|lining up|aligns?|aligned|stays? aligned)\b/, 'm', 1),
    D(/\bproportional\b/, 'm', -1),
    // thick and thin parts
    D(/\bthin (parts?|lines?|strokes?|bits|ones) (even |much |a bit )?(thinner|skinnier|finer)\b|\bthick (parts?|lines?|strokes?|bits|ones) (even |much |a bit )?(thicker|heavier|bolder)\b/, 'c', 1),
    D(/\b(hairline|delicate|fine|thin|thinner|skinny|light) (serifs?|horizontals?|crossbars?|cross strokes?|horizontal \w+|joins?)\b|\b(thick|heavy|bold|strong) (verticals?|vertical \w+|downstrokes?|stems)\b/, 'c', 1),
    D(/\b(same|even|equal|uniform|consistent|constant|steady) (stroke |line )?(thickness|weight|strokes?|lines?)( throughout| all over)?\b|\bmonoline\b|\b(strokes?|lines?) (are |is |stay )?(all )?(even|uniform|the same|consistent)\b|\blow[- ]contrast\b/, 'c', -1),
    D(/\b(difference|differences|contrast|variation|change)s? (between|in|from) [a-z ]*?(thick|thickness|thin|strokes?|lines?)\b([a-z ]*?\b(thin|thick)( parts| strokes| lines| bits)?\b)?|\bthicks? (and|to|n|&) thins?( parts| strokes| lines| thing)?\b|\bthin (and|to) thick\b|\bthick[- ]thin\b|\bcontrast(y|ing)?\b|\bhigh[- ]contrast\b/, 'c', 1),
    // serifs
    D(/\bsans[- ]?serifs?\b|\bsans\b|\bserifless\b|\bgrotes(k|que)\b/, 'f', -1),
    D(/\bslab([- ]?serifs?)?\b/, 'f', 1, { slab: 1 }),
    D(/\bserif(s|ed)?\b|\b(little |small |tiny |those |pointy )*(feet|foot|footies|ticks)( on( the)?( letters| ends| them| it| bottom)?)?\b|\b(little|small|tiny) (tails|lines|bits|flicks|caps|flags) (on|at) (the )?(ends?|letters|bottom|tips)( of (the )?letters)?\b/, 'f', 1),
    // slant
    D(/\bitali(c|cs|cized|cised|cize)\b|\bslant(s|ed|ing|y)?\b|\b(lean|leans|leaned|leaning)( forward| over| to the right| right)?\b|\btilt(s|ed|ing)?\b|\boblique\b|\bslop(ed|ing|es?|ey)\b|\bat an angle\b/, 'i', 1),
    D(/\bupright\b|\bstraighten(ed)?( \w+)? up\b|\bstraighten\b|\bstraight up( and down)?\b|\bstand(s|ing)?( up)? straight\b/, 'i', -1),
    // ends and corners
    D(/\b(sharp|sharper|pointy|pointier|pointed|hard|harder|square|squared|squarer|crisp|crisper|harsh|jagged|clean|straight|angled|blunt|flat)[- ](corners?|edges?|ends?|angles?|cuts?|tips?|points?)\b|\bpointy\b|\bpointier\b|\bpointed\b|\bspiky\b|\bspik(e|ier)\b|\bangular\b|\bsharp(er)?\b|\bsquared?([- ]off)?\b|\bjagged\b|\bboxy\b/, 'r', -1),
    D(/\b(soft|softer|round|rounded|rounder|smooth|smoother|curved|curvy)[- ](corners?|edges?|ends?|shapes?|tips?)\b|\bround(ed|er|ish|ness)?\b|\bcurv(y|ier|ed|es)\b|\bsoft(er|en)?( it)?( up)?\b|\bsmooth(er)?\b|\bbubbly\b/, 'r', 1),
    // letter width
    D(/\btake(s)? up (as |very )?(little|less|the least|not much) (\w+ )?(space|room|width)( as possible)?\b|\b(fit|fits|squeeze|cram)( \w+){0,2} (more|a lot|long \w+)\b|\bsave(s)? (space|room)\b|\bless wide\b/, 'W', -1, { fixed: 1 }),
    D(/\bskinn(y|ier|iest)( letters?)?\b|\bslim(mer)?\b|\bslender\b/, 'W', -1, { also: ['w', -1] }),
    D(/\bnarrow(er|est)?\b|\bcondens(ed?|ing)\b|\bcompress(ed)?\b|\bsqueez(e|ed)\b|\bsquish(ed)?\b|\bsquash(ed)?\b|\bscrunch(ed)?\b|\bcompact\b|\btall and thin\b|\btall(er)?\b/, 'W', -1),
    D(/\bwid(e|er|est|en)\b|\bbroad(er)?\b|\bextended\b|\bexpanded?\b|\bstretch(ed|y)?( \w+)?( out)?\b|\bsquat\b|\bstubby\b|\bfull width\b/, 'W', 1),
    D(/\bwidth\b/, 'W', 1, { need: 1 }),
    // stroke weight
    D(/\bbold(er|est)?\b|\bheav(y|ier|iest)\b|\bthick(er|est|en)?( strokes?| lines?)?\b|\bfat(ter|test)?\b|\bchunk(y|ier)\b|\b(beef|bulk|fatten|thicken)(ed)?( (it|them|this|that))? up\b|\bbeefy\b|\bbeefier\b|\bmeat(y|ier)\b|\bhefty\b|\bstrong(er)?( strokes?| lines?)?\b|\bdark(er)?( (strokes?|lines?|letters?))\b|\bmore weight\b|\b(ultra|extra) black\b/, 'w', 1),
    D(/\blight(er|est|weight)?\b(?! (on|bulb|house|green|blue|colou?r))|\bthin(ner|nest)?( strokes?| lines?)?\b|\bdelicate\b|\bhairline\b|\bfine(r)? (lines?|strokes?|tipped)\b|\bwispy\b|\bdainty\b/, 'w', -1),
    D(/\bweight(y|ier)?\b|\bthickness\b|\bheaviness\b/, 'w', 1, { need: 1 }),
  ],
};
FONT.known = 'monospace monospaced serif serifs sans slab italic italics italicized slanted slant bold bolder boldest thick thicker thin thinner heavy heavier light lighter wide wider narrow narrower condensed compressed spacing space spaces between letters letter font fonts typeface typewriter rounded rounder round skinny chunky contrast corners corner strokes stroke sharp sharper soft softer tight tighter loose looser upright oblique handwriting handwritten wedding bubble squeezed stretched weight width spread apart together closer slightly feet lean leaning tilted curvy angular pointy elegant friendly modern vintage'.split(' ');

const SAY = { w: ['heavy', 'light'], W: ['wide', 'narrow'], c: ['with clear thick and thin parts', 'with even strokes'], s: ['with roomy spacing', 'with tight spacing'], i: ['slanted', 'upright'], r: ['with rounded ends', 'with crisp ends'] };
/** One plain sentence about what was understood, a question when little was, and short follow-ups the app can offer as buttons.
 *  Each button is simply text to send back to the reader. now: { serifs, slab, mono, slant, rounded } of the finished font. */
export function reply(u, now, { ref = '', follow = false, changed = true, only = null } = {}) {
  const has = a => u.set[a], sign = a => has(a) ? (has(a).v > 0 ? 0 : 1) : -1, first = [], tail = [];
  for (const a of ['w', 'W', 'i']) if (sign(a) >= 0 && !(a === 'i' && sign(a))) first.push((has(a).k < 0.6 ? 'slightly ' : '') + SAY[a][sign(a)]); for (const a of ['r', 'c', 's']) if (sign(a) >= 0) tail.push(SAY[a][sign(a)]);
  const kind = (now.mono ? 'fixed-width ' : '') + (now.serifs ? (now.slab ? 'slab serif' : 'serif') : 'sans'), guess = Object.values(u.set).filter(x => x.guess), said = Object.values(u.set).length - guess.length;
  let text; if (follow) { const w = { w: ['heavier', 'lighter'], W: ['wider', 'narrower'], c: ['more thick and thin', 'more even strokes'], s: ['looser spacing', 'tighter spacing'], f: ['added serifs', 'no serifs'], r: ['rounder ends', 'crisper ends'], m: ['every letter the same width', 'normal letter widths'], i: ['more slant', 'less slant'] };
    const d = Object.keys(u.set).filter(a => w[a] && (!only || only.has(a))).map(a => w[a][u.set[a].v > 0 ? 0 : 1]); text = changed && d.length ? `Changed: ${d.join(', ')}.` : u.heard.length ? 'Your font is already like that, so nothing changed.' : "I didn't catch what to change."; }
  else text = u.heard.length || ref ? `A ${[...first, kind].join(', ').replace(/, (?=[^,]*$)/, ' ')}${tail.length ? ' ' + tail.map((t, i) => i ? t.replace(/^with /, '') : t).join(', ').replace(/, (?=[^,]*$)/, ' and ') : ''}${ref ? `, starting from ${ref}` : ''}.` : "I didn't catch a style in that, so this is a plain starting font.";
  if (!follow && guess.length) { const from = [...new Set(guess.flatMap(g => g.because.split(', ')))].slice(0, 3); text += ` ${said ? 'Some of that is' : 'That is'} my guess from "${from.join('", "')}".`; }
  const ask = !u.heard.length && !ref && !follow ? { q: 'What is it for?', options: ['Kids and family', 'Business', 'Wedding or gift', 'Poster or sign', 'A book'] } : null;
  const b = []; const add = t => { if (!b.includes(t) && b.length < 6) b.push(t); };
  for (const a of Object.keys(u.set).sort((x, y) => (u.set[y].guess ? 1 : 0) - (u.set[x].guess ? 1 : 0))) { const up = u.set[a].v > 0; ({ w: () => add(up ? 'Lighter' : 'Bolder'), W: () => add(up ? 'Narrower' : 'Wider'), s: () => add(up ? 'Tighter' : 'More space'), r: () => add(up ? 'Sharper corners' : 'Rounder'), i: () => up && add('No slant'), c: () => add(up ? 'Less contrast' : 'More contrast') })[a]?.(); }
  add(now.serifs ? 'No serifs' : 'Add serifs'); for (const t of ['Bolder', 'Lighter', 'Wider', 'Narrower', now.rounded ? 'Sharper corners' : 'Rounder', 'More space']) add(t);
  return { text, fixed: u.fixes.map(([a, c]) => `"${a}" as "${c}"`), ask, buttons: b };
}
