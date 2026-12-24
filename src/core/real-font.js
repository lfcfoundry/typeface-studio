// Writes the static font for a real-font design. The preview, the saved picture and the download all use these same bytes, so what is shown is what is saved.
import { instanceTTF } from '../engine/ttf-instance.js';
import { HAND, handFont } from '../engine/hand-font.js';
const sources = {};
const unpack = async url => { const bin = atob(url.slice(url.indexOf(',') + 1)), gz = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) gz[i] = bin.charCodeAt(i); const z = new DecompressionStream('gzip'), w = z.writable.getWriter(); w.write(gz).catch(() => {}); w.close().catch(() => {}); return new Uint8Array(await new Response(z.readable).arrayBuffer()); }; // no Blob: WebKitGTK cannot read one inside a worker
/** base: { id, variation, shape }. url is needed only the first time an id is used. */
export async function realFont(base, names, url) {
  if (HAND[base.id]) return handFont(base, names);
  if (url && !sources[base.id]) sources[base.id] = unpack(url);
  return instanceTTF(await sources[base.id], base.variation, { ...names, shape: base.shape });
}
