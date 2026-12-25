// Gothic letters written with a broad pen held at a fixed slant: skeleton paths in, filled polygons out.
// Units: x-height 100, baseline 0, y up. Paths use M, L, C. A path that starts with "h" is a hairline.
// An entry is [advance, path, path...].
const stem = (x, top = 100, foot = 1) => `M${x - 11} ${top - 1} L${x} ${top - 13} L${x} ${foot ? 13 : 0}${foot ? ` L${x + 11} 2` : ''}`;
const tall = x => `M${x - 2} 160 L${x + 10} 168 L${x} 150 L${x} 13 L${x + 11} 2`;
const bowl = (l, r) => [`M${l} 86 L${l} 14 L${(l + r) / 2} 0`, `M${l} 86 L${(l + r) / 2} 100 L${r} 86 L${r} 14 L${(l + r) / 2} 0`];
const arch = (x, x2) => `M${x} 80 L${(x + x2) / 2 + 2} 99 L${x2} 85 L${x2} 13 L${x2 + 11} 2`;

export const LOWER = {
  a: [70, 'M14 86 L32 100 L48 86 L48 13 L59 2', 'M48 56 L16 40 L16 14 L32 2 L48 16'],
  b: [72, tall(18), 'M18 82 L38 100 L54 84 L54 14 L36 0 L18 12'],
  c: [58, 'M18 88 L18 13 L30 1 L48 14', 'M18 88 L33 100 L48 86'],
  d: [72, 'M8 148 L16 156 L54 100 L54 14 L36 0 L18 12 L18 82 L36 100 L54 84'],
  e: [60, 'M18 87 L18 13 L31 1 L49 14', 'M18 87 L32 100 L47 86 L47 70', 'h M47 70 L18 46'],
  f: [52, 'M24 138 L24 0', 'M24 138 L35 160 L50 150', 'M10 99 L46 99'],
  g: [72, 'M16 86 L16 26 L30 13 L52 26', 'M16 86 L33 100 L52 86', 'M42 100 L54 89 L54 -30 L34 -52 L12 -40'],
  h: [72, tall(18), 'M18 80 L38 99 L54 85 L54 10 L46 -24 L32 -44'],
  i: [40, stem(20), 'M15 132 L27 120'],
  j: [40, 'M10 99 L21 88 L21 -30 L6 -52 L-10 -40', 'M16 132 L28 120'],
  k: [68, tall(18), 'M18 82 L38 100 L56 86 L54 72 L24 56 L52 44 L52 13 L63 2'],
  l: [40, tall(20)],
  m: [112, stem(19), arch(19, 55), arch(55, 91)],
  n: [76, stem(19), arch(19, 55)],
  o: [70, ...bowl(16, 52)],
  p: [72, 'M7 99 L18 88 L18 -46', 'h M6 -50 L32 -46', 'M18 82 L38 100 L54 84 L54 14 L36 0 L18 12'],
  q: [72, 'M16 86 L16 14 L32 0 L54 16', 'M16 86 L33 100 L54 88', 'M54 100 L54 -48', 'h M42 -52 L66 -44'],
  r: [52, stem(18), 'M18 80 L34 98 L46 86'],
  s: [64, 'M50 86 L34 100 L16 86 L16 66 L50 38 L50 14 L32 0 L14 14', 'h M50 86 L52 74', 'h M14 14 L12 27'],
  t: [52, 'M22 122 L22 14 L34 2 L48 14', 'M8 99 L44 99'],
  u: [76, 'M8 99 L19 87 L19 14 L32 1 L55 18', 'M46 99 L56 88 L56 13 L66 3'],
  v: [72, 'M7 99 L18 88 L18 18 L36 0 L54 16 L54 82 L40 100'],
  w: [106, 'M7 99 L18 88 L18 16 L34 0 L52 18', 'M52 96 L52 18 L68 0 L88 16 L88 82 L74 100'],
  x: [66, 'M9 92 L20 100 L46 8 L56 2', 'h M54 100 L14 0', 'M10 6 L18 -2'],
  y: [74, 'M7 99 L18 88 L18 16 L34 2 L54 18', 'M44 99 L55 88 L55 -30 L36 -52 L14 -40'],
  z: [62, 'M10 90 L20 100 L50 92 L18 12 L30 10 L44 0 L54 10', 'h M18 54 L46 54'],
};

