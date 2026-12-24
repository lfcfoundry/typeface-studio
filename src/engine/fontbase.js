// Hybrid letter base (round 24, owner chose "Hybrid: real fonts by default", 2026.11.07 8:11 PM Eastern).
// pickBase(settings) turns the reader's pen settings into a real open-license variable font, axis values and the shaping its axes cannot do.
// Plain ES module, no Node imports. Fonts: ./fonts/*.woff2 (Latin, Latin-1, Latin Extended-A; unused axes pinned).
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const BASES = {
  RobotoFlex: { file: 'fonts/RobotoFlex.woff2', name: 'Roboto Flex', license: 'SIL OFL 1.1', author: 'The Roboto Flex Project Authors', axes: { wght: [100, 1000], wdth: [25, 151], slnt: [-10, 0], YOPQ: [25, 135], YTLC: [416, 570] } },
  Fraunces: { file: 'fonts/Fraunces.woff2', name: 'Fraunces', license: 'SIL OFL 1.1', author: 'The Fraunces Project Authors', axes: { wght: [100, 900], opsz: [9, 144], SOFT: [0, 100] } },
  RobotoSerif: { file: 'fonts/RobotoSerif.woff2', name: 'Roboto Serif', license: 'SIL OFL 1.1', author: 'The Roboto Serif Project Authors', axes: { wght: [100, 900], wdth: [50, 150] } },
  RobotoSlab: { file: 'fonts/RobotoSlab.woff2', name: 'Roboto Slab', license: 'Apache 2.0', author: 'The Roboto Slab Project Authors', axes: { wght: [100, 900] } },
  Nunito: { file: 'fonts/Nunito.woff2', name: 'Nunito', license: 'SIL OFL 1.1', author: 'The Nunito Project Authors', axes: { wght: [200, 1000] } },
  Caveat: { name: 'Caveat', license: 'SIL OFL 1.1', author: 'The Caveat Project Authors', axes: { wght: [400, 700] } },
  DancingScript: { name: 'Dancing Script', license: 'SIL OFL 1.1', author: 'The Dancing Script Project Authors', axes: { wght: [400, 700] } },
  PlayfairDisplay: { name: 'Playfair Display', license: 'SIL OFL 1.1', author: 'The Playfair Display Project Authors', axes: { wght: [400, 900] } },
  Oswald: { name: 'Oswald', license: 'SIL OFL 1.1', author: 'The Oswald Project Authors', axes: { wght: [200, 700] } },
  Fredoka: { name: 'Fredoka', license: 'SIL OFL 1.1', author: 'The Fredoka Project Authors', axes: { wght: [300, 700], wdth: [75, 125] } },
  JosefinSans: { name: 'Josefin Sans', license: 'SIL OFL 1.1', author: 'The Josefin Sans Project Authors', axes: { wght: [100, 700] } },
  RobotoMono: { file: 'fonts/RobotoMono.woff2', name: 'Roboto Mono', license: 'SIL OFL 1.1', author: 'The Roboto Mono Project Authors', axes: { wght: [100, 700] } },
};
// pen stem 90 = regular (400) and 160, the heaviest the reader sets, = black (900), so a font the app calls 800 is drawn at about 800
export const wghtFromStem = stem => Math.round(stem < 90 ? 400 - (90 - stem) / 50 * 300 : 400 + (stem - 90) / 70 * 500);
export function pickBase(s) {
  const wght = wghtFromStem(s.stem ?? 90) + (s.bold ? 300 : 0), wdth = clamp(Math.round(100 * (s.width ?? 1)), 50, 150);
  const slant = s.slant || 0, italic = !!s.italic || slant > 0, ls = +(((s.spacing ?? 1) - 1) * 0.12).toFixed(3);
  let id, variation;
  if (s.mono) { id = 'RobotoMono'; variation = { wght: clamp(wght, 100, 700) }; }
  else if (s.style === 'slab') { id = 'RobotoSlab'; variation = { wght: clamp(wght, 100, 900) }; }
  else if (s.style === 'serif' || s.slab) {
    if (s.caps === 'round' || (s.contrast ?? 0.05) >= 0.28) { id = 'Fraunces'; variation = { wght: clamp(wght, 100, 900), opsz: clamp(Math.round(72 + ((s.contrast ?? 0.05) - 0.45) * 200), 9, 144), SOFT: s.caps === 'round' ? 100 : 0 }; }
    else { id = 'RobotoSerif'; variation = { wght: clamp(wght, 100, 900), wdth }; } }
  else if (s.caps === 'round') { id = 'Nunito'; variation = { wght: clamp(wght, 200, 1000) }; }
  else { id = 'RobotoFlex';
    variation = { wght: clamp(wght, 100, 1000), wdth: clamp(wdth, 25, 151), YOPQ: clamp(Math.round(79 * (1 - ((s.contrast ?? 0.05) - 0.05) * 1.8)), 25, 135), YTLC: clamp(Math.round(514 + ((s.xHeight ?? 520) - 520)), 416, 570), slnt: italic ? -clamp(slant || 10, 0, 10) : 0 }; }
  const b = BASES[id], c = s.contrast ?? 0.05, lean = italic ? clamp(slant || 10, 1, 20) : 0;
  // What the font has no axis for, instanceTTF draws into the outlines: width, thick-thin difference, slant and letter spacing.
  const past = lean > 10 && b.axes.slnt ? Math.atan(Math.tan(lean * Math.PI / 180) - Math.tan(Math.PI / 18)) * 180 / Math.PI : 0;
  const shape = { sx: b.axes.wdth ? 1 : clamp(s.width ?? 1, 0.6, 1.5), contrast: +(id === 'Fraunces' ? 0 : id === 'RobotoFlex' ? Math.max(0, c - 0.43) * 1.2 : clamp((c - 0.12) * 1.2, -0.12, 0.75)).toFixed(3), slant: +(b.axes.slnt ? past : lean).toFixed(1), track: ls };
  return { id, ...b, variation, shape, italic, attribution: `Based on ${b.name} (${b.license}), ${b.author}` };
}
