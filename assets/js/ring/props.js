// Built-in props: top-down art drawn for the table (100 units per grid cell), as data-URI SVGs.
// Pigments echo the codex: oak and walnut, iron, field stone, moss, ember. Props can carry light (campfire, brazier).
// The light falls from the top left: upper-left faces are lit, lower-right ones shaded, and raised props cast a soft
// shadow down and to the right. Each prop is its own SVG document, so gradient and clip ids never collide.

const WOOD = '#9a7445', WOOD_D = '#6e5233', WOOD_L = '#b08a57', INK = '#2f261b', IRON = '#4b4d52', STONE = '#8b8579',
  STONE_D = '#625d54', STONE_L = '#a8a296', LEAF = '#4f6b34', LEAF_D = '#3a5226', LEAF_L = '#6d8b48', CLOTH = '#7d2b26',
  CANVAS = '#d9ccb0', CANVAS_D = '#b9a988', WATER = '#3d6b8c', FIRE = '#e09a35', FIRE_L = '#f6d47c', FIRE_D = '#b8471f';
// deeper shades and brighter lights of the same pigments, and brass, linen, rope, soot
const WOOD_DD = '#4f3a24', WOOD_LL = '#c9a46e', IRON_L = '#7d8088', IRON_D = '#2e2f33', STONE_DD = '#4a463f',
  STONE_LL = '#c4beb1', LEAF_DD = '#2a3d1b', LEAF_LL = '#8fae5e', CLOTH_D = '#5e1f1b', CLOTH_L = '#a0453a',
  CANVAS_L = '#eee5d0', GOLD = '#c8a24a', GOLD_L = '#ecd389', GOLD_D = '#8c6a26', LINEN = '#efe6d2', PEWTER = '#9c9d99',
  WATER_D = '#22415a', WATER_L = '#7fa9c4', ROPE = '#b39a68', SOOT = '#2a2420', HOT = '#fff4cf', SHADOW = '#1d150c';

/* ---------- drawing helpers ---------- */

const r1 = (v) => Math.round(v * 10) / 10; // one decimal keeps the data URIs short
const P = ([x, y]) => `${r1(x)} ${r1(y)}`;
const poly = (list) => `M${list.map(P).join('L')}z`;
const rng = (seed) => { let s = (seed * 7919) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const mix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
const rad = (a) => (a * Math.PI) / 180;
const polar = (cx, cy, r, a) => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];

const rect = (x, y, w, h, a = '') => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" ${a}/>`;
const circ = (cx, cy, r, a = '') => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" ${a}/>`;
const ell = (cx, cy, rx, ry, a = '') => `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" ${a}/>`;
const path = (d, a = '') => `<path d="${d}" ${a}/>`;
const g = (a, body) => `<g ${a}>${body}</g>`;
const fill = (c) => `fill="${c}"`;
const ink = (w = 4, c = INK) => `fill="none" stroke="${c}" stroke-width="${w}"`;
const line = (d, c, w, op = 1) => path(d, `${ink(w, c)}${op < 1 ? ` opacity="${op}"` : ''}`);

const stops = (list) => list.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('');
// a linear gradient runs from the lit top left to the shaded bottom right unless told otherwise
const lin = (id, list, [x1, y1, x2, y2] = [0, 0, 1, 1]) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
const radial = (id, list, cx = 0.36, cy = 0.32, r = 0.8) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;
const defs = (...list) => `<defs>${list.join('')}</defs>`;
const BRASS = lin('brass', [[0, GOLD_L], [0.5, GOLD], [1, GOLD_D]]);

// in every prop: two washes of light (flat and rounded), laid over a shape to light it from the top left
const LIGHT = lin('lt', [[0, HOT, 0.28], [0.5, HOT, 0], [0.5, SHADOW, 0], [1, SHADOW, 0.34]]) +
  radial('lr', [[0, HOT, 0.34], [0.45, HOT, 0], [0.55, SHADOW, 0], [1, SHADOW, 0.42]], 0.32, 0.28, 0.85);
const lit = (shape) => g('fill="url(#lt)" stroke="none"', shape);
const litRound = (shape) => g('fill="url(#lr)" stroke="none"', shape);

