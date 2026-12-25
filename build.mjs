// npm run build -> dist/typeface-studio.html: one file, works offline and from disk
import { build } from 'esbuild'; import { readFile, writeFile } from 'node:fs/promises';
const at = f => new URL(f, import.meta.url).pathname, o = { bundle: true, format: 'iife', write: false, minify: true, target: 'es2022' }, esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const w = await build({ ...o, entryPoints: [at('next/worker.js')] }), a = await build({ ...o, entryPoints: [at('next/app.js')], loader: { '.wasm': 'binary', '.bin': 'binary', '.deflate': 'binary', '.gz': 'dataurl' }, define: { 'process.env.NODE_ENV': '"production"', __WORKER__: JSON.stringify(w.outputFiles[0].text) } }), js = a.outputFiles[0].text;
if (/\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(/i.test(js) || /\bimport\s*\(/.test(js)) throw new Error('The app must not reach the network.');
const notice = `<details class="notice"><summary>Software notices</summary><p>The drawing model was trained by this project on open fonts from Google Fonts. No font from there is included.</p><p>fontsketch 0.1.0 (MIT)</p><pre>${esc(await readFile(at('node_modules/fontsketch/LICENSE'), 'utf8'))}</pre></details>`;
const html = (await readFile(at('next/index.html'), 'utf8')).replace('<!--NOTICE-->', () => notice).replace('/*APP*/', () => js.replaceAll('</script', '<\\/script'));
await writeFile(at('dist/typeface-studio.html'), html); console.log('Built dist/typeface-studio.html', Buffer.byteLength(html));
