// Three clearly different fonts for one request. The first look is the closest match to the words (realBase);
// the others come from different font families that still respect what was asked (serifs or not, same width to every letter).
import { BASES, wghtFromStem } from './fontbase.js';
import { realBase, repaired } from '../core/brief.js';
import { styleOf, styleReady, nearness, feelWords } from '../core/style.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// kind: sans | serif | hand. tags: words in the request that make this family a better pick.
const POOL = {
  RobotoFlex: { kind: 'sans', tags: /clean|modern|app|tech|neutral|corporate|simple|poster|sign|ui|screen|business|futur|industrial/ },
  Nunito: { kind: 'sans', tags: /round|friendly|soft|warm|kid|child|story|play|cute|gentle|toy/ },
  Baloo2: { kind: 'sans', tags: /bubbl|chunk|kid|child|play|fun|toy|cartoon|cute|game|candy|party/ },
  JosefinSans: { kind: 'sans', tags: /elegant|vintage|retro|deco|fashion|thin|geometric|wedding|boutique|chic|classy/ },
  Oswald: { kind: 'sans', tags: /tall|narrow|condens|poster|concert|rock|headline|sport|bold|loud|news|impact/ },
  Fraunces: { kind: 'serif', tags: /warm|story|vintage|craft|coffee|bakery|soft|old|charm|cozy|organic/ },
  PlayfairDisplay: { kind: 'serif', tags: /elegant|wedding|luxur|fashion|magazine|invit|classy|fancy|refined|contrast/ },
  RobotoSerif: { kind: 'serif', tags: /book|read|report|formal|law|academic|news|serious|classic|bank/ },
  RobotoSlab: { kind: 'serif', tags: /slab|typewrit|western|sturdy|strong|sport|poster|college|industrial|bold/ },
  Caveat: { kind: 'hand', tags: /hand|handwrit|marker|note|sketch|doodle|casual|story|journal|diary|personal|chalk/ },
  DancingScript: { kind: 'hand', tags: /script|cursive|wedding|invit|signature|elegant|calligraph|romantic|love|flow/ },
};
// Looks drawn by Typeface Studio itself. They appear only when the words call for them, and then come first.
const DRAWN = {
  HandScript: /\b(wedding\w*|invit\w*|elegant|calligraph\w*|romantic|engag\w*|anniversary|bridal)\b/,
  HandBrush: /\b(bakery|bakeries|bread|pastry|pastries|cafe|café|coffee|diner|deli|shop sign|hand[- ]?painted|sign painter)\b/,
  HandBlade: /\b(horror|spooky|scary|creepy|halloween|haunt\w*|ghost\w*|zombie|thriller|sinister|eerie|monster)\b/,
};
const DRAWN_NAME = { HandScript: 'Drawn Script', HandBrush: 'Drawn Brush', HandBlade: 'Drawn Blade' };
const DRAWN_TEXT = { HandScript: 'The first one is a joined pen script, drawn by Typeface Studio.', HandBrush: 'The first one is a fat sign brush, drawn by Typeface Studio.', HandBlade: 'The first one is a ragged, carved title letter, drawn by Typeface Studio.' };
const KIND_TEXT = { hand: 'handwriting', serif: 'a serif font', sans: 'a sans font' };
// what the first look is, when the sentence about weight and serifs would describe something else
export const drawnText = (key, design) => { const id = String(key).split('|')[0], kind = POOL[id]?.kind; return DRAWN_TEXT[id] || (design && kind && !design.monospaced && kind !== (design.serifs ? 'serif' : 'sans') ? `The first one is ${KIND_TEXT[kind]}, picked for the feel of your words.` : ''); };
export const drawnFor = words => { const w = String(words).toLowerCase(); return /\b(no|not|without)\b[^,.]{0,20}\b(hand|script|cursive|horror|spooky)/.test(w) ? [] : Object.keys(DRAWN).filter(id => DRAWN[id].test(w)); };
const NAMED = /\b(hand|handwrit\w*|script|cursive|signature|calligraph\w*|marker|journal|diary|chalk)\b/;
const SOFT_HAND = /\b(story\w*|wedding|invit\w*|sketch\w*|doodle)\b/;
const NO_HAND = /\b(no|not|without)\b[^,.]{0,20}\b(hand|script|cursive)/;

