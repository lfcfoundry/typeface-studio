import { openModel, machine, drawLetter, repairLetter, redraw, drawSigns, judge, twinOf, keep, CHARS } from './engine.js';
import { handFont } from '../src/engine/hand-font.js';
let m, k;
function run(d) {
  if (d.model) { m = openModel(d.model); k = machine(m, d.module); return {}; }
  if (d.hand) return { bytes: new Uint8Array(handFont(d.hand, d.names)) };
  if (d.check) { let bad = 0; const th = [], ink = []; for (const c of d.check) { k.code.set(d.z); const twin = twinOf(k, d.z, c); k.letter(c); keep(k, d.z, c); const l = judge(k, c, twin); bad += l.bad + Math.min(2, l.lost / 12); if (CHARS[c] === 'A') bad += Math.max(0, l.top - 21) * .8; /* very low capitals */ th.push(l.thick); ink.push(Math.log(l.ink + .01)); } const mean = ink.reduce((a, v) => a + v) / ink.length, uneven = Math.sqrt(ink.reduce((a, v) => a + (v - mean) ** 2, 0) / ink.length); return { bad: bad + Math.max(0, uneven - .08) * 25, uneven, stem: th.sort((a, b) => a - b)[th.length >> 1] * 2 - 1 }; }
  if (d.signs) return { out: drawSigns(m, k, d.z, d.signs, d.hows, d.fx, d.soft) };
  if (d.swap) return { out: d.swap.map(([c, i]) => ({ c, code: CHARS.charCodeAt(c), ...redraw(m, k, d.z, c, i, d.donors, d.usual, d.heavier, d.fx) })) };
  if (d.fix) return { out: d.fix.map(f => { const g = repairLetter(m, k, d.z, f, d.usual, d.donors, d.fx, d.heavier); return g && { c: f.c, code: CHARS.charCodeAt(f.c), ...g }; }) };
  return { out: d.letters.map(c => ({ c, code: CHARS.charCodeAt(c), ...drawLetter(m, k, d.z, c, d.fx) })) };
}
onmessage = e => { try { postMessage({ id: e.data.id, ...run(e.data) }); } catch (x) { postMessage({ id: e.data.id, error: String(x) }); } };
