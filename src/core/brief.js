// Brief reader: the round 6 composer (negation, degrees, "but" clauses, comparatives, "like <font>") sits in front of
// the word rules and the mood layer. Where the composer made a decision, its choice wins; everywhere else the rules
// and mood layer stand. Every decision is listed with the words that caused it.
import { read, composeWords, isFollowUp, familyKey, isAlias } from '../engine/reader.js';
import { Words, understand, reply, FONT } from './understand.js';
import PACKED from './words-data.js';
import { familyZ, zFromSettings, moreLikeThis, settingsFromZ } from '../engine/likethis.js';
import { FAMILIES, METRICS } from '../engine/families.js';
import { NAMES } from '../engine/family-names.js';
import { pickBase } from '../engine/fontbase.js';
import { tryAnotherPicks } from '../engine/index.js';
import { getVariant } from './mood.js';
import { interpretPrompt } from './prompt.js';
import { DEFAULT_PARAMS } from './model.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const LABEL = { weight: 'stroke thickness', width: 'width', contrast: 'stroke contrast', xh: 'x-height', spacing: 'spacing', serif: 'serif structures', rounded: 'terminals', mono: 'fixed-width metrics', reference: 'starting shape', aperture: 'letter openness', square: 'squareness', stress: 'stress angle', italic: 'slant', slant: 'slant', style: 'serif style' };
const KEYS = { weight: ['stem'], width: ['width'], contrast: ['contrast'], xh: ['xHeight'], spacing: ['spacing'], serif: ['serifs'], rounded: ['terminals'], mono: ['monospaced'], aperture: ['openness'], square: ['squareness'], stress: ['stress'], italic: ['slant', 'italic'], slant: ['slant', 'italic'], style: ['serifs'] };

// app settings that differ from the defaults, as pen settings (used for the words the composer leaves over)
function penFromApp(s) {
  const o = {};
  if (s.stem !== DEFAULT_PARAMS.stem) o.stem = Math.round(40 + (clamp(s.stem, 0.18, 0.86) - 0.18) / 0.68 * 120);
  if (s.width !== DEFAULT_PARAMS.width) o.width = s.width;
  if (s.contrast !== DEFAULT_PARAMS.contrast) o.contrast = clamp(s.contrast, 0, 0.8);
  if (s.xHeight !== DEFAULT_PARAMS.xHeight) o.xHeight = Math.round(700 * s.xHeight);
  if (s.spacing !== DEFAULT_PARAMS.spacing) o.spacing = s.spacing;
  if (s.serifs !== DEFAULT_PARAMS.serifs) { o.slab = !!s.serifs; o.serifModels = !!s.serifs; }
  if (s.terminals !== DEFAULT_PARAMS.terminals) o.caps = s.terminals === 'Rounded' ? 'round' : 'butt';
  if (s.monospaced !== DEFAULT_PARAMS.monospaced) o.mono = !!s.monospaced;
  return o;
}
// every pen setting for an app design (a follow-up starts from the font the person just made)
function fullPen(d) {
  return { stem: Math.round(40 + (clamp(d.stem, 0.18, 0.86) - 0.18) / 0.68 * 120), width: d.width, contrast: clamp(d.contrast, 0, 0.8), xHeight: Math.round(700 * d.xHeight), spacing: d.spacing,
    slab: !!d.serifs, serifModels: !!d.serifs, caps: d.terminals === 'Rounded' ? 'round' : 'butt', mono: !!d.monospaced,
    aperture: clamp(d.openness ?? 0.3, -0.25, 0.45), square: clamp(d.squareness ?? 2, 2, 6), nib: clamp(d.stress ?? 0, -35, 35) * Math.PI / 180, nibDegrees: d.stress ?? 0,
    slant: d.slant || 0, italic: !!d.italic };
}
const appFromPen = p => ({
  stem: +clamp(0.18 + (p.stem - 40) / 120 * 0.68, 0.18, 0.86).toFixed(2), width: +clamp(p.width, 0.65, 1.4).toFixed(2), contrast: +clamp(p.contrast, 0.04, 0.68).toFixed(2),
  xHeight: +clamp(p.xHeight / 700, 0.62, 0.82).toFixed(2), spacing: +clamp(p.spacing, 0.82, 1.22).toFixed(2), serifs: !!p.slab, terminals: p.caps === 'round' ? 'Rounded' : 'Square', monospaced: !!p.mono,
  ...(p.aperture !== undefined ? { openness: +clamp(p.aperture, -0.25, 0.45).toFixed(2) } : {}), ...(p.square !== undefined ? { squareness: +clamp(p.square, 2, 6).toFixed(1) } : {}),
  ...(p.slant !== undefined ? { slant: +clamp(p.slant, -20, 20).toFixed(0), italic: !!p.italic } : {}),
  ...(p.nibDegrees !== undefined ? { stress: Math.round(clamp(p.nibDegrees, -35, 35)) } : {}),
});

