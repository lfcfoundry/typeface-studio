import { openModel, machine, drawLetter, repairLetter, drawSigns, flaws, thickest, CHARS } from './engine.js';
import { handFont } from '../src/engine/hand-font.js';
let m, k;
function run(d) {
  if (d.model) { m = openModel(d.model); k = machine(m, d.module); return {}; }
  if (d.hand) return { bytes: new Uint8Array(handFont(d.hand, d.names)) };
  if (d.check) { let bad = 0; const th = []; k.code.set(d.z); for (const c of d.check) { k.letter(c); bad += flaws(k.map, CHARS[c]); th.push(thickest(k.map)); } return { bad, stem: th.sort((a, b) => a - b)[th.length >> 1] * 2 - 1 }; }
  if (d.signs) return { out: drawSigns(m, k, d.z, d.signs, d.hows, d.fx) };
  if (d.fix) return { out: d.fix.map(f => { const g = repairLetter(m, k, d.z, f.c, d.med, d.donors, f.cost, d.fx, d.heavier); return g && { c: f.c, code: CHARS.charCodeAt(f.c), ...g }; }) };
  return { out: d.letters.map(c => ({ c, code: CHARS.charCodeAt(c), ...drawLetter(m, k, d.z, c, d.fx) })) };
}
onmessage = e => { try { postMessage({ id: e.data.id, ...run(e.data) }); } catch (x) { postMessage({ id: e.data.id, error: String(x) }); } };