// soft contact shadow: the shape twice, dark and see-through, nudged down and to the right
const shadow = (shape, d = 4) => g(`fill="${SHADOW}" stroke="none"`,
  g(`opacity=".15" transform="translate(${r1(d * 1.4)} ${r1(d * 1.7)})"`, shape) + g(`opacity=".22" transform="translate(${r1(d * 0.6)} ${r1(d * 0.75)})"`, shape));

// a rivet or nail head: a dark dot with a glint on its upper left
const rivet = (x, y, r = 2) => circ(x, y, r, fill(IRON_D)) + circ(x - r * 0.35, y - r * 0.35, r * 0.42, fill(IRON_L));

// a slice of a ring between radii r0 and r2, from angle a0 to a1 (degrees, clockwise from the right)
function ringSeg(cx, cy, r0, r2, a0, a1) {
  const big = a1 - a0 > 180 ? 1 : 0;
  return `M${P(polar(cx, cy, r2, a0))}A${r1(r2)} ${r1(r2)} 0 ${big} 1 ${P(polar(cx, cy, r2, a1))}` +
    `L${P(polar(cx, cy, r0, a1))}A${r1(r0)} ${r1(r0)} 0 ${big} 0 ${P(polar(cx, cy, r0, a0))}z`;
}
const arc = (cx, cy, r, a0, a1) => `M${P(polar(cx, cy, r, a0))}A${r1(r)} ${r1(r)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${P(polar(cx, cy, r, a1))}`;

// a cloud-like outline: points round a circle joined by outward arcs (leaf clumps, a gathered sack top)
function scallop(cx, cy, r, n, R, jitter = 0.14) {
  const p = [];
  for (let i = 0; i < n; i++) p.push(polar(cx, cy, r * (1 - R() * jitter), ((i + (R() - 0.5) * 0.4) / n) * 360));
  return `M${P(p[0])}${p.map((a, i) => { const b = p[(i + 1) % n], q = r1(Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.62); return `A${q} ${q} 0 0 1 ${P(b)}`; }).join('')}z`;
}

// wavy grain lines along a board (it runs the long way), and now and then a knot
function grain(x, y, w, h, seed, c = WOOD_DD, op = 0.4) {
  const R = rng(seed), along = w >= h, L = along ? w : h, T = along ? h : w, n = Math.max(1, Math.round(T / 5));
  const at = (u, v) => P(along ? [x + u, y + v] : [x + v, y + u]);
  let d = '';
  for (let i = 0; i < n; i++) {
    const v = ((i + 0.25 + R() * 0.5) / n) * T, a = (R() - 0.5) * Math.min(4, T * 0.35), s = R() * L * 0.3, e = L - R() * L * 0.3;
    d += `M${at(s, v)}C${at(s + (e - s) / 3, v + a)} ${at(s + ((e - s) * 2) / 3, v - a)} ${at(e, v)}`;
  }
  let knot = '';
  if (R() < 0.4 && T > 6) {
    const u = L * (0.2 + R() * 0.6), v = T * (0.35 + R() * 0.3), [kx, ky] = along ? [x + u, y + v] : [x + v, y + u];
    knot = ell(kx, ky, along ? 3 : 1.5, along ? 1.5 : 3, `fill="${c}" opacity="${op + 0.25}"`);
  }
  return line(d, c, 1, op) + knot;
}

// one board: its tone and grain, a lit upper (or left) edge and a shaded lower (or right) one
function board(x, y, w, h, tone, seed) {
  const along = w >= h;
  const hi = along ? `M${r1(x)} ${r1(y + 0.8)}H${r1(x + w)}` : `M${r1(x + 0.8)} ${r1(y)}V${r1(y + h)}`;
  const lo = along ? `M${r1(x)} ${r1(y + h - 0.8)}H${r1(x + w)}` : `M${r1(x + w - 0.8)} ${r1(y)}V${r1(y + h)}`;
  return rect(x, y, w, h, fill(tone)) + grain(x, y, w, h, seed) + line(hi, WOOD_LL, 1.4, 0.55) + line(lo, WOOD_DD, 1.4, 0.5);
}

