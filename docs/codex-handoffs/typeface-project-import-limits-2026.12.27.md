# Claude handoff: bound Typeface Studio project imports

**Requested by the owner.** Please validate this local-file availability risk, implement a focused fix on a Claude branch, and add regression coverage. This handoff contains no product-code changes.

## Review basis

- Repository: `lfcfoundry/typeface-studio`.
- Source baseline: `origin/main` at `e2b2ff17b0383bd33fce67f977f110bafcb18802` (fetched 2026-12-27).
- Static review only. No runtime reproduction or tests were run.
- The input is a project file the user chooses locally; this finding is about resource exhaustion, not remote code execution.

## P2 — Project import reads and validates unbounded JSON on the UI thread

`importProject` calls `file.text()` before applying any size limit (`src/app.js:136`). `deserializeProject` runs `JSON.parse` synchronously and then invokes `validateProject` (`src/core/model.js:63-67`). Validation iterates through the imported glyph order and every outline/contour point (`src/core/model.js:37-52`), with no project byte, glyph-count, contour-count, or aggregate point-count limit in this path. A large or pathological but structurally valid file can block the UI or use substantial memory before the application can reject or display it.

## Reproduction and fix direction

Create generated project JSON at increasing byte sizes and with high glyph/point counts. Measure UI responsiveness and peak memory, and verify rejection happens before expensive parsing for files above the chosen byte limit. Do not use hand-authored extreme fixtures that exceed the browser's practical test memory.

Add a documented file-size limit checked before `file.text()`, plus structural budgets for glyphs, contours, and total points in the model validator so callers cannot bypass the UI check. If supported project sizes need to be large, move parsing and validation to a worker with cancellation/progress rather than simply raising the limit. Keep save/import compatibility and useful user-facing errors.

## Validation expectations

- Test a file above the byte limit and prove `text()` is not called.
- Test just-under/at-limit valid files and a project that exceeds each structural budget.
- Confirm valid projects still import and the dirty-project confirmation remains intact.
- Report exact focused test/browser commands, supported limits, and any unverified browser behavior.
