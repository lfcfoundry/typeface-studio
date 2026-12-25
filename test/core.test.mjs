import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject,serializeProject,deserializeProject,validateProject } from '../src/core/model.js';
import { interpretPrompt } from '../src/core/prompt.js';
import { interpretBrief } from '../src/core/brief.js';
import { generateFamily,PRINTABLE_ASCII,validateGlyph } from '../src/core/generator.js';
import { editGlyphPoint,editMetrics,restoreGenerated } from '../src/core/editor.js';
import { buildFont } from '../src/core/font-export.js';
import { saveProject,loadLatestProject } from '../src/core/persistence.js';
import { missingCodepoints } from '../src/core/coverage.js';
import { parseFont } from 'fontsketch/core';
import { DEFAULT_PARAMS } from '../src/core/model.js';
import { initMood } from '../src/core/mood.js';
await initMood();

function generated(prompt='A rounded geometric sans with wide proportions'){const p=createProject({family:'Test Foundry',prompt});p.design={...p.design,...interpretPrompt(prompt).settings};return generateFamily(p);}

test('project schema round-trips and rejects malformed imports',()=>{const p=generated();const text=serializeProject(p);assert.deepEqual(validateProject(deserializeProject(text)),[]);assert.throws(()=>deserializeProject('{broken'),/valid project JSON/);assert.match(validateProject({...p,schemaVersion:99})[0],/Unsupported project version/);});
test('prompt interpretation is deterministic and does not classify incidental words as unknown',()=>{const text='A geometric sans-serif for screen use that can scale well in headers.';const a=interpretPrompt(text);const b=interpretPrompt(text);assert.deepEqual(a,b);assert.deepEqual(a.unknown,[]);assert.equal(a.notice,'');assert.ok(a.recognizedTerms.some(x=>x.includes('geometric')));assert.ok(a.recognizedTerms.includes('sans-serif'));assert.ok(!a.recognizedTerms.some(x=>['screen','can','scale','well','headers'].includes(x)));});
test('short natural-language briefs map to real shared parameters',()=>{const p=interpretPrompt('A friendly rounded, condensed sans for small screens.');assert.equal(p.settings.classification,'Geometric sans');assert.equal(p.settings.width,.72);assert.equal(p.settings.roundness,.78);assert.equal(p.settings.terminals,'Rounded');assert.ok(p.changes.some(x=>x.parameter==='width'));assert.ok(p.changes.some(x=>x.parameter==='corner softness'));});
test('detailed editorial description reports implemented and unsupported instructions separately',()=>{const p=interpretPrompt('An elegant editorial serif with high contrast, generous proportions, open counters, refined bracketed serifs, and relaxed spacing.');assert.equal(p.settings.serifs,true);assert.equal(p.settings.contrast,.62);assert.equal(p.settings.width,1.24);assert.equal(p.settings.spacing,1.22);assert.ok(p.approximations.some(x=>x.concept==='Serif'));assert.ok(p.approximations.some(x=>x.concept==='Counter / aperture shape'));assert.ok(p.unsupported.some(x=>x.concept==='Specialized terminals / bracketed serifs'));assert.ok(p.unsupported.some(x=>x.concept==='Stylistic tone'));});
test('geometric sans description resolves proportions, construction and stroke vocabulary',()=>{const p=interpretPrompt('A geometric sans with circular forms, wide proportions, low-contrast strokes, and generous spacing.');assert.equal(p.settings.classification,'Geometric sans');assert.equal(p.settings.character,'Geometric');assert.equal(p.settings.width,1.24);assert.equal(p.settings.contrast,.04);assert.equal(p.settings.spacing,1.22);assert.equal(p.settings.roundness,.78);});
test('humanist brief is recognized but explicitly not represented as humanist glyph construction',()=>{const p=interpretPrompt('A warm humanist sans with open apertures, calligraphic stress, and angled terminals.');assert.ok(p.unsupported.some(x=>x.concept==='Humanist / organic construction'));assert.ok(p.unsupported.some(x=>x.concept==='Specialized terminals / bracketed serifs'));assert.equal(p.settings.classification,'Geometric sans');assert.equal(p.settings.character,'Geometric');assert.equal(p.settings.serifs,false);});
test('condensed display brief changes width and clearly labels display as an approximation',()=>{const p=interpretPrompt('A condensed display typeface with heavy stems for headlines.');assert.equal(p.settings.width,.72);assert.equal(p.settings.stem,.68);assert.ok(p.approximations.some(x=>x.concept==='Display / heading use'));assert.ok(p.changes.some(x=>x.parameter==='width'));});
test('high-contrast serif brief selects real outline construction settings',()=>{const p=interpretPrompt('A high-contrast serif typeface with refined bracketed serifs.');assert.equal(p.settings.serifs,true);assert.equal(p.settings.serifStyle,'Simple');assert.equal(p.settings.contrast,.62);assert.ok(p.unsupported.some(x=>x.concept==='Specialized terminals / bracketed serifs'));});
test('vague briefs leave unsupported dimensions at defaults without spurious word warnings',()=>{const p=interpretPrompt('A thoughtful typeface that feels calm and balanced for all kinds of writing.');assert.deepEqual(p.unknown,[]);assert.equal(p.notice,'');assert.ok(p.defaults.length>=9);assert.deepEqual(p.unknown,[]);});
test('ordinary words such as screen, can, scale, well, and header are not design errors',()=>{const p=interpretPrompt('A typeface for the screen that can scale well and fit a header.');assert.deepEqual(p.unknown,[]);assert.equal(p.notice,'');assert.equal(p.decisions.length,0);assert.ok(p.defaults.length>0);});
test('contradictory directions are reported and the last explicit direction wins',()=>{const p=interpretPrompt('A wide but condensed sans with rounded, then angular terminals.');assert.equal(p.settings.width,.72);assert.equal(p.settings.terminals,'Square');assert.equal(p.settings.roundness,.04);assert.ok(p.conflicts.some(x=>x.key==='width'));assert.ok(p.conflicts.some(x=>x.key==='roundness'));});
test('negated descriptors are not applied as positive instructions',()=>{const p=interpretPrompt('Not too wide, not rounded, and without humanist construction.');assert.equal(p.settings.width,1);assert.equal(p.settings.roundness,.16);assert.equal(p.settings.terminals,'Square');assert.equal(p.unsupported.length,0);});
test('weight vocabulary controls stroke thickness and character mappings stay explicit',()=>{const thin=interpretPrompt('A thin monoline sans');const semibold=interpretPrompt('A semibold geometric sans');const black=interpretPrompt('A black weight typeface');assert.equal(thin.settings.stem,.24);assert.equal(thin.settings.contrast,.04);assert.equal(semibold.settings.stem,.57);assert.equal(black.settings.stem,.8);const modern=interpretPrompt('A modern typeface');assert.ok(modern.unsupported.some(x=>x.concept==='Stylistic tone'));});
test('generator changes actual width, weight, contrast, corners, spacing, serifs, and fixed-pitch metrics',()=>{const base=generated('A geometric sans'),narrow=generated('A condensed sans'),thin=generated('A thin sans'),heavy=generated('A heavy sans'),contrast=generated('A high-contrast sans'),rounded=generated('A rounded sans'),open=generated('A sans with open spacing'),serif=generated('A slab serif'),mono=generated('A monospaced sans');const bounds=g=>{const pts=g.contours.flat();return[Math.min(...pts.map(p=>p.x)),Math.max(...pts.map(p=>p.x)),Math.min(...pts.map(p=>p.y)),Math.max(...pts.map(p=>p.y))];};assert.ok(bounds(narrow.glyphs.u0041)[1]-bounds(narrow.glyphs.u0041)[0]<bounds(base.glyphs.u0041)[1]-bounds(base.glyphs.u0041)[0]);assert.ok(narrow.glyphs.u0041.advanceWidth<base.glyphs.u0041.advanceWidth);assert.notDeepEqual(heavy.glyphs.u0048.contours,thin.glyphs.u0048.contours);assert.ok(heavy.glyphs.u0048.advanceWidth<thin.glyphs.u0048.advanceWidth,'bold letters are spaced tighter, as in real fonts');assert.notDeepEqual(contrast.glyphs.u004f.contours,base.glyphs.u004f.contours);assert.notDeepEqual(rounded.glyphs.u004f.contours,base.glyphs.u004f.contours);assert.ok(open.glyphs.u0041.advanceWidth>base.glyphs.u0041.advanceWidth);assert.notDeepEqual(serif.glyphs.u0048.contours,base.glyphs.u0048.contours);const advances=mono.glyphOrder.filter(id=>mono.glyphs[id].unicode!==null&&mono.glyphs[id].unicode<=126).map(id=>mono.glyphs[id].advanceWidth);assert.equal(new Set(advances).size,1);for(const id of serif.glyphOrder)assert.deepEqual(validateGlyph(serif.glyphs[id]),[]);});
test('exported TTF bytes preserve interpreted width, weight, contrast, serif contours, and monospaced advances',()=>{const base=buildFont(generated('A geometric sans')),narrow=buildFont(generated('A condensed sans')),thin=buildFont(generated('A thin sans')),heavy=buildFont(generated('A heavy sans')),contrast=buildFont(generated('A high-contrast sans')),serif=buildFont(generated('A high-contrast serif')),mono=buildFont(generated('A monospaced sans'));const parsedBase=parseFont(base.bytes),parsedNarrow=parseFont(narrow.bytes),parsedThin=parseFont(thin.bytes),parsedHeavy=parseFont(heavy.bytes),parsedContrast=parseFont(contrast.bytes),parsedSerif=parseFont(serif.bytes),parsedMono=parseFont(mono.bytes);assert.ok(parsedNarrow.glyphs.A.advanceWidth<parsedBase.glyphs.A.advanceWidth);assert.notDeepEqual(parsedNarrow.glyphs.A.contours,parsedBase.glyphs.A.contours);assert.ok(heavy.bytes.length>thin.bytes.length||parsedHeavy.glyphs.A.advanceWidth>parsedThin.glyphs.A.advanceWidth);assert.notDeepEqual(parsedContrast.glyphs.O.contours,parsedBase.glyphs.O.contours);assert.notDeepEqual(parsedSerif.glyphs.H.contours,parsedBase.glyphs.H.contours);assert.notDeepEqual(parsedSerif.glyphs.O.contours,parsedBase.glyphs.O.contours);const advances=Object.values(parsedMono.glyphs).filter(g=>g.unicodes.some(cp=>cp>=32&&cp<=126)).map(g=>g.advanceWidth);assert.equal(new Set(advances).size,1);});
test('generator covers printable ASCII and gives deterministic geometry',()=>{const a=generated(),b=generated();assert.equal(a.glyphOrder.length,332);assert.ok(a.glyphs.u00e9&&a.glyphs.u20ac&&a.glyphs.u2019&&a.glyphs.u00df,'accents, euro, curly quote, sharp s');assert.equal(a.glyphOrder[0],'notdef');assert.equal(a.glyphOrder.filter(id=>a.glyphs[id].unicode>=32&&a.glyphs[id].unicode<=126).length,95);assert.deepEqual(a.glyphs.u0041.contours,b.glyphs.u0041.contours);assert.equal(PRINTABLE_ASCII.length,95);for(const id of a.glyphOrder)assert.deepEqual(validateGlyph(a.glyphs[id]),[]);});
test('manual outline and metric edits survive generation and can be restored',()=>{const p=generated(),old=p.glyphs.u0041;const point=old.contours[0][0];let edited=editGlyphPoint(old,0,0,point.x+5,point.y);edited=editMetrics(edited,{advanceWidth:edited.advanceWidth+10});p.glyphs.u0041=edited;generateFamily(p);assert.equal(p.glyphs.u0041.manualEdited,true);assert.equal(p.glyphs.u0041.advanceWidth,edited.advanceWidth);assert.equal(restoreGenerated(p.glyphs.u0041).manualEdited,false);});
test('side-bearing controls change actual outline bounds and advance metrics',()=>{const p=generated(),g=p.glyphs.u0041,xs=g.contours.flat().map(p=>p.x),min=Math.min(...xs),max=Math.max(...xs);const moved=editMetrics(g,{leftSideBearing:min+12});assert.equal(Math.min(...moved.contours.flat().map(p=>p.x)),min+12);const spaced=editMetrics(g,{rightSideBearing:g.rightSideBearing+18});assert.equal(spaced.advanceWidth,g.advanceWidth+18);assert.equal(spaced.rightSideBearing,g.rightSideBearing+18);assert.equal(restoreGenerated(spaced).advanceWidth,g.generatedAdvanceWidth);});
test('IndexedDB persistence adapter saves and restores the latest project',async()=>{const original=globalThis.indexedDB,rows=new Map();globalThis.indexedDB={open(){const req={};queueMicrotask(()=>{const db={objectStoreNames:{contains:()=>true},createObjectStore(){},close(){},transaction(){const tx={objectStore(){return{put(v){rows.set(v.id,structuredClone(v));queueMicrotask(()=>tx.oncomplete?.());},getAll(){const r={};queueMicrotask(()=>{r.result=[...rows.values()];r.onsuccess?.();});return r;}};}};return tx;}};req.result=db;req.onupgradeneeded?.();req.onsuccess?.();});return req;}};try{const first=generated();await saveProject(first);const restored=await loadLatestProject();assert.equal(restored.metadata.family,'Test Foundry');assert.equal(restored.glyphs.u0041.unicode,65);}finally{globalThis.indexedDB=original;}});
test('Regular and Bold compile to distinct self-parsing TrueType fonts',()=>{const p=generated();for(const style of ['Regular','Bold']){const out=buildFont(p,style);assert.equal(out.bytes[0],0);assert.equal(out.bytes[1],1);assert.equal(out.checksumsVerified,true);const parsed=parseFont(out.bytes);assert.equal(parsed.meta.family,'Test Foundry');assert.equal(parsed.meta.style,style);assert.equal(Object.keys(parsed.glyphs).length,332);assert.deepEqual(parsed.glyphs.A.unicodes,[65]);assert.ok(parsed.glyphs.A.contours.length>0);assert.equal(parsed.glyphs.space.contours.length,0);}});
test('mood layer fills only settings the explicit words left alone and marks each guess inferred',()=>{
  const p=interpretBrief('An elegant wedding invitation typeface');
  assert.ok(p.changes.some(c=>c.inferred),'mood words should change something');
  assert.ok(p.changes.filter(c=>c.inferred).every(c=>/Guessed/.test(c.because)));
  const e=interpretBrief('A condensed elegant wedding invitation typeface');
  assert.ok(e.settings.width<.9,'explicit condensed beats the mood layer');
  assert.ok(!e.changes.some(c=>c.inferred&&c.parameter==='Width'));
});