const OAK = [WOOD, WOOD_L, mix(WOOD, WOOD_D, 0.35), mix(WOOD, WOOD_L, 0.5)];
// boards side by side filling a box; run 'h' lays them lengthways left to right, 'v' top to bottom
function boards(x, y, w, h, n, seed, run = w >= h ? 'h' : 'v', tones = OAK) {
  const R = rng(seed);
  let out = '', seams = '';
  for (let i = 0; i < n; i++) {
    const tone = tones[Math.floor(R() * tones.length)];
    if (run === 'h') { const bh = h / n; out += board(x, y + i * bh, w, bh, tone, seed * 7 + i); if (i) seams += `M${r1(x)} ${r1(y + i * bh)}H${r1(x + w)}`; }
    else { const bw = w / n; out += board(x + i * bw, y, bw, h, tone, seed * 7 + i); if (i) seams += `M${r1(x + i * bw)} ${r1(y)}V${r1(y + h)}`; }
  }
  return out + line(seams, INK, 1.4, 0.7);
}

// four boards round the edge of a box (top and bottom run the full width), with their joints
function frame(x, y, w, h, f, seed, [t1, t2, t3, t4] = [WOOD, mix(WOOD, WOOD_D, 0.25), WOOD_L, WOOD]) {
  const X = x + w, Y = y + h;
  return board(x, y, w, f, t1, seed) + board(x, Y - f, w, f, t2, seed + 1) + board(x, y + f, f, h - 2 * f, t3, seed + 2) + board(X - f, y + f, f, h - 2 * f, t4, seed + 3) +
    line(`M${x} ${y + f}H${x + f}M${X - f} ${y + f}H${X}M${x} ${Y - f}H${x + f}M${X - f} ${Y - f}H${X}`, INK, 1.3, 0.8) + rect(x + f, y + f, w - 2 * f, h - 2 * f, ink(1.5));
}

/* ---------- containers ---------- */

function crate() {
  const x = 6, y = 6, s = 84, f = 11, a = x + f, b = x + s - f, n = s - 2 * f, c = x + s / 2;
  const box = rect(x, y, s, s, 'rx="3"'), turn = `transform="translate(${c} ${c}) rotate(-45)"`;
  // iron corner brackets, riveted through the frame
  const bracket = (px, py, sx, sy) => path(`M${px} ${py}h${18 * sx}v${5 * sy}h${-13 * sx}v${13 * sy}h${-5 * sx}z`, `fill="${IRON}" stroke="${INK}" stroke-width="1.3"`) +
    rivet(px + 12.5 * sx, py + 2.5 * sy, 1.6) + rivet(px + 2.5 * sx, py + 12.5 * sy, 1.6);
  return shadow(box) + defs(`<clipPath id="lid">${rect(a, a, n, n)}</clipPath>`) +
    g('clip-path="url(#lid)"', boards(a, a, n, n, 3, 4) +
      // the brace runs corner to corner and throws a shadow on the boards under it
      shadow(g(turn, rect(-50, -7, 100, 14)), 2.5) +
      g(turn, board(-50, -7, 100, 14, WOOD_L, 9) + line('M-50 -7H50M-50 7H50', INK, 1.6) + rivet(-24, 0, 1.6) + rivet(24, 0, 1.6)) +
      line(`M${a} ${b}V${a}H${b}`, SHADOW, 6, 0.4)) + // the frame's shadow on the lid
    frame(x, y, s, s, f, 21) +
    bracket(x, y, 1, 1) + bracket(x + s, y, -1, 1) + bracket(x, y + s, 1, -1) + bracket(x + s, y + s, -1, -1) +
    lit(box) + rect(x, y, s, s, `rx="3" ${ink(4.5)}`);
}

