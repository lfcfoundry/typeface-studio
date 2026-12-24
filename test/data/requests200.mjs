// 200 typed requests, written 2026.12.24 before any scoring or tuning. Labels only where a plain reader would agree.
// w weight, W width, c thick-thin contrast, s letter spacing: 1 more, -1 less. f serif, r rounded ends, m fixed width, i slanted: 1 yes, 0 no.
// not: must NOT come out this way. p: the request typed just before (follow-up on that font).
// k: miss misspelled, vague, mix several things at once, talk long and chatty, neg, img picture language, use what it is for, fol follow-up
const R = `
miss|a freindly rouned font for my dauhgters lemonade stand|r1
miss|elegent thin font for weding invites|w-1
miss|blod and wide sports jersy font|w1 W1
miss|somthing handritten and casul|i1
miss|monspace font for codding|m1
miss|narow tall leters for a book spine|W-1
miss|proffesional serrif for my resumay|f1
miss|vintige sign paintr look|f1
miss|chuncky bubbel letters|w1 r1
miss|very skiny font with lots of spce between the leters|w-1 s1
miss|luxary brand high contrst|c1
miss|italisized font for quotes|i1
miss|heavey slab serrif for a brewrey|w1 f1
miss|tpyewriter style|m1
miss|condenced headline font|W-1
miss|minamalist sans for a tech startup|f0 r0
miss|kindergarden classroom labels|r1
miss|futristic space font|f0
miss|cheerfull font for a bakrey|r1
miss|make it look expensve|c1
miss|soft and cudley for a baby shower|r1
miss|spookey haloween font|not:r1
miss|old timey wensday newspaper|f1
miss|rugged outdors brand|w1 r0
vague|something nice for a menu|not:m1
vague|idk just make it look cool|not:m1
vague|clean|f0 not:c1
vague|classy|c1
vague|fun|r1
vague|I want it to pop|w1
vague|easy on the eyes|not:w1 not:c1
vague|professional looking|r0
vague|not boring but nothing crazy|not:m1
vague|something with personality|not:m1
vague|cozy|r1
vague|fancy|c1
vague|loud|w1
vague|quiet and simple|not:w1 f0
vague|like what doctors offices use|not:c1 not:w1
vague|the kind of letters you see on old buildings|f1
vague|kind of grown up looking|r0
vague|cute|r1
vague|tough|w1 r0
vague|make it look like it costs a lot of money|c1
vague|something my grandma could read|not:w-1 not:W-1 s1
vague|a font that whispers|w-1
vague|a font that shouts|w1
vague|you know the letters on a cereal box|w1 r1
mix|thick strokes, narrow letters, no serifs, lots of air between them|w1 W-1 f0 s1
mix|light and wide with rounded corners|w-1 W1 r1
mix|slanted, bold and squeezed together|w1 i1 s-1
mix|serif with thin horizontals and wide letters|f1 c1 W1
mix|monospaced but light and friendly|m1 w-1 r1
mix|narrow serif, tight, heavy|W-1 f1 s-1 w1
mix|fixed width with serifs|m1 f1
mix|slanted light sans with extra space|i1 w-1 f0 s1
mix|fat rounded letters packed close together|w1 r1 s-1
mix|big thick letters but not wide|w1 not:W1
mix|an italic serif that's a little bold|i1 f1 w1
mix|even strokes all the way through, wide, no feet on the letters|c-1 W1 f0
mix|thin lines, sharp corners, spread out|w-1 r0 s1
mix|heavy verticals and hairline horizontals|c1
mix|small feet on the letters, light weight, slightly narrow|f1 w-1 W-1
mix|every letter the same width and pretty bold|m1 w1
mix|letters that lean forward and are very heavy|i1 w1
mix|skinny letters far apart|W-1 s1
mix|short and squat and heavy|W1 w1
mix|tall skinny art deco letters|W-1 f0
mix|soft edges, medium thickness, roomy|r1 s1 not:w-1
talk|hi! my husband and i are opening a little pizza place and we want letters for the sign that feel warm and family run, nothing corporate please|r1 not:m1
talk|So I'm making a poster for my band, we play really heavy metal, and I'd like the letters to feel brutal and jagged|w1 r0
talk|I need something for the numbers on a scoreboard so people in the back row can read it from across the gym|w1 f0
talk|we're a small law firm and our current logo looks like a toy store so please something more serious with little feet on the letters|f1 r0
talk|my son has trouble reading because the letters look crowded, can you give me a font with more room between them|s1
talk|I'm writing a mystery novel set in the 1930s and I want the inside text to feel like an old book|f1 not:w1
talk|could you please make me a font that looks like an old computer screen, green text on black kind of thing|m1
talk|I would love a wedding font. Romantic, flowing, but my guests are older so it can't be hard to read|not:w1 not:m1
talk|our yoga studio wants a calm airy look, thin lines and lots of space|w-1 s1
talk|this is for a kids science museum so it should be playful but also look smart|r1
talk|please design letters for a construction company, they go on the side of trucks and need to be seen from far away|w1 f0
talk|I hate fonts with those little feet, just give me plain straight letters that aren't too thin|f0 not:w-1
talk|my boss wants something modern, he says our old one with serifs looks dated|f0
talk|can you do something like the credits of an old black and white movie|f1
talk|it's a label for homemade jam, so country kitchen, handmade, sweet|r1
talk|I need a typeface for a spreadsheet full of numbers where all the columns line up|m1
talk|the font on my phone app is too thick and too wide, I need one that's the opposite|w-1 W-1
talk|looking for a headline font, really heavy, really tight, takes up as little width as possible|w1 s-1 W-1
talk|It should feel like a warm hug, my customers are new moms|r1
talk|we sell surfboards in hawaii and want a laid back retro seventies vibe|r1 w1
talk|need letters for a gravestone, respectful and timeless|f1 not:r1
talk|I run a barbershop, old school, think striped pole and straight razors|f1
talk|the last one was way too girly. I need this for a gun range sign|w1 r0
talk|something for subtitles on a tv, has to be readable over any picture|f0 not:w-1 not:c1
neg|not bold|not:w1
neg|I don't want serifs|f0
neg|don't make it rounded|r0
neg|no italics, no thin lines|i0 not:w-1
neg|anything except monospace|m0
neg|bold but don't make it wide|w1 not:W1
neg|serif, but not an old fashioned one|f1
neg|not too narrow, not too wide, a bit heavy|not:W1 not:W-1 w1
neg|please avoid sharp corners|r1
neg|less stuffy than times new roman|not:c1
neg|nothing childish or round|r0
neg|without the thick and thin thing|c-1
neg|it shouldn't look like a typewriter|m0
neg|I never liked skinny fonts|not:w-1 not:W-1
neg|not as heavy as impact|not:w-1
neg|stop with the slanted stuff, upright only|i0
neg|instead of thin make it thick|w1
neg|wide rather than narrow|W1
neg|more like handwriting and less like a computer|m0 i1
neg|hardly any difference between thick and thin parts|c-1
img|like a neon sign over a diner at midnight|r1
img|letters carved in stone|f1 not:r1
img|like icing on a cake|r1
img|letters like steel beams|w1 r0
img|looks like it was stamped on a wooden crate|w1 r0
img|like a gentle breeze|w-1
img|as solid as a brick wall|w1 r0
img|spider web thin|w-1
img|puffy like clouds|r1 w1
img|like the letters on a tank|w1 r0
img|like a ballerina|w-1 c1
img|elephant footprints|w1
img|like toothpicks|w-1
img|like marshmallows|r1 w1
img|like a love letter from 1890|i1 not:m1
img|looks like a robot wrote it|f0 not:r1
img|like a chef's knife|r0
img|letters that look like balloons|r1 w1
img|a font that smells like old leather and tobacco|f1
img|like frost on a window|w-1
img|like a monster truck|w1
img|quiet library on a rainy day|f1 not:w1
img|sounds like a jazz trumpet|not:m1
use|street signs|f0 not:c1
use|for a dentist|not:w1 f0
use|coffee shop chalkboard menu|not:m1
use|receipt printer|m1
use|perfume bottle|w-1 c1
use|baseball team|w1
use|toddler shoe brand|r1
use|a horror movie title|not:r1
use|diploma|f1
use|hip hop album cover|w1
use|poetry collection|f1 not:w1
use|app for hikers to read maps on a tiny screen in sunlight|f0 not:c1
use|vegan ice cream truck|r1
use|bank website|r0 not:w1
use|bible with tiny print|f1
use|bowling league shirts|w1
use|flight departure board|f0
use|tattoo parlor|not:m1
use|steakhouse|f1
use|toy robot packaging|w1 f0
use|jewelry store|w-1 c1
use|fashion runway show|c1
use|moving company truck|w1
use|nursery rhyme book|r1
use|invoice and receipts for my plumbing business|not:c1 not:i1
use|cereal for kids|r1 w1
use|garage band flyer|w1
use|terminal emulator|m1
use|hospital wristbands|f0 not:c1
use|chocolate box|c1
use|boxing match poster|w1
use|wine label from a small vineyard|f1
fol|a bit thicker please|w1|a clean sans for a website
fol|too heavy|w-1|a bold headline font
fol|can you squeeze it a little|W-1|a wide sans serif
fol|the letters are too close together|s1|a friendly font for a school
fol|now with serifs|f1|a light modern font
fol|lose the serifs|f0|a classic book font
fol|make it lean|i1|a sporty bold font
fol|straighten it up, no slant|i0|an italic serif
fol|I like it but it's too fat|w-1|chunky rounded letters
fol|spread the letters out more|s1|a condensed headline font
fol|softer corners|r1|a bold geometric sans
fol|needs sharper corners|r0|a round friendly font
fol|too wide|W-1|an extended heavy font
fol|it's hard to read, the lines are too thin|w1|an elegant thin serif
fol|ok but twice as bold|w1|a clean sans for a website
fol|way too narrow now|W1|tall and condensed
fol|go back to something lighter|w-1|heavy slab serif
fol|perfect, just a hair wider|W1|a clean sans for a website
fol|there's too much space between letters|s-1|airy and spacious light font
fol|less difference between thick and thin|c-1|a high contrast elegant serif
fol|beef it up|w1|a light modern font
fol|tone it down a little|w-1|extra bold and wide
fol|can the letters all be the same width|m1|a clean sans for a website
fol|dial back the weight|w-1|a bold headline font
fol|more dramatic thick and thin|c1|a classic book font
fol|make them hug each other|s-1|a friendly font for a school
`;
const F = { w: 'weight', W: 'width', c: 'contrast', s: 'spacing', f: 'serif', r: 'rounded', m: 'mono', i: 'italic' };
const one = t => { const k = F[t[0]], v = +t.slice(1); return [k, 'frmi'.includes(t[0]) ? !!v : v]; };
export const REQUESTS = R.trim().split('\n').map((l, n) => { const [k, b, y, p] = l.split('|'); const L = [], N = [];
  for (const t of y.split(' ')) if (t.startsWith('not:')) N.push(one(t.slice(4))); else L.push(one(t));
  let h = 7; for (const c of b) h = (h * 31 + c.charCodeAt(0)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 13;
  return { n, k, b, p, yes: L, not: N, held: (h & 1) === 1 }; });