// "wide letter spacing" is about the gaps between letters, not letter width: say it in the words both readers know.
const SPACE_WORDS = '(wide|wider|loose|looser|open|airy|generous|extra|increased|large|big|roomy)';
const TIGHT_WORDS = '(tight|tighter|close|closer|small|reduced|narrow|narrower|minimal)';
export function normalizeSpacing(t) {
  const sp = '(?:letter[- ]?spacing|letter[- ]?space|tracking|spacing|kerning)';
  return String(t)
    .replace(/\bsan[- ]serif\b/gi, 'sans serif')
    .replace(new RegExp(`\\b${SPACE_WORDS}\\s+${sp}\\b|\\b${sp}\\s+(?:is\\s+|that\\s+is\\s+)?${SPACE_WORDS}\\b`, 'gi'), 'open spacing')
    .replace(new RegExp(`\\b${TIGHT_WORDS}\\s+${sp}\\b|\\b${sp}\\s+(?:is\\s+|that\\s+is\\s+)?${TIGHT_WORDS}\\b`, 'gi'), 'tight spacing');
}
// Try another: when the words leave x-height, contrast or squareness open, step them a little so the button always shows a different font.
function vary(result, explicit) {
  const k = getVariant(); if (!k) return result;
  const pinned = new Set(explicit || []); if (pinned.has('xh')) pinned.add('xHeight');
  const pen = fullPen({ ...DEFAULT_PARAMS, ...result.settings }), picks = tryAnotherPicks(pen, [...pinned]);
  if (!picks.length) return result;
  const next = picks[(k - 1) % picks.length];
  const settings = { ...result.settings };
  if (next.xHeight !== pen.xHeight) settings.xHeight = +clamp(next.xHeight / 700, 0.62, 0.82).toFixed(2);
  if (next.contrast !== pen.contrast) settings.contrast = +clamp(next.contrast, 0.04, 0.68).toFixed(2);
  if (next.square !== pen.square) settings.squareness = +clamp(next.square, 2, 6).toFixed(1);
  return { ...result, settings };
}
// ---- the words reader (understand.js) decides; the older composer still reads "like <font>", openness, squareness, stress and x-height ----
let WORDS = new Words({ words: '', ranks: '', vals: '', phrases: {}, carrier: [], mood: [], remedy: [], empty: true }, FONT.known), ready = false, loadingWords = null; // direct words work at once; meanings and spelling join when the table is unpacked
export const repaired = text => understand(text, WORDS, FONT).text; // the request with its misspellings put right
export function warmWords() { return ready ? Promise.resolve() : loadingWords ||= (async () => {
  const bytes = Uint8Array.from(atob(PACKED), c => c.charCodeAt(0));
  const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  await new Promise(r => setTimeout(r, 0)); const data = JSON.parse(text); await new Promise(r => setTimeout(r, 0)); WORDS = await Words.load(data, FONT.known); ready = true; })(); }
