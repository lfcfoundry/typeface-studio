// styleOf(): turns a plain request into style scores (formal, playful, rugged...) by weighing the whole phrase. No model runs here: a word table and grammar rules.
import PACKED from './style-data.js';
let D = null, loading = null, G = [], NM = 0, TAGS = [], STOP, FIRST;
function init(d) { D = d; TAGS = d.tags; NM = d.mood; FIRST = d.first; STOP = new Set(d.stop); G = d.groups.map(s => { const v = new Float32Array(TAGS.length); for (const t of s.split(' ')) v[TAGS.indexOf(t.slice(0, 3))] = +t.slice(3) / 10; return v; }); }
// unpacked once, after the first paint, in slices so the page never stutters
export function warmStyle() { return D ? Promise.resolve() : loading ||= (async () => {
  const text = await new Response(new Blob([Uint8Array.from(atob(PACKED), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  await new Promise(r => setTimeout(r, 0)); const d = JSON.parse(text), W = d.words, V = d.vals, at = c => c < 58 ? c - 48 : c > 96 ? c - 87 : c - 29, M = new Map(); let prev = '', a = 0, b = 0, t = performance.now();
  for (let i = 0; a < W.length; i++) { let e = W.indexOf('\n', a); if (e < 0) e = W.length; let f = V.indexOf(',', b); if (f < 0) f = V.length; prev = prev.slice(0, at(W.charCodeAt(a))) + W.slice(a + 1, e); M.set(prev, V.slice(b, f)); a = e + 1; b = f + 1; if (i % 300 === 299 && performance.now() - t > 5) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } }
  const read = v => { const o = []; for (let i = 1; i + 2 < v.length; i += 3) o.push([at(v.charCodeAt(i)) * 32 + at(v.charCodeAt(i + 1)), at(v.charCodeAt(i + 2)) / 20]); return [at(v.charCodeAt(0)) / 20, o]; };
  d.words = { get: w => { const v = M.get(w); return v ? read(v) : null; } }; d.stop = d.stop.split(' '); init(d); })(); }
export const styleReady = () => !!D;
const NEG = /^(not|no|never|don't|dont|doesn't|doesnt|isn't|isnt|aren't|shouldn't|shouldnt|can't|cannot|won't|without|avoid|avoids|hate|hates|dislike|nothing|none|neither|nor|minus|skip|zero|non|sans-)$/;
const ENDNEG = /^(but|just|only|make|give|want|need|keep|go|try|though|although|please|should|because|so|instead|still|while|more|rather|actually|for|with)$/;
const UP = /^(very|really|super|extremely|extra|ultra|so|insanely|crazy|mega|incredibly|totally|seriously|truly|full|heavily|properly|mostly|mainly|definitely)$/, DOWN = /^(slightly|bit|little|touch|tad|somewhat|kinda|kind|sorta|sort|fairly|mildly|barely|hint|semi|almost|hints|dash|edge)$/;
const stems = w => { const o = [w], a = (re, to) => { if (re.test(w)) o.push(w.replace(re, to)); }; a(/'s$/, ''); a(/s'$/, 's'); a(/s$/, ''); a(/es$/, ''); a(/ies$/, 'y'); a(/ing$/, ''); a(/ing$/, 'e'); a(/ed$/, ''); a(/ed$/, 'e'); a(/([a-z])\1(er|est|ed|ing)$/, '$1'); a(/ier$|iest$|ily$|iness$/, 'y'); a(/er$|est$/, ''); a(/er$|est$/, 'e'); a(/ly$/, ''); a(/(ish|like|ness|y)$/, ''); return o; };
const find = w => { for (const s of stems(w)) { if (s.length < 3 && s !== '3d' && s !== 'ai' && s !== 'dj') continue; const e = D.words.get(s); if (e) return e; } return null; };
const RE = [[/\b(anything|everything) (but|except|other than)\b/g, ' not '], [/\b(instead of|rather than|as opposed to|sick of|tired of|stay away from|get rid of|far from|free of|lose the|drop the|nothing like|unlike|less like)\b/g, ' not '], [/\bnot (just|only|merely|simply)\b/g, ' '], [/\bnot afraid (of|to be)\b/g, ' '], [/\b(not|nothing|no|never|isn't|don't) (your|the) (usual|typical|average|standard|ordinary)\b/g, ' quirky '], [/\bcan't be too\b/g, ' very '],
  [/\b(not|nothing|isn't|without being|don't want it|don't make it|never|but not|don't be) (too|overly|so|that|very|super|all that|really|quite) /g, ' lessso '], [/\btoo\b/g, ' not '], [/\bless ([a-z' -]+?) than\b/g, ' not $1 , '], [/\bmore ([a-z' -]+?) than\b/g, ' very $1 , not '], [/\bless\b/g, ' lessso '], [/\bnon[- ]/g, ' not '], [/\bhint of\b/g, ' slightly ']];
export function styleOf(raw) {
  let s = ' ' + String(raw).toLowerCase().replace(/[\u2018\u2019`]/g, "'").replace(/-/g, ' ') + ' '; for (const [a, b] of RE) s = s.replace(a, b);
  const n = TAGS.length, good = [], bad = [], said = [];
  let ci = 0; for (const c of s.split(/[,;.!?:()\n]+|\bbut\b|\byet\b|\bthough\b/)) { ci++; const w = c.match(/[a-z0-9][a-z0-9']*/g) || []; let neg = 0, deg = 1;
    for (let i = 0; i < w.length; i++) { const t = w[i];
      if (NEG.test(t)) { neg = 1; deg = 1; continue; } if (t === 'lessso') { neg = .6; deg = 1; continue; } if (neg && ENDNEG.test(t)) { neg = 0; continue; } if (UP.test(t)) { deg = 1.35; if (!D.words.get(t) || w[i + 1]) continue; } if (DOWN.test(t)) { deg = .55; continue; }
      let e = null, k = 3, name = t; for (; k > 1; k--) { if (i + k > w.length) continue; const p = w.slice(i, i + k), j = p.join(' '); e = D.words.get(j) || D.words.get([...p.slice(0, -1), p[k - 1].replace(/s$/, '')].join(' ')); if (e) { name = j; break; } }
      if (!e) { k = 1; if (!STOP.has(t)) e = find(t); } if (!e) continue; i += k - 1;
      const m = new Float32Array(n), q = new Float32Array(n); let mw = 0; for (const [g, x] of e[1]) { const V = G[g], o = g < NM ? m : q; if (g < NM) mw += x; for (let a = 0; a < n; a++) o[a] += V[a] * x * e[0]; }
      (neg ? bad : good).push({ m, q, mw, deg, neg, name, ci, c: e[0] }); if (e[0] >= .5) said.push((neg ? 'not ' : '') + name); deg = 1; } }
  const M = new Float32Array(n), T = new Float32Array(n), N = new Float32Array(n), O = new Float32Array(n); let mood = 0;
  for (const x of good) { mood = Math.max(mood, x.mw * x.c); }
  for (let a = 0; a < n; a++) { let up = 0, dn = 0, tm = 0, ts = 0, tw = 0;
    for (const x of good) { const v = x.m[a] * x.deg; if (v > 0) up = up + v - up * v * .6; else dn = Math.min(dn, v); const y = x.q[a] * x.deg, z = x.c * (1 - x.mw); if (z > .05) { tm = Math.abs(y) > Math.abs(tm) ? y : tm; ts += y; tw += z; } }
    M[a] = Math.max(-1, Math.min(1.1, up + dn * (up > .5 ? .5 : 1))); T[a] = tw ? .75 * tm + .25 * ts / Math.max(1, tw) : 0;
    for (const x of bad) { const v = (x.m[a] + x.q[a]) * x.neg; if (v > 0) N[a] = Math.max(N[a], (v > .6 ? v : v * .4) * (1 - .9 * Math.max(0, Math.min(1, up)))); else O[a] = Math.max(O[a], -v); } }
  const score = {}; for (let a = 0; a < n; a++) { let t = T[a] * (1 - .25 * mood); if (t > 0 && M[a] < 0) t *= Math.max(0, 1 + 1.3 * M[a]); if (t < 0 && M[a] > .3) t *= .3; let v = M[a] + t * (M[a] > 0 ? 1 - .5 * M[a] : 1); if (N[a] > .15) v -= N[a] * 1.1; if (O[a] > .4) v += (O[a] - .3) * .5; score[TAGS[a]] = Math.max(-1, Math.min(1, +(v * 1.3).toFixed(3))); }
  if (!good.length && !bad.length) { score.Com = .5; score.Cal = .4; } return { score, say: said.join(', '), empty: !good.length && !bad.length };
}
/** How near each of the app's looks is to the scores: 1 the same feel, -1 the opposite. */
export function nearness(score, id) { const v = D.looks[id]; if (!v) return -1; let a = 0, b = 0, c = 0; TAGS.forEach((t, i) => { const x = score[t], y = v[i]; a += x * y; b += x * x; c += y * y; }); return a / (Math.sqrt(b * c) || 1); }
// the scores a person can see and take away, in everyday words; the rest (kinds of serif and so on) only steer the letters
const SAY = { Rug: 'rugged', Vin: 'vintage', Lou: 'loud', Sin: 'warm', Pla: 'playful', Sti: 'stiff', Bus: 'businesslike', Awk: 'awkward', Hap: 'happy', Exc: 'exciting', Cal: 'calm', Com: 'dependable', Act: 'active', Cut: 'cute', Chi: 'childlike', Fut: 'futuristic', Art: 'artistic', Inn: 'fresh', Fan: 'fancy', Sop: 'sophisticated', Han: 'handwritten', Inf: 'casual', For: 'formal script', Wac: 'wacky', Tec: 'techy', Bru: 'brushy', Dis: 'worn', Pix: 'pixel', Woo: 'wood type', Blo: 'blobby', Bla: 'blackletter', Med: 'medieval', Ste: 'stencil', Dec: 'Art Deco', Nou: 'Art Nouveau', Tus: 'circus style', Sha: 'shadowed', Inl: 'lined', Did: 'fashion serif', Gly: 'carved', Rou: 'rounded' };
export const feelWords = (score, most = 6) => Object.entries(score).filter(([t, v]) => v >= .5 && SAY[t]).sort((a, b) => b[1] - a[1]).slice(0, most).map(([t]) => [t, SAY[t]]);