export function lookFor(key, design, bold = false) {
  const [id, step = ''] = String(key).split('|');
  if (DRAWN[id]) {
    const wght = clamp(Math.round(wghtFromStem(stemOf(design)) + (bold ? 300 : 0) + (Number(step) || 0)), 200, 900);
    const italic = !!design.italic || design.slant > 0;
    const shape = { sx: clamp(design.width ?? 1, 0.7, 1.4), slant: italic ? clamp(design.slant || 8, 1, 20) : 0, track: +(((design.spacing ?? 1) - 1) * 0.12).toFixed(3) };
    return { id, key, name: DRAWN_NAME[id], license: 'MIT', author: 'LFC Foundry', axes: { wght: [200, 900] }, variation: { wght }, shape, italic, attribution: 'Drawn by Typeface Studio' };
  }
  const near = realBase(design, bold);
  if (near.id === id && !step) return { ...near, key };
  const b = BASES[id];
  if (!b) return { ...near, key: near.id };
  const asked = wghtFromStem(stemOf(design)) + (bold ? 300 : 0) + (Number(step) || 0);
  const variation = { wght: clamp(Math.round(asked), b.axes.wght[0], b.axes.wght[1]) };
  if (b.axes.wdth) variation.wdth = clamp(Math.round(100 * (design.width ?? 1)), b.axes.wdth[0], b.axes.wdth[1]);
  if (id === 'Fraunces') Object.assign(variation, { opsz: 72, SOFT: design.terminals === 'Rounded' ? 100 : 0 });
  const italic = !!design.italic || design.slant > 0, lean = italic ? clamp(design.slant || 10, 1, 20) : 0;
  // What the family has no axis for is drawn into the outlines, the same way as for the closest match.
  const shape = { sx: b.axes.wdth ? 1 : clamp(design.width ?? 1, 0.6, 1.5), contrast: +(Math.max(0, (design.contrast ?? 0.05) - 0.43) * 1.2).toFixed(3), slant: lean, track: +(((design.spacing ?? 1) - 1) * 0.12).toFixed(3) };
  return { id, ...b, key, variation, shape, italic, attribution: `Based on ${b.name} (${b.license}), ${b.author}` };
}
const stemOf = design => 40 + (clamp(design.stem ?? 0.46, 0.18, 0.86) - 0.18) / 0.68 * 120;

// Every look that fits, best first. page 0 starts with the closest match; "show others" walks further down the list.
export function rankLooks(design, words = '') {
  const w = words.toLowerCase(), near = realBase(design);
  // There is one same-width family, so its three looks differ in weight.
  if (design.monospaced) return ['RobotoMono', 'RobotoMono|220', 'RobotoMono|-150'];
  const hand = !NO_HAND.test(w) && NAMED.test(w), softHand = !NO_HAND.test(w) && SOFT_HAND.test(w);
  const want = hand ? 'hand' : design.serifs ? 'serif' : 'sans';
  const score = id => {
    const p = POOL[id], hits = w.match(new RegExp(p.tags.source, 'g'))?.length || 0;
    let s = hits * 2 + (p.kind === want ? 3 : 0);
    if (p.kind === 'hand' && !hand) s += softHand ? 2.5 : -20;
    if (p.kind === 'serif' && !design.serifs && !hand) s -= /\b(sans|no serifs?)\b/.test(w) ? 20 : 4;
    if (p.kind === 'sans' && design.serifs) s -= 20;
    if (design.width < 0.9 && (id === 'Oswald' || BASES[id].axes.wdth)) s += 2;
    if (design.width > 1.1 && BASES[id].axes.wdth) s += 2;
    // A family that cannot go as light or as heavy as asked would look wrong.
    const asked = wghtFromStem(stemOf(design)), [lo, hi] = BASES[id].axes.wght;
    if (asked < lo - 60 || asked > hi + 100) s -= 2.5;
    return s;
  };
  const rest = Object.keys(POOL).filter(id => score(id) > -10).sort((a, b) => score(b) - score(a));
  const first = hand ? rest[0] : near.id, drawn = drawnFor(w);
  return [...drawn, first, ...rest.filter(id => id !== first)];
}
const EVERY = { ...Object.fromEntries(Object.entries(POOL).map(([k, v]) => [k, v.kind])), HandScript: 'hand', HandBrush: 'hand', HandBlade: 'drawn' };
/** The feel of a request: { score, empty }. `off` holds the styles the person took away. */
export function feelOf(words, off) { if (!styleReady()) return null; const f = styleOf(repaired(words)); for (const t of off || []) f.score[t] = Math.min(0, f.score[t]); return { ...f, words: feelWords(f.score) }; }
// looks in order of how near their feel is to the request; what was asked outright (serifs, no script) is kept
function byFeel(words, off) {
  const f = feelOf(words, off); if (!f || f.empty) return null;
  const w = words.toLowerCase(), noHand = NO_HAND.test(w), sans = /\b(sans|(no|without) serifs?)\b/.test(w), serif = !sans && /\bserifs?\b/.test(w);
  const at = id => nearness(f.score, id) - ((noHand && EVERY[id] === 'hand') || (serif && EVERY[id] !== 'serif') || (sans && EVERY[id] !== 'sans') || (id === 'HandBlade' && f.score.Dis < .5) ? 2 : 0);
  return Object.keys(EVERY).map(id => [id, at(id)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
export function threeLooks(design, words, page = 0, off = null) {
  const all = (!design.monospaced && byFeel(words, off)) || rankLooks(design, words);
  return [0, 1, 2].map(i => all[(page * 3 + i) % all.length]);
}

const TOPIC = /\b(story\w*|wedding|concert|poster|kids?|bakery|coffee|code|coding|app|book|magazine|shop|game|school|garden|space|retro|vintage|sport\w*|party|diary|journal|menu|logo)\b/;
const PLAIN = new Set('a an the font typeface for of my with and or but not too very so to in on that this it is be me i want need make some more less like please clean bold thin heavy light tall narrow wide sans serif letters'.split(' '));
const cap = s => s[0].toUpperCase() + s.slice(1);
export function nameFor(words, design) {
  const w = String(words).toLowerCase(), list = w.match(/[a-z]+/g) || [];
  const topic = w.match(TOPIC)?.[0] || list.find(x => x.length > 2 && !PLAIN.has(x)) || 'my';
  return `${cap(topic)} ${design.monospaced ? 'Mono' : design.serifs ? 'Serif' : 'Sans'}`;
}
