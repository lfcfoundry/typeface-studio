import test from 'node:test';
import assert from 'node:assert/strict';
import { interpretBrief } from '../src/brief.js';
import { generateContourFamily } from '../src/recipes.js';
import { compileTypeface } from '../src/font.js';
import { glyphSvg, contourPathData } from '../src/glyph-svg.js';
import { validateGlyph } from '../src/contours.js';
import { auditSfnt } from '../src/sfnt-audit.js';
import { validateSpec } from '../src/spec.js';

const original = 'A friendly humanist sans-serif with open apertures, slightly rounded terminals, and generous spacing. Instead of the letter "o" it has heart shape instead.';
const geom = glyph => JSON.stringify(glyph.contours.map(c => c.points.map(p => [p.x, p.y, p.on])));
const get = (family, character) => Object.values(family.glyphs).find(glyph => glyph.character === character);
const humanist = brief => generateContourFamily(interpretBrief(brief), { system: 'humanist' });
const substitution = spec => spec.glyphInstructions.instructions.find(item => item.operation.type === 'replace-outline');

test('versioned glyph model captures the original brief without folding targets into global scalars', () => {
  const spec = interpretBrief(original), item = substitution(spec);
  assert.equal(spec.glyphInstructions.version, 1);
  assert.equal(item.kind, 'substitution');
  assert.deepEqual(item.target.glyphs, ['o']);
  assert.deepEqual(item.target.codePoints, [0x006f]);
  assert.equal(item.target.caseScope, 'lowercase');
  assert.equal(item.operation.type, 'replace-outline');
  assert.deepEqual(item.operation.parameters, { shape: 'heart' });
  assert.equal(item.sourceSpan.text, 'Instead of the letter "o" it has heart shape');
  assert.equal(item.origin, 'explicit');
  assert.equal(item.confidence, 0.99);
  assert.equal(item.capability, 'supported');
  assert.equal(item.resolution.status, 'resolved');
  assert.ok(!Object.hasOwn(spec.explicitParameters, 'glyph'));
  assert.ok(!Object.hasOwn(spec.explicitParameters, 'shape'));
  assert.equal(spec.resolvedParameters.system, 'humanist');
  assert.deepEqual(validateSpec(spec), []);
  const malformed = structuredClone(spec);
  delete malformed.glyphInstructions.instructions[0].target.codePoints;
  assert.match(validateSpec(malformed).at(-1), /Malformed glyph instruction/u);
});

test('explicit lowercase substitution changes o only; uppercase remains intact', () => {
  const before = humanist('A humanist sans-serif.'), after = humanist('A humanist sans-serif. Make the lowercase o heart-shaped.');
  assert.notEqual(geom(get(after, 'o')), geom(get(before, 'o')));
  assert.equal(geom(get(after, 'O')), geom(get(before, 'O')));
  assert.equal(get(after, 'o').unicode, 0x006f);
  assert.equal(get(after, 'o').id, 'u006f');
});

test('explicit both-case substitution changes O and o but no unrelated glyph', () => {
  const before = humanist('A humanist sans-serif.');
  const spec = interpretBrief('A humanist sans-serif. Replace the uppercase O and lowercase o with hearts.');
  const after = generateContourFamily(spec, { system: 'humanist' });
  assert.deepEqual(substitution(spec).target.glyphs, ['O', 'o']);
  for (const character of ['O', 'o']) assert.notEqual(geom(get(after, character)), geom(get(before, character)), character);
  for (const character of ['A', 'B', 'E', 'H', 'a', 'e', 'n', 'g']) assert.equal(geom(get(after, character)), geom(get(before, character)), character);
});

test('uppercase-only substitution leaves lowercase o unchanged', () => {
  const before = humanist('A humanist sans-serif.');
  const after = humanist('A humanist sans-serif. Make the uppercase O heart-shaped.');
  assert.deepEqual(substitution(interpretBrief('A humanist sans-serif. Make the uppercase O heart-shaped.')).target.glyphs, ['O']);
  assert.notEqual(geom(get(after, 'O')), geom(get(before, 'O')));
  assert.equal(geom(get(after, 'o')), geom(get(before, 'o')));
});

test('preservation exceptions and ordinary substitution wording retain explicit case scope', () => {
  const before = humanist('A humanist sans-serif.');
  const spec = interpretBrief('A humanist sans-serif. Keep the uppercase O normal but make the lowercase o a heart.');
  const after = generateContourFamily(spec, { system: 'humanist' });
  assert.deepEqual(spec.glyphInstructions.instructions.map(item => [item.kind, item.target.glyphs, item.target.caseScope]), [
    ['exception', ['O'], 'uppercase'], ['substitution', ['o'], 'lowercase']
  ]);
  assert.equal(geom(get(after, 'O')), geom(get(before, 'O')));
  assert.notEqual(geom(get(after, 'o')), geom(get(before, 'o')));
  assert.match(interpretBrief('A humanist sans-serif. Instead of the letter o, use a heart shape.').glyphInstructions.instructions[0].sourceSpan.text, /heart shape/u);
});

test('removing a glyph substitution preserves the rest of the design', () => {
  const base = humanist('A friendly humanist sans-serif with open apertures, slightly rounded terminals, and generous spacing.');
  const changed = humanist(original);
  for (const character of ['A', 'B', 'E', 'H', 'O', 'a', 'e', 'n', 'g']) assert.equal(geom(get(changed, character)), geom(get(base, character)), character);
  assert.notEqual(geom(get(changed, 'o')), geom(get(base, 'o')));
});

