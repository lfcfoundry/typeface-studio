# LFCFoundry Typeface Studio

**At a glance**

- **The problem:** Making a custom font normally means learning a professional font editor.
- **What you get:** Say what a font is for, and three new fonts are drawn for your words. Change one with taps, then download it.
- **Safe by design:** One offline file, no account, nothing sent anywhere.

## What it is and how it works

Type what the font is for ("retro diner menu", "bold narrow sports poster") and press **Draw**. Tap the font you like to change its shape, feel or finish, and download it as a TrueType file.

- **Reading your words.** A built-in reader repairs misspellings and scores the request on 53 styles, such as playful, vintage or businesslike. Outright wishes, such as "bold", "narrow", "thin" or "no serifs", are followed as asked.
- **Drawing the letters.** A small drawing model (about 3 MB, inside the page) draws each letter. The app redraws letters that come out clogged, sets the gaps from each letter's shape, and adds 173 accented letters and signs.
- **Changing a font.** Bolder, wider or more vintage moves the same design, so it keeps its character. Finishes are shadow, outline, worn, drips, stencil, pixels and soft corners.
- **A matching Bold.** The same design is drawn again, only heavier, and downloads as its own file. With both installed, the B button in other apps uses it.
- **Changing one letter.** Tap a letter and pick from up to six other shapes for it. Not yet for the hand-drawn fonts.
- **Keeping your work.** The app remembers your last three fonts. **Save file** keeps them in a small file, and **Open file** brings back the same fonts.
- **Making the file.** The outlines are written to a TrueType font on your device, with pair spacing.

Limits: Latin letters only. Two weights at most: the font and its matching Bold. Some letter shapes can still look a little odd. Joined pen script and blackletter are drawn by rule from hand-made letter paths. Details: [next/README.md](next/README.md).

## Why it exists

Most people who want a custom font have no design skills and no wish to learn a font editor. Typeface Studio aims for the fewest steps from an idea to a usable font.

## Live demo and earlier contour prototype

Open the canonical [GitHub Pages demo](https://lfcfoundry.github.io/typeface-studio/). It links to both the production MVP and a separate experimental contour-engine prototype, plus six prototype TTF downloads.

- [Contour prototype HTML](prototype/dist/typeface-studio-contour-prototype.html)
- [Geometric construction](prototype/dist/typeface-studio-contour-prototype.html?system=geometric)
- [Humanist-inspired construction](prototype/dist/typeface-studio-contour-prototype.html?system=humanist)
- [Serif construction](prototype/dist/typeface-studio-contour-prototype.html?system=serif)
- [Prototype source](prototype/README.md)
- TTFs: [Geometric Regular](prototype/artifacts/LFCFoundry-Contour-geometric-Regular.ttf) · [Geometric Bold](prototype/artifacts/LFCFoundry-Contour-geometric-Bold.ttf) · [Humanist Regular](prototype/artifacts/LFCFoundry-Contour-humanist-Regular.ttf) · [Humanist Bold](prototype/artifacts/LFCFoundry-Contour-humanist-Bold.ttf) · [Serif Regular](prototype/artifacts/LFCFoundry-Contour-serif-Regular.ttf) · [Serif Bold](prototype/artifacts/LFCFoundry-Contour-serif-Bold.ttf)

The contour prototype interprets a brief into a structured specification and constructs ten representative glyphs (A, B, E, H, O, a, e, n, o, g) through three distinct recipe systems. It can compile Regular and Bold outputs and preview the compiled bytes through the browser FontFace API. It remains isolated from the production application and is an engineering experiment, not a complete font editor or broad Unicode font family.

The six linked TTFs are generated prototype artifacts. In the current environment, the internal SFNT audit passed, but independent fontTools and OTS validation and actual browser/font installation checks were unavailable. See the landing page and prototype notes for the exact limitations; do not treat the artifacts as production-ready fonts.

## Run

Open `dist/typeface-studio.html` directly in a current browser. The same file can be hosted on GitHub Pages. It needs no network, server or service worker. The last three fonts are remembered in the browser; download a font to keep it.

## Speed report and error log

Five quick taps in the top-left corner open two buttons: Save speed report and Save error log. Each saves a small Markdown file on the device; nothing is sent anywhere. This uses the shared field-report 1.1.1 module from JS-modules (vendored in `src/vendor/`). Timed steps: drawing a font, changing it, and adding accents and signs.

## Develop

```sh
npm install
npm test
npm run build
```

The app is in `next/`. It uses the request reader and the hand-drawn looks in `src/`. `npm run build` bundles everything into `dist/typeface-studio.html`. The rest of `src/` belongs to the earlier app (0.1.0), which is no longer built.

The isolated contour prototype has its own source, tests, and build:

```sh
npm --prefix prototype test
npm --prefix prototype run benchmark
npm --prefix prototype run fonts
node prototype/build.mjs
```

The prototype benchmark currently uses 20 hand-annotated cases. In the latest run, the first-party lexical interpreter and Compromise-backed interpreter both scored 1.000 precision and recall on that small set (median 2.010 ms and 3.191 ms); the existing MVP scored 0.857 precision and 0.618 recall (median 0.123 ms). This does not establish general language accuracy, and the equivalent scores indicate the typography ontology/rules—not Compromise alone—account for the benchmark improvement. Full results and validation boundaries are in [prototype notes](prototype/README.md).

## Exporter and scope

The app writes its own TrueType files for drawn fonts. The three hand-drawn looks are compiled with fontsketch 0.1.0 (MIT). See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## GitHub Pages

The existing site is served from the repository's `main` branch root. The root `index.html` is a lightweight static landing page linking to the checked-in app and font artifacts; relative links keep the same content available from GitHub Pages and local static hosting. No build workflow or Pages setting change is required for this existing branch-based deployment. The single-file prototype and production HTML remain in their original output paths.
