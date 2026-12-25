# Typeface Studio, new version

One page, no server. You say what a font is for, three fonts are drawn on your device, taps change the one you pick, and the font file downloads.

- `engine.js`: request scores to a design, letters, repairs, even gaps, TrueType file. `curves.js`: cleans the traced edges (straight sides, sharp corners, smooth curves). `effects.js`: finishes. `signs.js`: accents and signs built from the drawn letters.
- `draw.c`: the drawing model's arithmetic, built to `draw.wasm` and `draw-r.wasm` (faster where the browser has relaxed SIMD).
  `clang --target=wasm32 -O3 -msimd128 -nostdlib -fno-builtin-memset -mbulk-memory -Wl,--no-entry -Wl,--export-memory -Wl,-z,stack-size=65536 draw.c -o draw.wasm`, and `-mrelaxed-simd -DRELAXED` for the second.
- `model.bin.deflate`: a small model trained by the project on 1,921 open fonts from Google Fonts (about 3 MB). `traits.bin`: measured weight, width, slant, serifs and more for each of them. `dirs.bin`: how to move a design along one trait.
- No design leans on one source font for more than six tenths before its shapes are pushed away from the average.
- Letter check: `judge` in `engine.js` looks at every letter for missing parts, faint strokes, uneven weight and small letters shaped like capitals. `repairLetter` redraws the poor ones, and `chooseDesigns` leaves out source fonts without true small letters.
- Heavy fonts: `calm` in `curves.js` evens out bumpy edges between true corners. `wobble` in `engine.js` finds letters whose edge turns too often or too little, and `repairLetter` can redraw them from a lighter version of the design that `thicken` makes heavy again.
- Matching Bold: `pickBold` in `engine.js` moves the design only along weight, tries eight steps and keeps the cleanest one about one and a half times as heavy. Fonts already very heavy get none.
- Build: `npm run build`. Check: `node --test test/next.test.mjs`.

Known limits: joined pen script and blackletter are beyond the model; the three hand-drawn looks answer script, brush and horror requests.