// Capitals: a heavy upright or bowl, a hairline partner, and a curled lead-in.
const lead = (x, y = 138) => `M${x - 18} ${y - 6} C${x - 12} ${y + 14} ${x + 4} ${y + 14} ${x + 14} ${y + 2}`;
const spine = x => `s M${x} 112 L${x} 40`;
const post = (x, top = 138) => `M${x} ${top} L${x} 18 C${x} 6 ${x - 8} 0 ${x - 18} 6`;
const belly = (x, r) => `M${x} 134 C${x + 26} 160 ${r} 140 ${r} 80 C${r} 30 ${x + 30} -8 ${x - 10} 4`;
export const UPPER = {
  A: [116, 'M10 8 C26 -10 40 20 46 60 C52 100 62 136 82 146', 'M82 146 L84 18 L96 3', 'M36 64 L84 70', lead(82, 142), 'h M70 130 C62 90 58 40 40 12'],
  B: [108, post(32), 'M20 134 C44 158 80 152 80 116 C80 92 60 80 40 76', 'M40 78 C70 84 90 66 88 40 C86 6 52 -10 22 8'],
  C: [100, 'M80 130 C68 152 44 150 30 126 C14 98 14 46 30 20 C46 -6 72 -2 86 22', 'h M80 130 L82 108', spine(30)],
  D: [114, post(36), belly(22, 94), lead(36, 142), spine(36)],
  E: [98, 'M78 132 C66 152 42 150 28 126 C12 98 12 46 28 20 C44 -6 70 -2 84 22', 'M30 74 L66 78', 'h M78 132 L82 110', spine(28)],
  F: [94, post(34, 136), 'M14 130 C30 154 52 138 66 140 C78 142 84 146 88 156', 'M34 80 L68 84'],
  G: [116, 'M82 128 C70 154 40 150 26 124 C10 96 10 46 26 20 C44 -8 78 -6 94 20', 'M94 20 L94 68 L60 68', 'h M82 128 L86 108', spine(24)],
  H: [116, post(32), lead(32, 142), 'M32 74 C48 100 84 96 86 66 C88 30 82 -10 62 -34', 'M76 8 L98 2'],
  I: [76, 'M20 132 C32 156 52 148 46 120 L44 30 C44 8 26 -10 10 8', lead(40, 140)],
  J: [80, 'M22 132 C34 156 58 148 52 120 L50 0 C50 -34 26 -54 6 -36', 'M32 68 L70 68'],
  K: [112, post(32), lead(32, 142), 'M88 140 C76 104 56 82 32 74', 'M36 76 C68 76 66 16 92 2 L102 10'],
  L: [100, 'M70 138 C52 158 30 142 36 118 C42 92 42 44 32 18', 'M10 6 C30 26 48 -4 66 2 C76 4 84 12 90 22', 'h M70 138 L72 120'],
  M: [152, 'M8 12 C26 -8 34 40 34 100 L34 128', 'M20 132 C34 154 62 150 68 118 L68 8', 'M68 112 C80 156 118 152 120 114 L120 18 L134 3'],
  N: [122, 'M32 138 L32 14 L20 2', 'M32 108 C52 146 96 146 96 98 L96 16 C96 4 104 0 114 10', lead(32, 142)],
  O: [116, 'M54 148 C30 140 16 112 16 74 C16 34 34 2 60 0', 'M54 148 C80 144 100 112 100 74 C100 32 82 4 60 0', spine(26)],
  P: [106, post(34, 138), 'M16 130 C38 162 92 156 90 108 C88 70 58 62 36 66', 'h M20 -2 L48 4'],
  Q: [116, 'M54 148 C30 140 16 112 16 74 C16 34 34 2 60 0', 'M54 148 C80 144 100 112 100 74 C100 32 82 4 60 0', 'M46 22 C66 30 74 -24 102 -20', spine(26)],
  R: [110, post(32, 138), 'M16 130 C36 160 86 156 82 112 C80 88 58 76 36 74', 'M48 76 C76 66 66 14 90 2 L102 12'],
  S: [98, 'M78 124 C72 154 30 156 24 122 C18 86 80 72 78 38 C76 -4 28 -10 14 26', 'h M14 26 L14 44'],
  T: [104, 'M10 124 C18 156 42 146 60 146 C76 146 88 150 96 160', 'M54 146 C28 118 20 80 24 46 C28 6 62 -12 90 16'],
  U: [116, lead(32, 140), 'M32 138 L32 36 C32 -2 62 -10 86 24', 'M86 144 L86 18 L98 3'],
  V: [112, lead(30, 140), 'M30 138 L30 38 C30 0 60 -10 80 12', 'M80 12 C102 46 100 110 80 138 C78 148 86 154 96 150'],
  W: [154, lead(28, 140), 'M28 138 L28 36 C28 -2 56 -10 72 18', 'M72 134 L72 36 C72 -2 100 -10 120 14', 'M120 14 C142 46 142 110 122 138 C120 148 128 154 138 150'],
  X: [108, 'M16 128 C24 156 46 148 54 112 L68 34 C72 4 84 -4 96 10', 'M94 146 C72 130 48 40 30 8 C24 -2 14 0 10 8', 'M30 72 L82 76'],
  Y: [108, lead(28, 140), 'M28 138 L28 80 C28 48 56 40 80 62', 'M82 146 L82 0 C82 -36 52 -54 24 -34'],
  Z: [102, 'M14 126 C24 158 46 140 62 140 C74 140 82 144 88 152 L22 14', 'M14 4 C32 26 50 -6 68 0 C78 2 84 12 88 24', 'M34 74 L74 78'],
};