const AXIS = { w: 'weight', W: 'width', c: 'contrast', s: 'spacing', f: 'serif', r: 'rounded', m: 'mono', i: 'italic' }, APPKEY = { w: 'stem', W: 'width', c: 'contrast', s: 'spacing', f: 'serifs', r: 'terminals', m: 'monospaced', i: 'slant' };
const ABOUT = /\b(it|it's|its|it'll|them|they|they're|these|this one|now|back|still|again|even|more|less|\w+er|the (letters?|lines?|strokes?|corners?|edges?|spacing|serifs?|weight|gaps?|feet|slant|curves?|whole thing|(thin|thick) \w+))\b/, ASK = /^\s*(can|could|would|will) you\b|^\s*(please )?(add|remove|lose|drop|make|give|take|push|pull|spread|squeeze|widen|stretch|tilt|round|sharpen|thicken|fatten|slim|loosen|tighten|straighten|dial|tone|beef|bump|cut|reduce|increase|try|keep|get rid|undo|soften|bring|put|turn|crank|amp|no more|not)\b/;
// a whole new idea names what the font is for, or starts like a description; everything else said after a font is about that font
const FRESH = /\b(a|an|another|new|different|some|need|want) (?!the |it |them |these |this |a (bit|little|touch|tad) )([a-z'-]+ ){0,6}(font|typeface|lettering|logo|letters|script|serif|sans|style)\b|\b(font|typeface|lettering|letters|logo|sign|something|poster|style) (for|like|that|to)\b|\bfor (a|an|my|our|the) |^\s*(an?) (?!(tiny|little|bit|touch|tad|hair|lot|smidge|notch))|\b(i'm|we're|i am|we are) (making|opening|designing|writing|starting|building)\b/;
// words that only make sense about something already there
const CUE = /\b(more|less|too|enough|bit|tad|little|touch|these|those|they|them|it|its|it's|this|than|instead|keep|same|still|version|rather|stop|lose|drop)\b|\b[a-z]{2,}(ier|yer)\b/;
function isFollow(t, u) { if (!FRESH.test(t) || (CUE.test(t) && t.trim().split(/\s+/).length < 25)) return true; const n = t.trim().split(/\s+/).length; if (n > 24) return false; const ask = ASK.test(t) || /\b(than (before|now|that|this)|as before|the last one|same (but|thing|font|one))\b/.test(t) || (u.excess && /\btoo [a-z]+/.test(t) && !/\bnot too\b/.test(t)); if (FRESH.test(t) && !(ask && n < 13)) return false; return ask || u.excess || isFollowUp(t) || (n < 17 && ABOUT.test(t)) || (n < 5 && (u.direct > 0 || /^\s*(no|without)\b/.test(t))) || /\btoo much\b/.test(t); }
// a real font's name in the request ("Playfair Display but easier to read"); an everyday word only counts when it is written as a name
function findFont(t) { const w = [...t.matchAll(/[A-Za-z0-9][A-Za-z0-9'-]*/g)].map(m => [m[0], m.index]);
  for (let n = 4; n > 0; n--) for (let i = 0; i + n <= w.length; i++) { const e = w[i + n - 1], raw = t.slice(w[i][1], e[1] + e[0].length), low = raw.toLowerCase(), key = familyKey(low); if (!key || /[^\w\s'-]/.test(raw)) continue;
    const led = /\b(like|than|as|to|of|on|by|for)\s+(the\s+)?$/i.test(t.slice(0, w[i][1])), cap = /^[A-Z]/.test(raw) && (i > 0 || n > 1); const plain = n === 1 && WORDS.map.has(low);
    if (n > 1 ? (isAlias(low) || cap || led) : isAlias(low) ? (!plain || led || (cap && low !== 'times')) : plain ? led && cap : low.length > 3 && (led || cap)) return { key, low, at: w[i][1], end: e[1] + e[0].length }; }
  return null; }
const PEN0 = fullPen(DEFAULT_PARAMS);
function composeFrom(prompt, hasCurrent, skip) {
  const hit = findFont(prompt), refText = hit && `like ${hit.low}`; if (hit) prompt = prompt.slice(0, hit.at) + ' # ' + prompt.slice(hit.end);
  let u = understand(prompt, WORDS, FONT); const refine = hasCurrent && isFollow(u.text, u); if (refine) u = understand(prompt, WORDS, FONT, { follow: true });
  const old = composeWords(u.text.replace(/\b(like|than|as|similar to|in the style of|based on|inspired by) (the )?# ?/g, ', ')), font = refText ? composeWords(refText) : null; if (font) { if (font.ref && /\b(opposite of|unlike|nothing like|not like|anything but|far from|isn't) (the )?#/.test(u.text)) font.ref = { ...font.ref, z: Object.fromEntries(Object.entries(font.ref.z).map(([k, v]) => [k, -0.8 * v])) }; old.ref = font.ref; old.why.push(...font.why); }
  const set = {}, strength = {}, why = [], extra = {};
  for (const a of ['aperture', 'square', 'stress', 'xh']) if (old.set[a] !== undefined) { set[a] = old.set[a]; strength[a] = old.strength[a]; why.push(...old.why.filter(w => w.axis === a)); }
  if (old.ref) why.push(...old.why.filter(w => w.axis === 'reference'));
  for (const a in u.set) { const x = u.set[a], k = AXIS[a]; if (!k || (x.guess && (skip?.has(APPKEY[a]) || false))) continue; const bool = FONT.bool.has(a);
    if (x.guess && refine && bool && Math.abs(x.k) < 0.4) continue;
    set[k] = bool ? x.v > 0 : x.v; strength[k] = x.k * (x.guess && refine ? 0.8 : 1); if (a === 'i') extra.lean = x.guess ? 'guess' : x.soften ? 'less' : 'said'; why.push({ axis: k, value: set[k], because: `"${x.because}"`, guess: !!x.guess, key: APPKEY[a] }); if (x.slab) extra.style = 'slab'; }
  const k = getVariant(); // Try another: lean on the guesses more, less, or differently, and nudge what nobody mentioned; what was said outright never moves
  if (k && !refine) { const step = [1, 0.45, 1.6, 0.25, 1.3]; ['weight', 'width', 'contrast', 'spacing'].forEach((a, i) => { const g = why.find(w => w.axis === a); if (g && !g.guess) return; const m = step[(k + i) % 5];
    if (g) strength[a] *= m; else if (!old.ref && u.cap[Object.keys(AXIS).find(x => AXIS[x] === a)] === undefined && (k + i) % 2) { set[a] = (k + i) % 4 === 1 ? 1 : -1; strength[a] = 0.3; } }); }
  for (const a in u.cap) { const k = AXIS[a]; if (set[k] === undefined && !refine) strength[k] = Math.min(strength[k] ?? 1, 0.5); }
  if (old.extra.style === 'slab' && set.serif !== false && (set.serif || set.mono)) extra.style = 'slab';
  if (extra.style && set.serif === undefined && !set.mono) delete extra.style;
  return { composed: { set, strength, ref: old.ref, why, rest: '', extra, refine }, u };
}
export function interpretBrief(prompt, base = DEFAULT_PARAMS, opts = {}) {
  const out = interpretBriefCore(prompt, base, opts);
  return vary(out.result, out.explicit);
}
const chipsOf = s => [s.classification, `${s.weight} weight intent`, `${Math.round(s.width * 100)}% width`, `${Math.round(s.stem * 100)}% stem setting`, `${Math.round(s.contrast * 100)}% contrast`, `${Math.round(s.spacing * 100)}% spacing`, String(s.terminals).toLowerCase() + ' terminals', ...(s.slant ? [`${s.slant} degree slant`] : [])];
const kindOf = (s, slab) => { s.classification = s.serifs ? (s.monospaced ? 'Monospace serif' : slab ? 'Slab serif' : 'Serif') : (s.monospaced ? 'Monospace sans' : 'Geometric sans'); s.serifStyle = s.serifs ? (slab ? 'Slab' : 'Simple') : 'None'; s.weight = Math.round(Math.min(900, Math.max(100, 100 + (s.stem - 0.18) / 0.68 * 800)) / 100) * 100; };
function interpretBriefCore(prompt, base, opts) {
  prompt = normalizeSpacing(prompt);
  const cur = opts.current ? fullPen(opts.current) : null, { composed, u } = composeFrom(prompt, !!cur, opts.skipMood);
  const app = interpretPrompt(u.text, base, { ...opts, noMood: true }), rd = read(u.text, { current: cur, composed, base: PEN0 }), notes = { heard: u.heard, fixes: u.fixes, understood: u.heard.length > 0 || !!rd.ref };
  if (rd.refine) { // a follow-up ("a little less round") changes only the font the person just made
    const now = appFromPen(rd.settings), was = appFromPen(cur), settings = { ...opts.current };
    for (const k of Object.keys(now)) if (now[k] !== was[k]) settings[k] = now[k];
    kindOf(settings, u.set.f ? !!u.set.f.slab : opts.current.serifStyle === 'Slab');
    const seen = new Set(), changes = [];
    for (const w of rd.why) { const c = { parameter: LABEL[w.axis] || w.axis, value: '', because: `Follow-up on your current font: ${w.because}.` }, key = c.parameter + c.because; if (!seen.has(key)) { seen.add(key); changes.push(c); } }
    const BACK = { stem: 'w', width: 'W', contrast: 'c', spacing: 's', serifs: 'f', terminals: 'r', monospaced: 'm', slant: 'i' }, moved = Object.keys(BACK).filter(k => settings[k] !== opts.current[k]);
    notes.reply = reply(u, { serifs: settings.serifs, slab: settings.serifStyle === 'Slab', mono: settings.monospaced, rounded: settings.terminals === 'Rounded' }, { follow: true, changed: moved.length > 0, only: new Set(moved.map(k => BACK[k])) });
    return { result: { ...app, ...notes, decisions: [], defaults: [], conflicts: [], notice: '', settings, changes, chips: chipsOf(settings), composer: rd.why, reference: rd.ref || null, refine: true }, explicit: rd.explicit };
  }
  const fromPen = appFromPen(rd.settings), settings = { ...app.settings }, decided = new Set(rd.why.map(w => w.axis));
  for (const k of ['stem', 'width', 'contrast', 'spacing', 'serifs', 'terminals', 'monospaced']) settings[k] = base[k] ?? DEFAULT_PARAMS[k];
  const keys = rd.ref ? Object.keys(fromPen) : [...decided].flatMap(a => KEYS[a] || []);
  for (const k of keys) if (fromPen[k] !== undefined) settings[k] = fromPen[k];
  const slab = settings.serifs && rd.settings.style === 'slab';
  kindOf(settings, slab);
  const changes = []; const say = { serif: ['with serifs', 'no serifs'], rounded: ['rounded ends', 'square ends'], mono: ['every letter the same width', 'normal widths'], italic: ['slanted', 'upright'], weight: ['heavier strokes', 'lighter strokes'], width: ['wider letters', 'narrower letters'], contrast: ['more thick and thin', 'more even strokes'], spacing: ['looser spacing', 'tighter spacing'] };
  for (const w of rd.why) { const up = w.value === true || w.value > 0, phrase = say[w.axis]?.[up ? 0 : 1] || ''; if (w.guess && settings[w.key] === (base[w.key] ?? DEFAULT_PARAMS[w.key])) continue;
    changes.push({ parameter: LABEL[w.axis] || w.axis, value: w.axis === 'reference' ? `like ${w.value}` : phrase, because: w.guess ? `Guessed from the feel of your words: ${w.because}.` : `Read from your words: ${w.because}.`, ...(w.guess ? { inferred: true, key: w.key } : {}) }); }
  const chips = chipsOf(settings);
  notes.reply = reply(u, { serifs: settings.serifs, slab, mono: settings.monospaced, rounded: settings.terminals === 'Rounded' }, { ref: rd.ref ? NAMES[rd.ref] || rd.ref : '' });
  return { result: { ...app, ...notes, settings, changes, chips, composer: rd.why, reference: rd.ref || null, both: rd.both || null, briefs: rd.briefs || null }, explicit: rd.explicit };
}

// "More like <font>" / "Less like <font>": step the current design a little toward (or away from) a named reference font.
// The caller keeps the returned shape numbers (z) and passes them back on the next press so repeated steps do not drift.
export function likeThis(design, name, dir, z0) {
  const refZ = familyZ(name); if (!refZ) return null;
  const pen = fullPen({ ...DEFAULT_PARAMS, ...design });
  const z = moreLikeThis(z0 || zFromSettings({ ...pen, style: pen.slab ? 'serif' : 'sans' }), refZ, dir < 0 ? -1 : 1, 0.4);
  const t = settingsFromZ(z), serif = t.style === 'serif';
  const next = { ...pen, stem: t.stem, width: t.width, contrast: t.contrast, xHeight: t.xHeight, spacing: t.spacing, mono: t.mono, caps: t.caps, slab: serif, serifModels: serif };
  const settings = { ...design, ...appFromPen(next) };
  const label = { stem: 'stroke thickness', width: 'width', contrast: 'stroke contrast', xHeight: 'x-height', spacing: 'spacing', serifs: 'serif structures', terminals: 'terminals' };
  const changes = Object.keys(label).filter(k => settings[k] !== design[k]).map(k => ({ parameter: label[k], value: `${design[k]} → ${settings[k]}`, because: `${dir < 0 ? 'less' : 'more'} like ${name}` }));
  return { settings, z, changes };
}


// The closest Google font to a design and how far away it is, as a multiple of the typical gap between two Google fonts
// (median nearest-neighbor distance across all 1,491 families, 0.846). Description only: no logos, no endorsement.
export function closestFont(design) {
  const pen = fullPen({ ...DEFAULT_PARAMS, ...design }), z = zFromSettings({ ...pen, style: pen.slab ? 'serif' : 'sans' });
  const v = METRICS.map(m => z[m]); let best = '', bd = 1e9;
  for (const k in FAMILIES) { const f = FAMILIES[k]; let d = 0; for (let i = 0; i < 13; i++) { const x = v[i] - f[i]; d += x * x; } if (d < bd) { bd = d; best = k; } }
  return { name: NAMES[best] || best, ratio: +(Math.sqrt(bd) / 0.846).toFixed(1) };
}

// The real open-license variable font that drives the letters (hybrid mode), for an app design; bold = the same design 300 heavier.
export function realBase(design, bold = false) {
  const pen = fullPen({ ...DEFAULT_PARAMS, ...design }), style = pen.slab ? (design.serifStyle === 'Slab' ? 'slab' : 'serif') : 'sans';
  return pickBase({ ...pen, style, bold });
}