test('brief reader: negation, degree words, but-clauses and font references decide settings with reasons',()=>{
  const heavy=interpretBrief('A heavy poster font');const limited=interpretBrief('Not too heavy, with serifs');
  assert.ok(limited.settings.stem<heavy.settings.stem);assert.equal(limited.settings.serifs,true);
  assert.ok(limited.changes.some(c=>/Read from your words/.test(c.because)));
  const cond=interpretBrief('Condensed but not too tight');assert.ok(cond.settings.width<1);
  const ref=interpretBrief('Like Futura but a bit bolder');assert.equal(ref.reference,'jost');assert.equal(ref.settings.serifs,false);
  const plain=interpretBrief('A thoughtful typeface for all kinds of writing');assert.deepEqual(plain.composer??[],[]);
});
test('brief reader maps openness, squareness and stress words to the new sliders',()=>{
  const sq=interpretBrief('A squarish techno font');assert.ok(sq.settings.squareness>2);
  const op=interpretBrief('Open letterforms');assert.ok(op.settings.openness>0.3);
  const st=interpretBrief('Calligraphic with tilted stress');assert.ok(st.settings.stress>0);
});

test('Try another picks a different set of reference fonts', async () => {
  const { setVariant } = await import('../src/core/mood.js');
  await initMood();
  setVariant(0); const a = interpretBrief('a warm friendly storybook font', DEFAULT_PARAMS, {});
  setVariant(2); const b = interpretPrompt('a warm friendly storybook font', DEFAULT_PARAMS, {});
  setVariant(0);
  assert.notDeepEqual(a.settings, b.settings);
});