function barrel() {
  const cx = 47, cy = 47, R = 41, L = 28, n = 18, T = rng(6);
  let staves = '', seams = '', rivets = '';
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * 360, a1 = ((i + 1) / n) * 360;
    staves += path(ringSeg(cx, cy, L, R, a0, a1), fill(OAK[Math.floor(T() * 4)]));
    seams += `M${P(polar(cx, cy, L, a0))}L${P(polar(cx, cy, R, a0))}`;
  }
  for (let a = 25; a < 360; a += 60) rivets += rivet(...polar(cx, cy, 35, a), 1.4);
  return defs(`<clipPath id="lid">${circ(cx + 1.3, cy + 1.7, L - 1)}</clipPath>`) +
    shadow(circ(cx, cy, R)) + staves + line(seams, WOOD_DD, 1.2, 0.8) +
    // the iron hoop round the staves
    circ(cx, cy, 35, ink(4, IRON)) + circ(cx, cy, 37, ink(0.8, IRON_D)) + circ(cx, cy, 33, ink(0.8, IRON_D)) +
    litRound(circ(cx, cy, R)) + line(arc(cx, cy, 35.6, 150, 300), IRON_L, 1.2, 0.9) + rivets +
    // the lid sits down inside the stave ends (the chime), which shade its upper-left edge
    circ(cx, cy, L + 1.2, fill(WOOD_DD)) +
    g('clip-path="url(#lid)"', boards(cx - L, cy - L, 2 * L, 2 * L, 4, 5, 'v') + lit(circ(cx, cy, L))) +
    circ(cx, cy, L + 0.4, ink(1.6)) + circ(cx + 10, cy + 12, 3.4, fill(WOOD_DD)) + circ(cx + 9.6, cy + 11.6, 2.2, fill(WOOD_L)) +
    circ(cx, cy, R, ink(4.5));
}

// a grain sack lying on its side: a full body narrowing to a neck tied off at its left (mirrored: its right)
const SACK = 'M-15 -10C-7 -20 11 -21 20 -14C28 -8 28 8 20 14C11 21 -7 20 -15 10C-18 6 -21 3 -23 0C-21 -3 -18 -6 -15 -10z';
const RUFFLE = 'M-24 -3C-27 -9 -32 -11 -35 -9C-33 -7 -36 -5 -38 -2C-35 -1 -37 2 -36 5C-33 8 -28 8 -24 3z';
function sack(x, y, rot, s, flip, fillId) {
  const at = `transform="translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})"`, crease = mix(CANVAS_D, WOOD_D, 0.35);
  return shadow(path(SACK, at) + path(RUFFLE, at), 3) + g(at,
    path(RUFFLE, `fill="${CANVAS_D}" stroke="${INK}" stroke-width="2.2"`) + line('M-27 -2C-30 -4 -32 -5 -34 -5M-27 2C-30 3 -32 4 -34 4', crease, 1.2) +
    path(SACK, `fill="url(#${fillId})"`) +
    line('M-17 -5C-10 -9 -4 -13 3 -16M-18 0C-11 -1 -5 -1 1 -3M-17 5C-10 9 -5 12 1 15', crease, 1.5, 0.75) + // creases fanning from the neck
    line('M8 -18C12 -10 13 2 11 17', crease, 1.2, 0.45) +
    path('M-10 13C0 18 11 17 19 11', `fill="none" stroke="${WOOD_D}" stroke-width="1" stroke-dasharray="2 2.6" opacity=".7"`) + // stitching
    path(SACK, ink(3.4)) + rect(-26.5, -4.5, 4, 9, `rx="1.6" fill="${ROPE}" stroke="${INK}" stroke-width="1.5"`)); // the cord
}

function sacks() {
  const pale = [[0, CANVAS_L], [0.5, CANVAS], [1, CANVAS_D]], dun = [[0, mix(CANVAS, CANVAS_D, 0.3)], [0.55, CANVAS_D], [1, mix(CANVAS_D, WOOD_D, 0.45)]];
  return defs(radial('back', dun, 0.38, 0.3), radial('side', dun, 0.6, 0.3), radial('front', pale, 0.62, 0.3)) +
    sack(36, 34, -28, 0.9, false, 'back') + sack(70, 30, -30, 0.78, true, 'side') + sack(52, 67, -6, 1, true, 'front');
}

