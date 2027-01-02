# Changelog

Copyright (c) 2026 LFC Foundry. MIT License.

What changed in Typeface Studio, in plain words, newest first. The long version (tests and browsers for each change) is kept privately by the maintainers.

## January 2 (0.6.0)
- Letters have straighter strokes and smoother curves, with fewer small bumps and elbows. Drawing takes about a tenth longer.

## December 31 (0.5.1)
- Your fonts are now kept if the browser crashes just after a change, and when its storage is full.
- A damaged save is replaced by the last good one, and you are told.

## December 31 (0.5.0)
- Save your three fonts to a file, and open it on this or another computer to get the same fonts back.
- Change one letter: tap it, then pick from up to six other shapes. Undo brings the old one back. Not yet for the hand-drawn fonts.

## December 31 (0.4.1)
- Fixed: the words you type in the sample box are still there when you reopen the page.

## December 25 (blackletter and joined script)
- Ask for blackletter, gothic, old English or medieval letters and get three hand-drawn blackletter fonts.
- Ask for script, cursive or a signature and get three joined script fonts that differ in slant, height and weight.
- Ask for a playful, fun or kids script and get a round, bouncy hand with plain capitals.
- The wording of your request changes how the hand-drawn letters are shaped.

## December 25 (smoother heavy fonts)
- Heavy fonts have calmer edges, fewer pinholes, and clearer shapes for letters like 4, t and &.

## December 25 (better letters)
- Letters fit together better: no more small letters that look like capitals, broken 4s, or letters much thicker or thinner than their neighbors.
- The Bold preview now also shows when you tap Download Bold right away.

## December 25 (matching Bold)
- Every font that is not already very heavy now has a matching Bold. See it under the font you pick, then tap Download Bold.
- Fixed: some heavy fonts had one or two letters that were too thin.

## December 25 (afternoon)
- Cleaner letter edges: straight sides are straight, corners are sharp and curves are smooth.
- The three fonts for a request now differ more, in weight, width or style.

## December 25 (later)
- Typeface Studio is new from the ground up. Say what a font is for and three new fonts are drawn for your words, on your device.
- Change a font with taps: bolder, thinner, wider, narrower, slanted, serifs, ten feels and seven finishes, with Undo.
- Every font now has accented letters and signs.
- Gone for now: project files, single-letter editing, font uploads and the matching Bold file (the Bold is back, see above). Work saved by the earlier app stays in your browser, but this one does not open it.

## December 25
- Fonts are now picked by the feel of your whole request. The app shows the feel it read, and you can take any word away.

## December 24 (later)
- The script capital I was redrawn so it no longer reads like a 2.
- Three looks drawn by Typeface Studio itself: a joined script for wedding and invitation words, a sign brush for bakery and café words, and a ragged blade for horror words. They download as real fonts.

## December 24
- Damaged or altered project files are now refused with a clear message instead of being opened. Projects you saved before still open.
- On a phone, a change now shows right above the change box, "Try your own words" sits above the three fonts, and the extra drawn-letter line under your words is gone.
- The handwriting, script and display fonts now have Polish, Czech and other Central European letters. Baloo 2 replaces Fredoka, which lacks them.
- New one-screen look: type, see three clearly different large fonts, tap one, change it in your own words, and download. Six more open fonts are included. The other tools are under "More tools".
- Typeface Studio understands far more of what you type: misspelled words, everyday wishes such as "easy to read on a sign", and follow-ups such as "too heavy" or "lose the serifs".
- A "Say what you want different" box with quick buttons sits right under your font. It says what it understood, and you can undo each change.
- The letters now show every width, weight, thick-thin, slant and spacing change you ask for, in all six built-in fonts. Before, some of them changed nothing you could see.
- The downloaded font and the saved picture now match the preview exactly. Before, slant and letter spacing were missing from the download.
- Your font comes first on the preview page; settings follow below it.

## December 23
- Opening the app in a second tab no longer lets one tab overwrite the other's work. The second tab says the app is open elsewhere and waits until you press Use this tab.
- Adding the accented letters no longer freezes the page for long (in the WebKit test browser about 2.7 seconds down to 0.16). The spacing sliders now appear as you scroll to them.

## December 17 (PR 36)
- You can now add the full 332-letter set (accents, euro and more) to your own project from the specimen warning, so accented letters are visible and editable instead of only being added at export. Your manual edits are kept.

## November 8 (PRs 34, 35)
- Drawn letters now cover all of Latin-1 plus accents and the euro (327 letters), then add a few more (R, S, a, bold g; and some rare Latin letters).

## November 7 (PRs 10 to 32)
- Real open fonts are used for the preview and export, with the drawn letters as an extra.
- The reader understands more: business words (2,110 in its list), more feel words, spacing phrases, device and size words, elderly and low-vision wording, misspelled "sans serif", and "both serif and sans".
- Typing reads your description after a short pause.
- New buttons: More like it, Less like it, Previous, Wrong guess (saves a bad guess locally and copies it as text).
- Italic only when the words suggest it (wedding and invitation briefs no longer force it); italic widths follow real fonts; monospace no longer turns on serifs.
- Export: bold and regular flags follow the style name, and export is faster in WebKit.

## November 2 to 6
- First release: the words reader, mood layer, styles and a one-box screen; bold-letter spacing fixes; Copy link, Save image (PNG), live peek and Try another that always shows a different font.