test('letter-spacing words change spacing, not letter width', async () => {
  await initMood();
  const a = interpretBrief('wide letter spacing, light weight', DEFAULT_PARAMS, {});
  assert.ok(a.settings.spacing > 1.05);
  assert.equal(a.settings.width, 1);
  const b = interpretBrief('tight letter spacing', DEFAULT_PARAMS, {});
  assert.ok(b.settings.spacing < 0.95);
  assert.equal(b.settings.width, 1);
});

test('round 9: slant words, theme recipes and a slanted font build', async () => {
  await initMood();
  // owner 2026.11.07: wedding or invitation briefs are no longer forced italic; italic only with script-like words
  const plain = interpretBrief('an elegant serif for wedding invitations', DEFAULT_PARAMS, {});
  assert.ok(!plain.settings.italic && !(plain.settings.slant > 0), 'plain wedding brief stays upright');
  const w = interpretBrief('a calligraphy script for a wedding invitation', DEFAULT_PARAMS, {});
  assert.ok(w.settings.slant > 0 && w.settings.italic && w.settings.serifs);
  const up = interpretBrief('upright bold wedding invitation', DEFAULT_PARAMS, {});
  assert.equal(up.settings.slant, 0);
  const p = createProject({ family: 'Slanted', prompt: 'a calligraphy script for a wedding invitation' });
  p.design = { ...p.design, ...w.settings };
  const fam = generateFamily(p);
  Object.assign(p, fam);
  const font = buildFont(p, 'Regular');
  assert.ok(font.bytes.length > 5000);
});