function chest() {
  const x = 9, y = 18, w = 78, h = 62, X = x + w, Y = y + h, body = rect(x, y, w, h, 'rx="3"');
  const band = (bx) => rect(bx, y - 2, 9, h + 4, `rx="1.5" fill="url(#band)" stroke="${INK}" stroke-width="1.5"`) + [8, 24, 40, 56].map((k) => rivet(bx + 4.5, y + k, 1.7)).join('');
  const corner = (px, py, sx, sy) => path(`M${px} ${py}h${13 * sx}l${-13 * sx} ${13 * sy}z`, `fill="url(#brass)" stroke="${INK}" stroke-width="1.3"`) + rivet(px + 3.8 * sx, py + 3.8 * sy, 1.3);
  let grains = '', seams = '';
  for (let i = 0; i < 4; i++) { grains += grain(x, y + i * 15.5, w, 15.5, 30 + i); if (i) seams += `M${x} ${y + i * 15.5}H${X}`; }
  // the domed lid: lit along its back, shaded towards its front edge
  return defs(lin('lid', [[0, WOOD_LL], [0.3, WOOD_L], [0.7, WOOD], [1, WOOD_D]], [0, 0, 0, 1]), lin('band', [[0, IRON_L], [0.35, IRON], [1, IRON_D]], [0, 0, 0, 1]), BRASS) +
    shadow(body, 4.5) + rect(x, y, w, h, 'rx="3" fill="url(#lid)"') + grains + line(seams, WOOD_DD, 1.5, 0.8) +
    lit(body) + band(x + 12) + band(X - 21) + corner(x, y, 1, 1) + corner(X, y, -1, 1) + corner(x, Y, 1, -1) + corner(X, Y, -1, -1) +
    rect(x, y, w, h, `rx="3" ${ink(4.5)}`) +
    // the hasp and the lock plate on the front edge
    rect(44.5, 60, 7, 12, `rx="1" fill="${IRON}" stroke="${INK}" stroke-width="1.3"`) +
    path('M40 68h16v10l-8 7-8-7z', `fill="url(#brass)" stroke="${INK}" stroke-width="1.6"`) + circ(48, 74, 1.8, fill(INK)) + rect(47.3, 74, 1.4, 4.5, fill(INK));
}

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w * 100} ${h * 100}" stroke-linejoin="round" stroke-linecap="round"><defs>${LIGHT}</defs>${body}</svg>`;

