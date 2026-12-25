# What words suggest about a font's style
`groups.mjs` is the hand-written part: groups of words with style scores (Google Fonts' own style names). The other files spread those groups to about 24,000 words and word pairs, offline, and pack the result into `src/core/style-data.js`. No AI model ships in the app or runs in the page.

Order: `vocab.mjs` (words from `words-data.js`, pairs from WordNet), `groups-to-json.mjs`, the two sentence models in `enc.py` (bge-base-en-v1.5, MIT; all-mpnet-base-v2, Apache 2.0) saved as `E0.npy` and `E1.npy`, `table.py`, `pack.mjs`. They read each other's files from one working folder.

Sources: WordNet 3.1 (WordNet license), Google Fonts `tags/all/families.csv` for how each bundled font is described.