test('blackletter and stencil requests are reported as not generated', async () => {
  await initMood();
  for (const w of ['a gothic blackletter', 'army stencil font', 'graffiti tag style']) {
    const r = interpretBrief(w, DEFAULT_PARAMS, {});
    assert.ok(r.unsupported.length > 0, w);
  }
});

test('round 10: follow-up words change the current font, friendly words round the ends', async () => {
  await initMood();
  const first = interpretBrief('a calm wide font for a spa', DEFAULT_PARAMS, {});
  const cur = { ...DEFAULT_PARAMS, ...first.settings };
  const bolder = interpretBrief('twice as bold', DEFAULT_PARAMS, { current: cur });
  assert.ok(bolder.refine && bolder.settings.stem > cur.stem);
  assert.equal(bolder.settings.width, cur.width);
  assert.equal(bolder.settings.spacing, cur.spacing);
  const fresh = interpretBrief('twice as bold', DEFAULT_PARAMS, {});
  assert.ok(!fresh.refine);
  const cute = interpretBrief('cute but not childish', DEFAULT_PARAMS, {});
  assert.equal(cute.settings.terminals, 'Rounded');
});

test('Try another changes the font even when the words pin every setting', async () => {
  const { setVariant } = await import('../src/core/mood.js');
  await initMood();
  setVariant(0); const a = interpretBrief('a thin light elegant font', DEFAULT_PARAMS, {});
  setVariant(1); const b = interpretBrief('a thin light elegant font', DEFAULT_PARAMS, {});
  setVariant(0);
  assert.notDeepEqual(a.settings, b.settings);
  assert.equal(a.settings.stem, b.settings.stem);
  assert.equal(a.settings.width, b.settings.width);
});

test('stepping the Try another number back returns the earlier font', async () => {
  const { setVariant } = await import('../src/core/mood.js');
  await initMood();
  setVariant(0); const a = interpretBrief('a warm friendly storybook font', DEFAULT_PARAMS, {});
  setVariant(2); interpretBrief('a warm friendly storybook font', DEFAULT_PARAMS, {});
  setVariant(0); const again = interpretBrief('a warm friendly storybook font', DEFAULT_PARAMS, {});
  assert.deepEqual(a.settings, again.settings);
});

