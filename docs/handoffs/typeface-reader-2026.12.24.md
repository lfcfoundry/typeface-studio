# Typeface Studio: new request reader (handoff)

Requested by the owner. Built on main f779ff1. The builder pushes nothing; the "Get Typeface Studio into good shape" thread ships it. CODEX copy: this file.

## State
The reader, the change box and the drawing fixes ship together as one pull request from branch claude/project-thread-tpyz1o of typeface-studio. The first patch file is replaced by it.

## What it does
- Repairs misspellings, reads everyday wishes, reads follow-ups as changes to the current font.
- `src/core/understand.js`: the engine (`Words`, `understand()`) knows nothing about fonts. `FONT` holds the font knowledge, so another app can supply its own.
- `src/core/words-data.js`: 51,951 words in 152 KB, made by `WORD_VECTORS=<wink-embeddings-sg-100d.json> node tools/words/build.mjs 52000`. No AI model runs in the page.

## The change box
`interpretBrief(text, base, { current })` returns `reply` { text, fixed, ask, buttons }. `src/app.js`: `sendChange`, `changeFont`, `undoChange`, `showReply`. A tap is the same as typing its text. Copy link carries the changes (`&c=`).

## Drawing
- `src/engine/fontbase.js` picks one of six real fonts, its axis values, and `shape` { sx, contrast, slant, track } for what that font has no axis for.
- `src/engine/ttf-instance.js` draws `shape` into the outlines and holds stroke thickness while the width changes, by moving points along their corner normals. The idea is FreeType's FT_Outline_EmboldenXY.
- `src/core/real-font.js` writes the font in the background worker. Preview, saved picture and download use the same bytes. WebKitGTK cannot read a Blob inside a worker from a local file, so it feeds the bytes in directly.
- Before: 46 of 194 test requests asked for a width or contrast change that drew nothing, and slant and spacing were missing from downloads (slant never showed: the page has font-synthesis none). Now 0 of 131 width or contrast changes draw nothing. Labelled weight 800 was drawn at 640, now about 800.
- Not drawn yet: squareness (3 of 194 requests). Kerning is not rescaled with width.

## Scores (fully right)
| Set | Live app | New |
|---|---|---|
| Blind 100, written by another Claude, totals only seen | 71 | 93 |
| first requests / follow-ups in it | 51 of 70 / 20 of 30 | 67 of 70 / 26 of 30 |
| My own 194 (I wrote and tuned on part, so weaker evidence) | 125 | 189 |
| Old list of 118 | 0.960 | 0.971 |
| Old list of 20 | 0.966 | 0.966 |
The blind totals were looked at several times while building, so they are not a one-shot result. No list comes from real users.

## Speed, 2 runs each (old, then new)
| | Firefox 158 | ungoogled Chromium 156 |
|---|---|---|
| Ready to read after opening | 32-35, 91-92 ms | 48-56, 113-122 ms |
| Longest page stall while loading | 10-11, 8-9 ms | 18-23, 19 ms |
| Middle request | 1, 1 ms | 1.4-1.5, 0.4 ms |
| Slowest request | 4-5, 14-17 ms | 5-6, 10-11 ms |
Losses: ready about 60 ms later (in the background, plain style words work at once), slowest misspelled request 10-17 ms, page 1,601,311 to 1,730,380 bytes (+8%, whole release). Reader timing was taken before the box and drawing work and not repeated; the reader itself did not change after it. From pressing Make to the font on screen (2 runs each): Firefox 19-20 to 13 ms, Chromium 30-40 to 20 ms, because the font is made while typing. Full flow (make, four changes, undo, link, bold, download, drawn letters) passes without page errors in all three browsers; download and preview widths match.

## Known misses
7 of the blind 100. Follow-ups are the weaker part.

## Credits
GloVe word vectors, Pennington, Socher, Manning (EMNLP 2014), public domain license (PDDL 1.0), through npm `wink-embeddings-sg-100d` 1.1.0 (MIT). The project page nlp.stanford.edu/projects/glove is blocked from this machine, so its link was not live-checked.

## Work files
`work-files-2026.12.24.tar.gz`. Never print `blind/requests-blind.txt`; run totals only (`blind.mjs`).
