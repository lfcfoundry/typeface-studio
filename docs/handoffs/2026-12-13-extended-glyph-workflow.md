# Typeface Studio: editable extended glyph workflow

## Finding

The app generated a 98-entry starter project for the Drawn preview: `.notdef`, printable ASCII, a combining acute mark, and `é`. Export already used `withExtras()` to build a 332-entry font from a project clone. A codepoint audit found 331 mappings: U+0020–U+007E, every codepoint in U+00A0–U+017F, and twelve punctuation/symbol mappings (U+2011, U+2013–U+2014, U+2018–U+201A, U+201C–U+201E, U+2022, U+2026, and U+20AC). The expanded set does not map U+0301. That meant the downloaded font could contain accented letters and symbols that the live Drawn preview and editable project did not contain. Browser fallback could make the preview look complete while showing a system glyph rather than the generated glyph.

The issue is a mismatch between the editable model and the deliverable. OpenType's `cmap` maps character codes to glyph IDs; absent mappings lead to `.notdef` in the font. CSS font matching can then fall back to another installed family for a character, so a visual preview alone cannot establish that the exported font contains it. See the [OpenType `cmap` specification](https://learn.microsoft.com/en-us/typography/opentype/spec/cmap) and [CSS Fonts matching and fallback rules](https://www.w3.org/TR/css-fonts-3/).

## Change

- Added specimen presets for pangram, alphabet, figures, basic accents, and a wider Latin sample: `Crème brûlée · façade · ø Ø · Ł ł · €`.
- The specimen now checks its codepoints against the project's actual Unicode mappings, normalizing to NFC so decomposed text such as `e` + U+0301 can use its precomposed `é` mapping. In Drawn mode, a missing-character warning offers **Add extended glyphs** when the current engine can generate them.
- The action adds the existing full repertoire to the editable project, preview, autosave, JSON backup, and TTF output. Generation preserves manual edits. Later regeneration keeps the expanded set.
- Projects keep schema version 1. The UI labels distinguish the starter set from the expanded set and still report characters outside the supported repertoire.
- Updated the README and Pages landing page to describe the real coverage.

This adds access to the existing generated repertoire; it does not add arbitrary Unicode or promise coverage for every language. The audit confirmed all mappings from U+00A0 through U+017F, including the Unicode Latin Extended-A block U+0100–U+017F; the repertoire is listed above so future changes can be compared exactly. See the [Unicode Latin Extended-A chart](https://www.unicode.org/Public/UCD/latest/charts/nameslist/0100/).

## Verification

`npm test` passed (2 test files; 0 failures). The added regression test starts from the 98-entry editable set, expands to 332 entries, checks the sample's codepoints, round-trips the project JSON, parses the generated TTF to check Euro and L-stroke `cmap` mappings, and regenerates while retaining both the expanded set and a manual glyph edit. A separate test checks NFC specimen coverage. App wiring checks cover input and mode-switch coverage refresh, the add action, and regeneration behavior. The release test continues to check the self-contained HTML output.

The browser-control host was unavailable, so I qualified the built single-file app with a local headless Chromium 158.0.8127.88 run through Chrome DevTools Protocol. It generated the 98-glyph starter, selected the Latin accents specimen, switched to Drawn letters, confirmed the missing-glyph prompt and action, expanded to 332 glyphs, and confirmed that the specimen coverage warning cleared. The preview uses the existing `FontFace` loading path; the [MDN CSS Font Loading API guide](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Font_Loading_API) documents the need to load and add the face to the document's font set before rendering. This automated run verifies the flow and resulting UI state; it is not a visual quality review of every outline.

## Handoff questions and next checks

1. In a normal interactive Chromium session, inspect an added glyph, export it, and reopen the saved project. The headless qualification covered generation and specimen coverage, but did not inspect outlines manually or exercise file downloads.
2. Test precomposed and decomposed text in Chromium. CSS Fonts defines canonical-equivalent cluster matching, but shaping behavior in other installed-font consumers is not established. The expanded TTF maps precomposed Latin accents and does not map U+0301. See the combining-mark discussion in [CSS Fonts](https://www.w3.org/TR/css-fonts-3/).
3. Decide whether the warning should offer a separate “unsupported by this engine” path for Pixel projects or more explicit examples for scripts outside the repertoire.
4. Review visual quality of the added glyphs at Regular and Bold weights. The feature makes the existing shapes editable; it does not make every added shape equally polished.

Performance work was outside this change. The expanded set reuses the existing generator and no timing claim is made here.