import { likeThis } from '../src/core/brief.js';
test('more like Playfair turns a plain sans toward serif with more contrast; less moves back; unknown font is null', () => {
  const d = { ...DEFAULT_PARAMS };
  let z = null, cur = d, first;
  for (let i = 0; i < 3; i++) { const r = likeThis(cur, 'Playfair Display', 1, z); z = r.z; cur = { ...cur, ...r.settings }; if (!i) first = r; }
  assert.ok(cur.contrast > d.contrast); assert.equal(cur.serifs, true);
  const back = likeThis(cur, 'Playfair Display', -1, z); assert.ok(back.settings.contrast < cur.contrast);
  assert.equal(likeThis(d, 'Not A Real Font', 1, null), null);
});

test('a fixed-width request does not turn on serifs by itself', () => {
  const m = interpretBrief('a monospaced font for code').settings; assert.equal(m.monospaced, true); assert.equal(m.serifs, false);
  const both = interpretBrief('a monospaced font with serifs').settings; assert.equal(both.monospaced, true); assert.equal(both.serifs, true);
});
test('words reader: complaints turn the setting around, spelling is repaired, unclear requests ask back', () => {
  const cur = { ...DEFAULT_PARAMS, ...interpretBrief('a wide heavy serif font').settings }, say = t => interpretBrief(t, DEFAULT_PARAMS, { current: cur });
  assert.ok(say('too heavy').settings.stem < cur.stem); assert.ok(say('way too wide now').settings.width < cur.width); assert.equal(say('lose the serifs').settings.serifs, false);
  assert.ok(say('the letters are too close together').settings.spacing > cur.spacing); assert.equal(say('too heavy').settings.width, cur.width);
  assert.equal(interpretBrief('anything except monospace').settings.monospaced, false);
  const typo = interpretBrief('chuncky bubbel letters'); assert.equal(typo.settings.terminals, 'Rounded'); assert.ok(typo.settings.stem > 0.6); assert.equal(typo.fixes.length, 2);
  assert.equal(interpretBrief('a font for Zorblax').fixes.length, 0);
  assert.ok(interpretBrief('xqzptl').reply.ask); assert.ok(!interpretBrief('like marshmallows').reply.ask);
  for (const b of say('too heavy').reply.buttons) assert.ok(say(b).refine, b + ' is read as a change to the current font');
});

test('"san serif" (a common misspelling) reads as sans serif, not Serif', () => {
  const r = interpretBrief('a san serif font'), s = r.settings || r.result?.settings, c = r.chips || r.result?.chips;
  assert.equal(s.serifs, false); assert.notEqual(c[0], 'Serif');
});

test('chips describe the final font when the reader overrides the word rules', async () => {
  const { warmMood } = await import('../src/core/mood.js'); if (warmMood) await warmMood();
  for (const brief of ['Bubble letters', 'easy to read for dyslexia']) {
    const r = interpretBrief(brief), s = r.settings;
    assert.ok(r.chips.includes(`${Math.round(s.width * 100)}% width`), brief + ' width chip');
    assert.ok(r.chips.includes(`${Math.round(s.stem * 100)}% stem setting`), brief + ' stem chip');
    assert.ok(r.chips.includes(`${s.weight} weight intent`), brief + ' weight chip');
    assert.ok(r.chips.includes(String(s.terminals).toLowerCase() + ' terminals'), brief + ' terminals chip');
  }
  const b = interpretBrief('Bubble letters');
  assert.ok(b.settings.weight >= 700 && b.settings.width > 1.1, 'bubble is bold and wide');
});

test('"both serif and sans" returns two groups, one serif and one sans', async () => {
  const { warmMood } = await import('../src/core/mood.js'); if (warmMood) await warmMood();
  const r = interpretBrief('a warm font, both serif and sans');
  assert.deepEqual(r.both, ['serif', 'sans']);
  const a = interpretBrief(r.briefs.serif), b = interpretBrief(r.briefs.sans);
  assert.equal(a.settings.serifs, true);
  assert.equal(b.settings.serifs, false);
  assert.ok(!interpretBrief('a warm font').both);
});

test('closest Google font names a real family with a distance', async () => {
  const { closestFont } = await import('../src/core/brief.js');
  const c = closestFont({});
  assert.match(c.name, /^[A-Za-z0-9][A-Za-z0-9 ]*$/);
  assert.ok(c.ratio >= 0 && c.ratio < 20);
});

test('real font base: serif, sans, mono and bold map to open-license variable fonts', async () => {
  const { realBase } = await import('../src/core/brief.js');
  const sans = realBase({}), serif = realBase({ serifs: true, serifStyle: 'Simple' }), mono = realBase({ monospaced: true }), bold = realBase({}, true);
  assert.equal(sans.id, 'RobotoFlex'); assert.ok(['RobotoSerif', 'Fraunces'].includes(serif.id)); assert.equal(mono.id, 'RobotoMono');
  assert.ok(bold.variation.wght > sans.variation.wght);
  assert.match(sans.attribution, /Based on Roboto Flex \(SIL OFL 1\.1\)/);
});

test('the app wires the font group switch and resets it on Make', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.ok(src.includes("case'group':{forgetChanges();S.refBase=null;S.group="), 'group switch handler present');
  assert.ok(/case'make':\{[^}]*S\.group=null;/.test(src), 'Make resets the group');
});

test('the app wires the Real font and Drawn letters switch', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.ok(src.includes("case'letters':{S.letters="), 'letters switch handler present');
});