test('heart outline has stable quadratic geometry and valid glyph metrics', () => {
  const brief = 'A humanist sans-serif. Make the lowercase o heart-shaped.';
  const glyph = get(humanist(brief), 'o'), repeated = get(humanist(brief), 'o');
  assert.equal(glyph.contours.length, 1);
  assert.equal(glyph.contours[0].id, 'u006f.substitution.heart');
  assert.ok(glyph.contours[0].segments.every(segment => segment.type === 'quadratic'));
  assert.ok(glyph.contours[0].points.some(point => !point.on));
  assert.ok(glyph.bounds.xMin < glyph.bounds.xMax && glyph.bounds.yMin < glyph.bounds.yMax);
  assert.ok(glyph.metrics.advanceWidth > glyph.bounds.xMax);
  assert.deepEqual(validateGlyph({ ...glyph, advanceWidth: glyph.metrics.advanceWidth, rightSideBearing: glyph.metrics.rightSideBearing }), []);
  assert.ok(new Set(glyph.contours[0].points.map(point => point.id)).size === glyph.contours[0].points.length);
  assert.deepEqual(glyph.contours[0].points.map(point => point.id), repeated.contours[0].points.map(point => point.id));
});

test('preview SVG and compiled TTF use the same substituted contour and Unicode mapping', () => {
  const family = humanist('A humanist sans-serif. Make the lowercase o heart-shaped.');
  const glyph = get(family, 'o'), svg = glyphSvg(glyph);
  assert.ok(svg.includes(`data-contour-id="${glyph.contours[0].id}"`));
  assert.ok(svg.includes(`d="${contourPathData(glyph.contours[0])}"`));
  const font = compileTypeface(family, 'Regular');
  const parsed = font.parsed.glyphs.o;
  assert.deepEqual(parsed.contours.map(contour => contour.points.map(({ x, y, on }) => ({ x, y, on }))), glyph.contours.map(contour => contour.points.map(({ x, y, on }) => ({ x, y, on }))));
  assert.equal(parsed.unicodes[0], 0x006f);
  assert.equal(auditSfnt(font.bytes).cmap.glyphIndex(0x006f), 10);
  assert.equal(auditSfnt(font.bytes).cmap.glyphIndex(0x004f), 6);
  const boldFamily = generateContourFamily(family.designSpec, { system: 'humanist', style: 'Bold' });
  const bold = compileTypeface(boldFamily, 'Bold');
  assert.notEqual(geom(get(boldFamily, 'o')), geom(get(family, 'o')));
  assert.equal(bold.weightClass, 700);
  assert.deepEqual(bold.parsed.glyphs.o.contours.map(contour => contour.points.map(({ x, y, on }) => ({ x, y, on }))), get(boldFamily, 'o').contours.map(contour => contour.points.map(({ x, y, on }) => ({ x, y, on }))));
});

test('unsupported, ambiguous, and conflicting glyph requests remain explicit', () => {
  const unsupported = interpretBrief('A humanist sans-serif. Make lowercase o star-shaped.').glyphInstructions;
  assert.equal(unsupported.instructions[0].capability, 'unsupported');
  assert.equal(unsupported.instructions[0].resolution.status, 'unsupported');
  assert.deepEqual(unsupported.unsupported, ['glyph-instruction-1']);
  const unsupportedFamily = generateContourFamily(interpretBrief('A humanist sans-serif. Make lowercase o star-shaped.'), { system: 'humanist' });
  assert.equal(unsupportedFamily.glyphInstructionResults[0].status, 'unsupported');

  const ambiguous = interpretBrief('A humanist sans-serif. Make the glyph heart-shaped.').glyphInstructions;
  assert.equal(ambiguous.instructions[0].target.caseScope, 'ambiguous');
  assert.equal(ambiguous.instructions[0].capability, 'supported');
  assert.equal(ambiguous.instructions[0].resolution.status, 'ambiguous');
  assert.deepEqual(ambiguous.unsupported, []);
  assert.deepEqual(ambiguous.unresolved, ['glyph-instruction-1']);
  const caseMismatch = interpretBrief('A humanist sans-serif. Make uppercase o heart-shaped.').glyphInstructions.instructions[0];
  assert.equal(caseMismatch.resolution.status, 'ambiguous');
  assert.deepEqual(caseMismatch.target.candidates, ['O', 'o']);

  const conflict = interpretBrief('A humanist sans-serif. Make lowercase o heart-shaped, then keep lowercase o normal.').glyphInstructions;
  assert.equal(conflict.conflicts.length, 1);
  assert.ok(conflict.instructions.every(item => item.resolution.status === 'conflict'));
  const conflictFamily = generateContourFamily(interpretBrief('A humanist sans-serif. Make lowercase o heart-shaped, then keep lowercase o normal.'), { system: 'humanist' });
  assert.ok(conflictFamily.glyphInstructionResults.every(item => item.status === 'unresolved'));
});

test('degree modifiers have documented, distinct terminal radius and geometry effects', () => {
  const slight = interpretBrief('A geometric sans-serif with slightly rounded terminals.');
  const standard = interpretBrief('A geometric sans-serif with rounded terminals.');
  const strong = interpretBrief('A geometric sans-serif with strongly rounded terminals.');
  const families = [slight, standard, strong].map(spec => generateContourFamily(spec, { system: 'geometric' }));
  assert.deepEqual(families.map(family => family.design.terminalRadius), [17, 33, 52]);
  assert.notEqual(geom(get(families[0], 'H')), geom(get(families[1], 'H')));
  assert.notEqual(geom(get(families[1], 'H')), geom(get(families[2], 'H')));
  assert.equal(slight.resolvedParameters.terminalRadiusRatio, 0.18);
  assert.equal(standard.resolvedParameters.terminalRadiusRatio, 0.35);
  assert.equal(strong.resolvedParameters.terminalRadiusRatio, 0.55);
});