const ART = {
  crate: [1, 1, 'Crate', crate()],
  barrel: [1, 1, 'Barrel', barrel()],
  sacks: [1, 1, 'Sacks', sacks()],
  chest: [1, 1, 'Chest', chest()],
  cart: [2, 1, 'Cart', `<rect x="58" y="3" width="18" height="94" rx="4" fill="${INK}"/><rect x="124" y="3" width="18" height="94" rx="4" fill="${INK}"/><rect x="26" y="14" width="146" height="72" rx="4" fill="${WOOD}" stroke="${INK}" stroke-width="5"/><path d="M26 38h146M26 62h146" stroke="${WOOD_D}" stroke-width="3"/><path d="M172 30h26M172 70h26" stroke="${WOOD_D}" stroke-width="7" stroke-linecap="round"/><path d="M196 30v40" stroke="${WOOD_D}" stroke-width="5"/>`],
  wagon: [3, 2, 'Covered wagon', `<rect x="40" y="4" width="34" height="22" rx="5" fill="${INK}"/><rect x="40" y="174" width="34" height="22" rx="5" fill="${INK}"/><rect x="200" y="4" width="34" height="22" rx="5" fill="${INK}"/><rect x="200" y="174" width="34" height="22" rx="5" fill="${INK}"/><rect x="18" y="22" width="238" height="156" rx="10" fill="${WOOD}" stroke="${INK}" stroke-width="5"/><rect x="30" y="30" width="214" height="140" rx="30" fill="${CANVAS}" stroke="${CANVAS_D}" stroke-width="4"/><path d="M72 30v140M114 30v140M156 30v140M198 30v140" stroke="${CANVAS_D}" stroke-width="5"/><path d="M256 80h40M256 120h40" stroke="${WOOD_D}" stroke-width="8" stroke-linecap="round"/>`],
  table: [2, 1, 'Table', `<rect x="10" y="12" width="180" height="76" rx="6" fill="${WOOD_L}" stroke="${INK}" stroke-width="5"/><path d="M10 37h180M10 63h180" stroke="${WOOD_D}" stroke-width="2.5"/><circle cx="58" cy="50" r="7" fill="#d9ccb0" stroke="${INK}" stroke-width="2"/><rect x="128" y="40" width="22" height="18" rx="3" fill="${CLOTH}" opacity=".85"/>`],
  roundtable: [2, 2, 'Round table', `<circle cx="100" cy="100" r="80" fill="${WOOD_L}" stroke="${INK}" stroke-width="6"/><circle cx="100" cy="100" r="62" fill="none" stroke="${WOOD_D}" stroke-width="2.5"/><path d="M100 20v160M20 100h160" stroke="${WOOD_D}" stroke-width="2"/><circle cx="100" cy="100" r="12" fill="#d9ccb0" stroke="${INK}" stroke-width="2"/>`],
  chair: [1, 1, 'Chair', `<rect x="22" y="26" width="56" height="54" rx="6" fill="${WOOD}" stroke="${INK}" stroke-width="5"/><rect x="18" y="14" width="64" height="16" rx="4" fill="${WOOD_D}" stroke="${INK}" stroke-width="4"/><path d="M32 46h36M32 60h36" stroke="${WOOD_D}" stroke-width="2.5"/>`],
  bed: [1, 2, 'Bed', `<rect x="8" y="8" width="84" height="184" rx="6" fill="${WOOD}" stroke="${INK}" stroke-width="5"/><rect x="18" y="18" width="64" height="34" rx="10" fill="#efe6d2" stroke="${CANVAS_D}" stroke-width="3"/><rect x="14" y="62" width="72" height="124" rx="6" fill="${CLOTH}" stroke="${INK}" stroke-width="3"/><path d="M14 90h72" stroke="#5e1f1b" stroke-width="4"/>`],
  bookshelf: [2, 1, 'Bookshelf', `<rect x="6" y="20" width="188" height="60" rx="3" fill="${WOOD_D}" stroke="${INK}" stroke-width="5"/><g stroke="${INK}" stroke-width="1.5"><rect x="14" y="28" width="12" height="44" fill="${CLOTH}"/><rect x="28" y="28" width="10" height="44" fill="#2c5a78"/><rect x="40" y="30" width="14" height="42" fill="#5c6b30"/><rect x="56" y="28" width="9" height="44" fill="#b08a2f"/><rect x="67" y="31" width="13" height="41" fill="${CLOTH}"/><rect x="84" y="28" width="11" height="44" fill="#4a3f6b"/><rect x="97" y="29" width="15" height="43" fill="#2c5a78"/><rect x="114" y="28" width="10" height="44" fill="#5c6b30"/><rect x="126" y="31" width="12" height="41" fill="#b08a2f"/><rect x="140" y="28" width="14" height="44" fill="${CLOTH}"/><rect x="156" y="30" width="10" height="42" fill="#4a3f6b"/><rect x="168" y="28" width="16" height="44" fill="#2c5a78"/></g>`],
  door: [1, 1, 'Door', `<rect x="2" y="36" width="10" height="28" fill="${STONE_D}"/><rect x="88" y="36" width="10" height="28" fill="${STONE_D}"/><rect x="12" y="40" width="76" height="20" rx="2" fill="${WOOD}" stroke="${INK}" stroke-width="4"/><path d="M31 40v20M50 40v20M69 40v20" stroke="${WOOD_D}" stroke-width="2.5"/><circle cx="78" cy="50" r="4" fill="${IRON}"/>`],
  trapdoor: [1, 1, 'Trapdoor', `<rect x="14" y="14" width="72" height="72" rx="3" fill="${WOOD_D}" stroke="${INK}" stroke-width="5"/><path d="M14 38h72M14 62h72" stroke="${INK}" stroke-width="2.5"/><path d="M26 14v72M74 14v72" stroke="${IRON}" stroke-width="5"/><circle cx="50" cy="50" r="9" fill="none" stroke="${IRON}" stroke-width="4"/>`],
  ladder: [1, 1, 'Ladder', `<path d="M30 6v88M70 6v88" stroke="${WOOD_D}" stroke-width="9" stroke-linecap="round"/><path d="M30 18h40M30 38h40M30 58h40M30 78h40" stroke="${WOOD}" stroke-width="7"/><path d="M30 6v88M70 6v88" stroke="${INK}" stroke-width="2" fill="none"/>`],
  boulder: [1, 1, 'Boulder', `<path d="M18 58L12 38 28 18 54 12 78 22 90 46 84 72 62 88 34 86z" fill="${STONE}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M30 30l18 6 8 18M60 26l10 16M40 64l18 8" stroke="${STONE_D}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M30 24l20-6" stroke="${STONE_L}" stroke-width="4" stroke-linecap="round"/>`],
  rubble: [1, 1, 'Rubble', `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M14 30l14-12 16 8-4 16-18 2z" fill="${STONE}"/><path d="M52 18l20 2 6 16-14 8-12-8z" fill="${STONE_L}"/><path d="M24 62l18-4 10 14-10 14-18-6z" fill="${STONE_D}"/><path d="M60 54l18-2 10 16-10 16-16-6z" fill="${STONE}"/><path d="M46 44l8-2 4 8-8 4z" fill="${STONE_L}"/></g>`],
  pillar: [1, 1, 'Pillar', `<rect x="10" y="10" width="80" height="80" rx="4" fill="${STONE_D}" stroke="${INK}" stroke-width="4"/><circle cx="50" cy="50" r="32" fill="${STONE_L}" stroke="${INK}" stroke-width="4"/><circle cx="50" cy="50" r="22" fill="none" stroke="${STONE}" stroke-width="4" stroke-dasharray="6 5"/>`],
  wall: [1, 1, 'Stone wall', `<rect x="2" y="2" width="96" height="96" fill="${STONE}" stroke="${INK}" stroke-width="4"/><path d="M2 34h96M2 66h96M34 2v32M74 2v32M18 34v32M58 34v32M40 66v32M82 66v32" stroke="${STONE_D}" stroke-width="4"/>`],
  statue: [1, 1, 'Statue', `<rect x="8" y="8" width="84" height="84" rx="3" fill="${STONE_D}" stroke="${INK}" stroke-width="4"/><rect x="18" y="18" width="64" height="64" rx="2" fill="${STONE}" stroke="${INK}" stroke-width="2"/><circle cx="50" cy="40" r="11" fill="${STONE_L}" stroke="${INK}" stroke-width="3"/><path d="M30 72q20-26 40 0z" fill="${STONE_L}" stroke="${INK}" stroke-width="3"/>`],
  altar: [2, 1, 'Altar', `<rect x="10" y="16" width="180" height="68" rx="4" fill="${STONE_L}" stroke="${INK}" stroke-width="5"/><rect x="70" y="16" width="60" height="68" fill="${CLOTH}" stroke="${INK}" stroke-width="2"/><circle cx="40" cy="50" r="8" fill="${FIRE_L}" stroke="${FIRE_D}" stroke-width="3"/><circle cx="160" cy="50" r="8" fill="${FIRE_L}" stroke="${FIRE_D}" stroke-width="3"/><path d="M100 34v32M88 46h24" stroke="#c8a24a" stroke-width="4"/>`],
  coffin: [1, 2, 'Coffin', `<path d="M30 8h40l16 40-6 144H20l-6-144z" fill="${WOOD_D}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M50 40v80M34 64h32" stroke="${WOOD_L}" stroke-width="5"/>`],
  well: [1, 1, 'Well', `<circle cx="50" cy="50" r="42" fill="${STONE}" stroke="${INK}" stroke-width="5"/><circle cx="50" cy="50" r="26" fill="${WATER}" stroke="${STONE_D}" stroke-width="5"/><path d="M8 50h84" stroke="${WOOD_D}" stroke-width="7"/><circle cx="50" cy="50" r="6" fill="${WOOD}" stroke="${INK}" stroke-width="2"/>`],
  campfire: [1, 1, 'Campfire', `<g stroke="${INK}" stroke-width="3">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<circle cx="${50 + Math.cos((a * Math.PI) / 180) * 34}" cy="${50 + Math.sin((a * Math.PI) / 180) * 34}" r="9" fill="${STONE}"/>`).join('')}</g><path d="M30 60l40-20M30 40l40 20" stroke="${WOOD_D}" stroke-width="8" stroke-linecap="round"/><path d="M50 26q16 14 8 28 10-4 6-14 10 14-2 26-14 8-26-2-10-10 0-26 4 8 10 8-4-12 14-20z" fill="${FIRE}" stroke="${FIRE_D}" stroke-width="2"/><path d="M50 44q8 6 2 14-8 2-8-6z" fill="${FIRE_L}"/>`, { bright: 20, dim: 20 }],
  brazier: [1, 1, 'Brazier', `<circle cx="50" cy="50" r="38" fill="${IRON}" stroke="${INK}" stroke-width="5"/><circle cx="50" cy="50" r="28" fill="#2a2420"/><circle cx="50" cy="50" r="22" fill="${FIRE_D}"/><circle cx="50" cy="50" r="15" fill="${FIRE}"/><circle cx="47" cy="47" r="7" fill="${FIRE_L}"/>`, { bright: 10, dim: 10 }],
  torch: [1, 1, 'Torch', `<path d="M50 88V48" stroke="${WOOD_D}" stroke-width="10" stroke-linecap="round"/><path d="M50 14q14 14 6 26 6 0 4-8 6 12-10 18-16-2-14-16 2 6 6 6-6-12 8-26z" fill="${FIRE}" stroke="${FIRE_D}" stroke-width="2"/><path d="M50 34q5 4 1 10-6 0-5-6z" fill="${FIRE_L}"/>`, { bright: 20, dim: 20 }],
  tree: [2, 2, 'Tree', `<circle cx="100" cy="100" r="86" fill="${LEAF_D}"/><circle cx="72" cy="78" r="44" fill="${LEAF}"/><circle cx="128" cy="84" r="46" fill="${LEAF}"/><circle cx="96" cy="130" r="48" fill="${LEAF}"/><circle cx="84" cy="70" r="20" fill="${LEAF_L}"/><circle cx="132" cy="76" r="16" fill="${LEAF_L}"/><circle cx="100" cy="100" r="86" fill="none" stroke="${INK}" stroke-width="5"/>`],
  bush: [1, 1, 'Bush', `<circle cx="36" cy="44" r="24" fill="${LEAF}" stroke="${INK}" stroke-width="4"/><circle cx="62" cy="40" r="22" fill="${LEAF}" stroke="${INK}" stroke-width="4"/><circle cx="52" cy="64" r="26" fill="${LEAF_D}" stroke="${INK}" stroke-width="4"/><circle cx="44" cy="40" r="8" fill="${LEAF_L}"/>`],
  tent: [2, 2, 'Tent', `<rect x="14" y="14" width="172" height="172" rx="6" fill="${CANVAS}" stroke="${INK}" stroke-width="5"/><path d="M14 14L100 100 186 14M14 186L100 100 186 186" stroke="${CANVAS_D}" stroke-width="4" fill="none"/><path d="M100 14v172" stroke="${WOOD_D}" stroke-width="7"/><path d="M14 14L100 100 14 186z" fill="${CANVAS_D}" opacity=".45"/>`],
  rug: [2, 3, 'Rug', `<rect x="10" y="10" width="180" height="280" rx="4" fill="${CLOTH}" stroke="#4a1a16" stroke-width="5"/><rect x="26" y="26" width="148" height="248" fill="none" stroke="#c8a24a" stroke-width="4"/><path d="M100 70l50 80-50 80-50-80z" fill="#5e1f1b" stroke="#c8a24a" stroke-width="3"/><circle cx="100" cy="150" r="14" fill="#c8a24a"/>`],
  rowboat: [1, 3, 'Rowboat', `<path d="M50 6Q92 60 88 200Q86 270 50 294Q14 270 12 200Q8 60 50 6z" fill="${WOOD}" stroke="${INK}" stroke-width="5"/><path d="M50 18Q80 70 78 200Q76 258 50 280Q24 258 22 200Q20 70 50 18z" fill="${WOOD_D}"/><path d="M20 110h60M18 190h64" stroke="${WOOD_L}" stroke-width="12"/><path d="M12 150h-10M88 150h10" stroke="${WOOD_D}" stroke-width="6" stroke-linecap="round"/>`],
  anvil: [1, 1, 'Anvil', `<rect x="28" y="60" width="44" height="26" rx="3" fill="${WOOD_D}" stroke="${INK}" stroke-width="4"/><path d="M12 30h54q18 0 26 12-10 6-26 6H62v14H38V48H20q-8-8-8-18z" fill="${IRON}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`],
};

export const PROPS = Object.entries(ART).map(([id, [w, h, name, body, light]]) => ({
  id, name, w, h, light: light || null,
  url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg(w, h, body))}`,
}));

export const propById = (id) => PROPS.find((p) => p.id === id) || null;