test('switching to Drawn letters rebuilds the drawn preview and keeps its font family', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.ok(src.includes("S.letters==='drawn'&&S.project.glyphOrder.length?refreshPreview():applyReal()"), 'switch recompiles the drawn preview');
  assert.ok(src.includes('S.drawn={r:r.family,b:b.family}'), 'drawn family names are remembered');
});

test('without extras the drawn set stays at 95 letters plus the accent example', () => {
  const p = createProject({ family: 'Test Foundry', prompt: 'a sans' }); p.design = { ...p.design, ...interpretPrompt('a sans').settings, noExtras: true };
  assert.equal(generateFamily(p).glyphOrder.length, 98);
});

test('extended glyphs can be added to a saved project, kept on regeneration, and exported with Unicode mappings', () => {
  const project = createProject({ family: 'Extended Test', prompt: 'a rounded sans' });
  project.design = { ...project.design, ...interpretPrompt(project.description.original).settings, noExtras: true };
  generateFamily(project);
  assert.equal(project.glyphOrder.length, 98);
  project.glyphs.u0041.manualEdited = true;

  const expanded = structuredClone(project);
  expanded.design.noExtras = false;
  generateFamily(expanded, { replaceManual: false });
  assert.equal(expanded.glyphOrder.length, 332);
  assert.equal(expanded.design.noExtras, false);
  assert.equal(expanded.glyphs.u0041.manualEdited, true);
  for (const ch of Array.from('Crème brûlée · façade · ø Ø · Ł ł · €')) {
    if (/\s/.test(ch)) continue;
    assert.ok(expanded.glyphOrder.some(id => expanded.glyphs[id].unicode === ch.codePointAt(0)), `missing ${ch}`);
  }

  const restored = deserializeProject(serializeProject(expanded));
  assert.equal(restored.glyphOrder.length, 332);
  const parsed = parseFont(buildFont(restored, 'Regular').bytes);
  const unicode = new Set(Object.values(parsed.glyphs).flatMap(g => g.unicodes || []));
  assert.equal(unicode.size, 331, 'exported cmap contains all 331 mapped codepoints');
  for (let cp=0x00a0;cp<=0x017f;cp++) assert.ok(unicode.has(cp), `exported cmap retains U+${cp.toString(16)}`);
  for (const cp of [0x2011,0x2013,0x2014,0x2018,0x2019,0x201a,0x201c,0x201d,0x201e,0x2022,0x2026,0x20ac]) assert.ok(unicode.has(cp), `exported cmap retains U+${cp.toString(16)}`);
  assert.ok(unicode.has(0x0141), 'exported cmap retains the Polish L-stroke mapping');

  generateFamily(restored, { replaceManual: false });
  assert.equal(restored.glyphOrder.length, 332, 'regeneration keeps the expanded inventory');
  assert.equal(restored.glyphs.u0041.manualEdited, true, 'regeneration keeps the manual glyph edit');
});

test('the preview exposes the extended-set action and specimen coverage status', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.ok(src.includes('id="specimenCoverage"'), 'specimen status is present');
  assert.ok(src.includes("case'add-extended-glyphs':addExtendedGlyphs()"), 'the add glyphs action is wired');
  assert.ok(src.includes("if(t.id==='specimen'){t.dataset.edited='1';fitSpecimen();updateSpecimenCoverage();}"), 'typing in the specimen refreshes coverage feedback');
  assert.ok(src.includes("S.letters=e.target.closest('[data-l]').dataset.l;updateSpecimenCoverage();"), 'switching to Drawn letters reveals the add action');
  assert.ok(src.includes("full.design.noExtras=false"), 'the full set is generated on demand');
  assert.ok(src.includes("S.project.design.noExtras=S.project.design.noExtras!==false"), 'regeneration retains the extended set');
});


test('specimen coverage treats decomposed accents as their precomposed glyph', () => {
  const supported = new Set([0x0065, 0x00e9, 0x0020]);
  assert.deepEqual(missingCodepoints('e\u0301', supported), []);
  assert.deepEqual(missingCodepoints('é🙂', supported), ['🙂']);
});

test('every width, weight, contrast and slant a person asks for changes the drawn real font', async () => {
  const { realBase } = await import('../src/core/brief.js');
  const drawn = d => { const b = realBase({ ...DEFAULT_PARAMS, ...d }); return JSON.stringify([b.id, b.variation, b.shape]); };
  for (const face of [{}, { terminals: 'Rounded' }, { serifs: true, serifStyle: 'Simple' }, { serifs: true, serifStyle: 'Slab' }, { serifs: true, serifStyle: 'Simple', contrast: 0.5 }, { monospaced: true }])
    for (const ask of [{ width: 0.8 }, { width: 1.25 }, { stem: 0.75 }, { stem: 0.25 }, { contrast: 0.35 }, { slant: 12 }, { spacing: 1.2 }])
      assert.notEqual(drawn({ ...face, ...ask }), drawn(face), JSON.stringify([face, ask]));
});

