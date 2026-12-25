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
const stems = w => { const o = [w], a = (re, to) => { if (re.test(w)) o.push(w.replace(re, to)); }; a(/'s$/, ''); a(/s'$/, 's'); a(/s$/, ''); a(/es$/, ''); a(/ies$/, 'y'); a(/ing$/, ''); a(/ing$/, 'e'); a(/ed$/, ''); a(/ed$/, 'e'); a(/([a-z])\1(er|est|ed|ing)$/, '$1'); a(/ier$|iest$|ily$|iness$/, 'y'); a(/er$|est$/, 'e'); a(/er$|est$/, ''); a(/ly$/, ''); a(/(ish|like|ness|y)$/, ''); return o; };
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
  if (!good.length && !bad.length) { score.Com = .5; score.Cal = .4; } // what was turned down, at full strength, for followStyle
  const pull = {}; for (const x of bad) for (let a = 0; a < n; a++) { const v = (x.m[a] + x.q[a]) * 1.3 * (x.neg < 1 ? 1 : 1.5); if (v > (pull[TAGS[a]] || 0)) pull[TAGS[a]] = v; }
  const names = l => [...new Set(l.filter(x => x.c >= .55 && (x.mw >= .3 || x.c >= .7)).map(x => x.name))].slice(0, 3); return { score, pull, up: names(good), down: names(bad), asked: good.length > 0, say: said.join(', '), empty: !good.length && !bad.length };
}
const IS = "(?:it|this|that|they|these|those)(?:'s|'re)?(?: (?:still|just|all|now|really|kinda|kind of|sort of|a bit|a little|way|is|are|looks?|feels?|seems?|reads?|sounds?|like|comes? across|as|gives?|giving|quite|pretty|very|so|too))+", AT = "(?:^|[,.;!?]|\\b(?:hmm+|but|and|because|think|cause|cuz|sorry|well|ok|okay|no|ugh|nah))\\s*";
// what gives way when a style grows, and what comes forward when one is turned down
const AGAINST = {}; for (const row of ['Inf For Sti Bus', 'Pla Bus Sti For', 'Cal Lou Exc Wac Act', 'Fut Vin Old Med', 'Tec Han Vin', 'Cut Rug Dis', 'Chi Bus Sop', 'Com Wac Chi Awk', 'Bus Wac Chi Pla Inf', 'Sop Wac Chi Rug Inf', 'Rug Cut Sop Fan', 'Hap Sti', 'Wac Bus For Com', 'Med Fut Tec', 'Bla Fut Tec', 'Pix Han For Hum', 'Sin Sti', 'Han Tec Geo Sti', 'Vin Fut Tec Inn', 'Dis Cut Sop', 'For Inf Wac', 'Fan Rug Inf']) { const [a, ...b] = row.split(' '); AGAINST[a] = b; }
const INSTEAD = { Sti: ['Inf', 'Sin'], Bus: ['Sin', 'Inf'], For: ['Inf'], Fan: ['Com'], Lou: ['Cal'], Exc: ['Cal'], Pla: ['Com', 'Bus'], Chi: ['Com', 'Sop'], Wac: ['Com', 'Cal'], Hap: ['Cal'], Cut: ['Com'], Fut: ['Sin'], Tec: ['Sin'], Vin: ['Inn'], Inf: ['Com', 'Bus'], Rug: ['Sop'], Dis: ['Com'] };
const FOLLOW = [[/\bit'?s\b/g, 'it is'], [/\bthey're\b/g, 'they are'], [new RegExp(`(${AT})(?:it|this|that|they|these) (?:(?:is|are) not|(?:isn't|aren't|doesn't|don't)(?: (?:look|feel|seem|read))?)(?: (?:very|really|that|all that|so))? (?!(?:too|overly|enough|like|bad|quite right|right|it|what)\\b)`, 'g'), '$1 very '], [new RegExp(`(${AT})${IS} (?!(?:good|great|nice|perfect|fine|ok|okay|better|amazing|lovely|close|not|less|more|almost|wrong|off)\\b)`, 'g'), '$1 not '], [/\b(?:some|more|any) (?:life|energy|spark|zip|personality|character)\b|\blive(?:n|lier)(?: \w+ up)?\b/g, ' lively , fun '], ...[['boring|bland|dull|generic|basic|plain|lifeless|flat|safe|ordinary', 'exciting , artistic'], ['cheap|tacky|cheesy|amateur|amateurish|trashy|unprofessional', 'sophisticated , dependable'], ['messy|sloppy|chaotic|scruffy|busy', 'clean , not rugged , not wacky'], ['cold|sterile|robotic|impersonal|distant|harsh', 'warm , not stiff']].map(([w, to]) => [new RegExp(`\\b(?:not|less|too|so|not too|bit|kinda|kind of|pretty|really|very|looks?|feels?) (?:so |very |too |as )?(?:${w})\\b`, 'g'), ` , ${to} , `]),
  [/\b(?:not|isn't|doesn't (?:look|feel)|aren't|don't (?:look|feel)) ([a-z' -]+?) enough\b/g, ' very $1 '], [/\b(?:needs? to be|should be|could be) (?:less|not)\b/g, ' less '], [/\bgrown[- ]?up\b/g, ' mature , not childish , '], [/\b(make it pop|make (?:it|them) stand out|stands? out( more)?|more (?:punch|oomph|impact|energy))\b/g, ' loud , exciting '],
  [/\b(more|most) of (a|an|the)\b/g, ' '], [/\b(tone|calm|dial|bring|take|turn|settle) (it|that|this|things|them) (?:way |right |a (?:bit|little) )?(down|back)\b|\bover the top\b|\boverkill\b|\btoo much\s*$/g, ' calmdown '],
  [/\b(letters?|letterforms?|fonts?|typeface|lines?|strokes?|corners?|edges?|ends?|spacing|space|width|weight|height|size|characters?|words?|text|gaps?|contrast|fits?|diet|chubby|blunt|double|half|halve|thickness)\b/g, ' ']];
const ASIDE = /\b(honestly|actually|now|already|people|clients|customers|guests|we|she|he|they|direction|love|think|sound|sounds|right|walk|years?|haha|please|kids are|something|just)\b/g;
const clear = w => { if (STOP.has(w) || NEG.test(w) || /^(too|less|enough|more|very)$/.test(w)) return true; const e = find(w); return !!e && e[0] >= .6 && e[1].some(([g, x]) => g < NM && x >= .5); };
/** True when a typed follow-up is plainly about the feel: a few words, each with a clear mood ("less fancy", "warmer and more playful"). */
export function plainFeel(raw, skip = []) {
  let s = ' ' + String(raw).toLowerCase().replace(/[\u2018\u2019`]/g, "'") + ' '; for (const k of skip) s = s.split(k).join(' ');
  const w = (s.replace(/\b(can|could|would) you\b|\b(make|it|its|it's|them|this|that|these|be|is|are|look|looks|feel|feels|looking|a|bit|little|lot|much|way|even|but|and|please|the|to|i|want|need|needs|should|with|some|slightly|really|very|so|still|just|now|again|ok|hmm+|try|go|give|something|letters?|fonts?|more|less|too|not|enough|also)\b/g, ' ').match(/[a-z][a-z']*/g) || []);
  return w.length > 0 && w.length < 4 && w.every(x => { const e = !STOP.has(x) && find(x); return e && e[0] >= .6 && e[1].reduce((n, [g, v]) => n + (g < NM ? v : 0), 0) >= .5; });
}
/** A follow-up ("less fancy", "not scary enough") moves the feel that is there; words that only set weight, width and so on are passed in `skip`. */
export function followStyle(base, raw, skip = []) {
  let s = ' ' + String(raw).toLowerCase().replace(/[\u2018\u2019`]/g, "'") + ' '; const shape = skip.filter(k => !/^((tone|calm|dial|bring|take|turn) .*(down|back)|.*over the top|overkill|too much|stand out.*|more (punch|oomph|impact))$/.test(k)).sort((a, b) => b.length - a.length);
  // a part that sets weight, width and so on only touches the feel through a clear mood word ("rounder and friendlier", not "too wide for my sign")
  s = s.replace(/\b(?:hard|harder|easy|easier|difficult) to (?:read|see)\b|\b(?:readable|legible)\b/g, ' ');
  s = s.split(/([,.;!?]|\b(?:and|but)\b)/).map(part => { let q = part; for (const k of shape) q = q.split(k).join(' '); return q === part ? part : q.replace(/\bfor (?:my|our|the|an?|this) .*|\b(?:ultra|super|extra|together|contrast|apart|sideways)\b/g, ' ').replace(/[a-z][a-z']*/g, w => clear(w) ? w : ' '); }).join('');
  s = s.replace(ASIDE, ' ').replace(/(^|[,.;!?])\s*to (\w+)\s*(?=$|[,.;!?])/g, '$1 too $2 '); for (const [a, b] of FOLLOW) s = s.replace(a, b);
  // a side remark ("people walk right past") says little about the letters, so only its clear mood words count
  s = s.split(/([,.;!?]|\b(?:but|because|cause|since)\b)/).map(part => (part.match(/[a-z']+/g) || []).length < 4 || /\b(more|less|too|not|like|as|make|want|wants|need|needs|feel|look|looks|give|go|add|very|should|think|\w+(?:ier|er))\b/.test(part) ? part : part.replace(/[a-z][a-z']*/g, w => clear(w) ? w : ' ')).join('');
  const calm = /calmdown/.test(s), f = styleOf(s.replace(/calmdown/g, ' ')); if (f.empty && !calm) return { score: base, moved: {} };
  const most = Math.max(...Object.values(f.pull), .01), d = {};
  for (const t of TAGS) { const u = f.asked ? f.score[t] : 0, p = f.pull[t] >= .6 * most ? f.pull[t] : 0; let v = 0;
    if (u > .15) v = Math.max(0, u * .9 - base[t]) + .35 * u; else if (u < -.15) v = u * .8;
    if (p > .15 && u < .4) v = Math.min(v, 0) - p;
    if (calm) v += 'LouExcActWacAwkPla'.includes(t) ? -.5 : t === 'Cal' ? .5 : 0; d[t] = v; }
  const side = {}; for (const t in AGAINST) { const u = f.asked ? f.score[t] : 0; if (d[t] > .3 && u >= .4) for (const o of AGAINST[t]) if (!(f.asked && f.score[o] > .3)) side[o] = Math.min(side[o] || 0, -.5 * Math.min(1, u)); if (d[t] < -.5 && f.pull[t] > .5) for (const o of INSTEAD[t] || []) if (!(f.pull[o] > .3)) side[o] = Math.max(side[o] || 0, .3); }
  const score = {}, moved = {}; for (const t of TAGS) { let v = d[t]; const e = side[t] || 0; if (e && Math.abs(v) < Math.abs(e)) v = e; score[t] = +Math.max(-1, Math.min(1.5, base[t] + v)).toFixed(3); moved[t] = +(score[t] - base[t]).toFixed(3); }
  return { score, moved, up: f.up, down: calm ? ['too much'] : f.down };
}
/** How near each of the app's looks is to the scores: 1 the same feel, -1 the opposite. */
export function nearness(score, id) { const v = D.looks[id]; if (!v) return -1; let a = 0, b = 0, c = 0; TAGS.forEach((t, i) => { const x = score[t], y = v[i]; a += x * y; b += x * x; c += y * y; }); return a / (Math.sqrt(b * c) || 1); }
/** How much of the styles just turned down a look still has: 0 none, 1 plenty. */
export function stillHas(moved, id) { const v = D.looks[id], low = Math.min(...Object.values(moved)); let most = 0; if (v && low <= -.5) TAGS.forEach((t, i) => { if (moved[t] <= low * .8 && moved[t] <= -.5) most = Math.max(most, Math.min(1, v[i])); }); return most; }
/** How much a look has of one style, against the other looks (0 is typical). */
export const lookTag = (id, t) => D.looks[id]?.[TAGS.indexOf(t)] ?? 0;
// the scores a person can see and take away, in everyday words; the rest (kinds of serif and so on) only steer the letters
const SAY = { Rug: 'rugged', Vin: 'vintage', Lou: 'loud', Sin: 'warm', Pla: 'playful', Sti: 'stiff', Bus: 'businesslike', Awk: 'awkward', Hap: 'happy', Exc: 'exciting', Cal: 'calm', Com: 'dependable', Act: 'active', Cut: 'cute', Chi: 'childlike', Fut: 'futuristic', Art: 'artistic', Inn: 'fresh', Fan: 'fancy', Sop: 'sophisticated', Han: 'handwritten', Inf: 'casual', For: 'formal script', Wac: 'wacky', Tec: 'techy', Bru: 'brushy', Dis: 'worn', Pix: 'pixel', Woo: 'wood type', Blo: 'blobby', Bla: 'blackletter', Med: 'medieval', Ste: 'stencil', Dec: 'Art Deco', Nou: 'Art Nouveau', Tus: 'circus style', Sha: 'shadowed', Inl: 'lined', Did: 'fashion serif', Gly: 'carved', Rou: 'rounded' };
export const feelWords = (score, most = 6) => Object.entries(score).filter(([t, v]) => v >= .5 && SAY[t]).sort((a, b) => b[1] - a[1]).slice(0, most).map(([t]) => [t, SAY[t]]);