export const OTHER = {
  0: [78, ...bowl(18, 58), 'h M22 24 L54 76'], 1: [56, 'M10 78 L32 100 L32 0'], 2: [72, 'M16 84 L32 100 L52 88 L52 70 L16 8 L28 12 L44 0 L60 10'],
  3: [70, 'M16 88 L32 100 L50 88 L50 74 L30 56 L52 42 L52 0 L34 -26 L12 -36'], 4: [74, 'M44 100 L12 36 L64 36', 'M46 70 L46 -40'],
  5: [70, 'M54 100 L22 100 L18 58 L36 66 L52 50 L52 16 L34 -8 L12 -4'], 6: [72, 'M50 146 C24 128 16 100 16 60 L16 16 L34 0 L54 14 L54 50 L36 64 L18 50'],
  7: [68, 'M12 96 L24 104 L42 96 L56 100 L24 -10'], 8: [72, 'M34 148 L16 132 L16 108 L54 72 L54 18 L34 0 L16 18 L16 52 L54 100 L54 132 L34 148'],
  9: [72, 'M52 96 L34 82 L16 96 L16 134 L34 150 L54 134 L54 50 C54 8 40 -20 14 -36'],
  '.': [34, 'M12 12 L22 2'], ',': [34, 'M12 12 L22 2 L12 -22'], '!': [36, 'M18 148 L18 40', 'M12 12 L22 2'], '?': [68, 'M14 134 L32 150 L52 136 L52 112 L28 84 L28 42', 'M22 12 L32 2'],
  "'": [30, 'M14 152 L20 140 L12 120'], '"': [50, 'M14 152 L20 140 L12 120', 'M34 152 L40 140 L32 120'], '-': [52, 'M10 52 L40 58'], ':': [34, 'M12 80 L22 70', 'M12 12 L22 2'], ';': [34, 'M12 80 L22 70', 'M12 12 L22 2 L12 -22'],
  '(': [44, 'M32 158 C14 120 14 20 32 -20'], ')': [44, 'M12 158 C30 120 30 20 12 -20'],
  '&': [104, 'M78 4 L30 92 C16 120 30 148 48 146 C68 144 68 112 46 96 C20 78 12 54 16 32 C24 -6 66 -10 84 52', 'M68 56 L98 56'], ' ': [42],
};
export const GOTHIC = { ...LOWER, ...UPPER, ...OTHER };

const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
function points(path) {
  const out = []; let at;
  for (const [, op, args] of path.matchAll(/([MLC])([^MLC]*)/g)) {
    const n = args.trim().split(/\s+/).map(Number);
    if (op === 'C') { for (let k = 1; k <= 10; k++) out.push([bez(at[0], n[0], n[2], n[4], k / 10), bez(at[1], n[1], n[3], n[5], k / 10)]); at = [n[4], n[5]]; }
    else { at = [n[0], n[1]]; out.push(at); }
  }
  return out;
}
function hull(p) {
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = list => { const h = []; for (const q of list) { while (h.length > 1) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break; h.pop(); } h.push(q); } h.pop(); return h; };
  return half(p).concat(half([...p].reverse()));
}

// style: pen (width), angle (degrees), wide (horizontal scale), tall (ascender and capital scale), thin (hairline share)
// Paths in, filled polygons out. `wide` comes back larger for a heavy pen, so the insides stay open.
export function nibShapes(paths, { pen = 24, angle = 40, wide = 1, tall = 1, thin = .22 } = {}) {
  wide *= Math.max(1, pen / 24) ** .8;
  const a = angle * Math.PI / 180, cx = Math.cos(a), cy = Math.sin(a), shapes = [];
  const fit = ([x, y]) => [x * wide + pen * .2, y > 100 ? 100 + (y - 100) * tall : y < 0 ? y * tall : y];
  for (const path of paths) {
    const side = path[0] === 's', hair = side || path[0] === 'h', w = hair ? pen * thin : pen, t = pen * .09;
    const pts = points(path).map(fit).map(([x, y]) => [side ? x + pen * .95 : x, y]);
    const nib = ([x, y]) => [-1, 1].flatMap(i => [-1, 1].map(j => [x + i * cx * w / 2 - j * cy * t, y + i * cy * w / 2 + j * cx * t]));
    for (let i = 1; i < pts.length; i++) shapes.push(hull([...nib(pts[i - 1]), ...nib(pts[i])]));
  }
  return { shapes, wide };
}
export function gothic(ch, style = {}) {
  const g = GOTHIC[ch]; if (!g) return null;
  const n = nibShapes(g.slice(1), style);
  return { advance: g[0] * n.wide + (style.pen || 24) * .4, shapes: n.shapes };
}