test('the real font file is reshaped where the font has no axis: wider, slanted, looser', async () => {
  const { readFile } = await import('node:fs/promises'), { gunzipSync } = await import('node:zlib'), { instanceTTF } = await import('../src/engine/ttf-instance.js');
  const metrics = b => { const d = new DataView(b.buffer, b.byteOffset, b.byteLength), T = {}; for (let i = 0; i < d.getUint16(4); i++) { const o = 12 + i * 16; T[String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3])] = d.getUint32(o + 8); }
    const n = d.getUint16(T.maxp + 4), adv = []; for (let g = 0; g < n; g++) adv.push(d.getUint16(T.hmtx + g * 4)); return { adv, box: [0, 2, 4, 6].map(k => d.getInt16(T.head + 36 + k)), upem: d.getUint16(T.head + 18) }; };
  for (const id of ['Nunito', 'Fraunces', 'RobotoSlab', 'RobotoMono']) {
    const src = new Uint8Array(gunzipSync(await readFile(new URL(`../src/fonts/${id}.ttf.gz`, import.meta.url)))), make = shape => metrics(instanceTTF(src, { wght: 500 }, { family: 'T', shape }));
    const plain = make(), same = make({ sx: 1, contrast: 0, slant: 0, track: 0 }), wide = make({ sx: 1.25 }), loose = make({ sx: 1, track: 0.05 }), lean = make({ sx: 1, slant: 12 });
    assert.deepEqual(same, plain); plain.adv.forEach((a, g) => { assert.ok(Math.abs(wide.adv[g] - a * 1.25) <= 1); assert.equal(loose.adv[g], a ? a + Math.round(0.05 * plain.upem) : 0); });
    assert.deepEqual(lean.adv, plain.adv); assert.ok(lean.box[2] - lean.box[0] > plain.box[2] - plain.box[0]); assert.ok(Math.abs(lean.box[3] - plain.box[3]) <= 2);
  }
});

test('a project file with text in place of a number is refused', () => {
  const text = 'wide', open = change => { const p = JSON.parse(JSON.stringify(createProject())); change(p); return deserializeProject(JSON.stringify(p)); };
  const glyph = extra => ({ id: 'notdef', name: '.notdef', unicode: null, advanceWidth: 500, outlines: [], ...extra });
  open(() => {}); open(p => { p.spacing.pairs['A|V'] = null; delete p.design.slant; }); open(p => { p.glyphOrder = ['notdef']; p.glyphs = { notdef: glyph({ contours: [[{ x: 0, y: 0, on: true }]] }) }; });
  assert.throws(() => open(p => { p.spacing.pairs['A|V'] = text; }), /Spacing pair A\|V must be a number/);
  for (const key of ['openness', 'squareness', 'stress', 'slant', 'weight']) assert.throws(() => open(p => { p.design[key] = text; }), new RegExp(`${key} must be a number`));
  for (const key of ['contours', 'generatedContours']) assert.throws(() => open(p => { p.glyphOrder = ['notdef']; p.glyphs = { notdef: glyph({ [key]: [[{ x: text, y: 0, on: true }]] }) }; }), /invalid contour/);
});

test('the drawn looks appear only when the words call for them and write a real font', async () => {
  const { rankLooks, lookFor, drawnFor } = await import('../src/engine/looks.js');
  const { handFont } = await import('../src/engine/hand-font.js');
  const { parseFont } = await import('fontsketch/core');
  const d = createProject().design;
  for (const [words, id] of [['wedding invitation', 'HandScript'], ['bakery sign', 'HandBrush'], ['spooky halloween poster', 'HandBlade']]) {
    assert.equal(rankLooks(d, words)[0], id);
    const font = parseFont(handFont(lookFor(id, d), { family: 'Proof', style: 'Regular' }));
    const have = new Set(Object.values(font.glyphs).flatMap(g => g.unicodes || []));
    for (const ch of 'AZaz09&?éłŹ ') assert.ok(have.has(ch.codePointAt(0)), `${id} lacks ${ch}`);
  }
  assert.deepEqual(drawnFor('a clean modern font for an app'), []);
});

test('the feel of a request weighs the whole phrase', async () => {
  const { warmMood } = await import('../src/core/mood.js'), { feelOf, threeLooks } = await import('../src/engine/looks.js'), { interpretBrief } = await import('../src/core/brief.js'), { DEFAULT_PARAMS } = await import('../src/core/model.js');
  await warmMood(); const has = (q, yes, no) => { const s = feelOf(q).score; for (const t of yes) assert.ok(s[t] >= .5, `${q}: ${t} is ${s[t]}`); for (const t of no) assert.ok(s[t] < .5, `${q}: ${t} is ${s[t]}`); };
  has('not elegant, just fun', ['Pla'], ['Sop', 'For']); has('haunting piano recital', ['Sop', 'Cal'], ['Dis', 'Rug']); has('modern minimalist wedding', ['Cal'], ['For', 'Rug']); has('kids birthday party', ['Pla', 'Hap'], ['Bus']); has('fnacy scrpit for weddng', ['Fan', 'For'], ['Rug']); has('playful without being childish', ['Pla'], ['Chi']);
  assert.equal(feelOf('something for the thing').empty, true); assert.ok(!feelOf('kids birthday party', new Set(['Pla'])).words.some(w => w[0] === 'Pla'));
  const first = q => threeLooks({ ...DEFAULT_PARAMS, ...interpretBrief(q).settings }, q)[0];
  assert.notEqual(first('haunting piano recital'), 'HandBlade'); assert.equal(first('scary horror movie'), 'HandBlade'); assert.equal(first('elegant wedding invitation'), 'HandScript');
});

test('a follow-up about serifs or script changes which fonts are offered', async () => {
  const { warmMood } = await import('../src/core/mood.js'), { threeLooks, askOf, askText } = await import('../src/engine/looks.js'), { interpretBrief } = await import('../src/core/brief.js');
  await warmMood();
  const serif = ['Fraunces', 'PlayfairDisplay', 'RobotoSerif', 'RobotoSlab'], hand = ['Caveat', 'DancingScript', 'HandScript', 'HandBrush'];
  const start = q => ({ ...DEFAULT_PARAMS, ...interpretBrief(q).settings });
  const then = (d, text) => { const p = interpretBrief(text, DEFAULT_PARAMS, { current: d }), next = { ...DEFAULT_PARAMS, ...p.settings, ask: d.ask }; next.ask = askOf(text, d, next, { refine: !!p.refine || !p.understood, heard: p.heard }); return next; };
  let q = 'kids birthday party', d = then(start(q), 'add serifs');
  assert.ok(threeLooks(d, q).every(k => serif.includes(k)), 'add serifs');
  d = then(d, 'bolder'); assert.ok(threeLooks(d, q).every(k => serif.includes(k)), 'serifs are kept by the next change');
  d = then(d, 'no serifs'); assert.ok(threeLooks(d, q).every(k => !serif.includes(k)), 'no serifs');
  q = 'elegant wedding invitation'; d = start(q); assert.ok(threeLooks(d, q).some(k => hand.includes(k)));
  const e = then(d, 'no script please'); assert.equal(e.monospaced, false); assert.ok(threeLooks(e, q).every(k => !hand.includes(k)), 'no script'); assert.match(askText(d.ask, e.ask), /No script/);
  assert.ok(threeLooks(then(e, 'make it handwritten'), q).every(k => hand.includes(k)), 'handwritten again');
  assert.equal(threeLooks(then(d, 'bolder'), q).join(), threeLooks(d, q).join(), 'a change of weight keeps the fonts');
});

test('a follow-up about the feel moves the feel, and one about shape leaves it alone', async () => {
  const { warmMood } = await import('../src/core/mood.js'), { feelOf, askOf, feltText } = await import('../src/engine/looks.js'), { interpretBrief } = await import('../src/core/brief.js');
  await warmMood();
  const after = (q, ...list) => { let d = { ...DEFAULT_PARAMS, ...interpretBrief(q).settings }; for (const t of list) { const p = interpretBrief(t, DEFAULT_PARAMS, { current: d }), e = { ...d, ...p.settings }; e.ask = askOf(t, d, e, { refine: !!p.refine || !p.understood, heard: p.heard }); d = e; } return d.ask; };
  const move = (q, tag, ...list) => feelOf(q, null, after(q, ...list)).score[tag] - feelOf(q).score[tag];
  assert.ok(move('elegant wedding invitation', 'Fan', 'less fancy') < -.5);
  assert.ok(move('elegant wedding invitation', 'Pla', 'more playful') > .5);
  assert.ok(move('kids birthday party', 'Chi', 'too childish') < -.5);
  assert.ok(move('kids birthday party', 'Chi', 'too childish', 'bolder') < -.5, 'the next change keeps the feel');
  assert.match(feltText('wedding', null, after('wedding', 'less fancy')), /further from "fancy"/);
  for (const t of ['bolder', 'too squished', 'thinner lines please', 'tilt it a little', 'more space between the letters', 'add serifs', 'too wide for my sign']) { const q = 'neighborhood bakery'; assert.deepEqual(feelOf(q, null, after(q, t)).score, feelOf(q).score, t); }
});

test('every feel button brings a new first font, and an unclear remark leaves the feel alone', async () => {
  const { warmMood } = await import('../src/core/mood.js'), { feelButtons, tapFeel, threeLooks, askOf } = await import('../src/engine/looks.js'), { interpretBrief } = await import('../src/core/brief.js');
  await warmMood();
  for (const q of ['elegant wedding invitation', 'kids birthday party', 'law firm letterhead', 'scary horror movie', 'surf shop']) {
    const d = { ...DEFAULT_PARAMS, ...interpretBrief(q).settings }, list = feelButtons(d, q, null), first = threeLooks(d, q)[0];
    assert.ok(list.length >= 3 && list.length <= 6, q);
    for (const b of list) assert.notEqual(threeLooks({ ...d, ask: tapFeel(d.ask, b.phrase) }, q)[0], first, `${q}: ${b.say}`);
  }
  const d = { ...DEFAULT_PARAMS, ...interpretBrief('surf shop').settings }, t = 'I would like it if people could smell the bread', p = interpretBrief(t, DEFAULT_PARAMS, { current: d });
  assert.equal(askOf(t, d, { ...d, ...p.settings }, { refine: true, heard: p.heard }).feel, undefined);
});
