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

// a cut block seen from above: a flat top and four sloped edges, lit from the top left
function block(x, y, w, h, b, tone, hi = STONE_LL, lo = STONE_DD) {
  const X = x + w, Y = y + h;
  return rect(x, y, w, h, fill(tone)) +
    path(poly([[x, y], [X, y], [X - b, y + b], [x + b, y + b]]), fill(mix(tone, hi, 0.55))) +
    path(poly([[x, y], [x + b, y + b], [x + b, Y - b], [x, Y]]), fill(mix(tone, hi, 0.3))) +
    path(poly([[X, y], [X, Y], [X - b, Y - b], [X - b, y + b]]), fill(mix(tone, lo, 0.35))) +
    path(poly([[x, Y], [X, Y], [X - b, Y - b], [x + b, Y - b]]), fill(mix(tone, lo, 0.6)));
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

/* ---------- furniture ---------- */

const GLOW = radial('gl', [[0, FIRE_L, 0.55], [0.4, FIRE, 0.22], [1, FIRE, 0]], 0.5, 0.5, 0.5);

// small things set on tables: a pewter plate with a loaf, a tankard of ale, a candle, a closed book
function plate(cx, cy) {
  return shadow(circ(cx, cy, 12), 1.6) + circ(cx, cy, 12, `fill="${PEWTER}" stroke="${INK}" stroke-width="1.6"`) +
    circ(cx, cy, 8.4, `fill="${mix(PEWTER, LINEN, 0.3)}" stroke="${mix(PEWTER, INK, 0.45)}" stroke-width="1"`) + litRound(circ(cx, cy, 12)) +
    g(`transform="translate(${cx} ${cy}) rotate(-25)"`, shadow(ell(0, 0, 6.6, 4.4), 1) + ell(0, 0, 6.6, 4.4, `fill="${WOOD_LL}" stroke="${WOOD_DD}" stroke-width="1.2"`) +
      line('M-3 -2.4l1.4 4.6M0 -3l1.4 4.8M3 -2.4l1.2 4', WOOD_D, 1.1) + ell(-2, -1.6, 2.4, 1.1, `fill="${HOT}" opacity=".45"`));
}

function tankard(cx, cy) {
  const handle = (a) => rect(cx + 6, cy - 2.5, 5.5, 5, `rx="2" ${a}`);
  return shadow(circ(cx, cy, 7) + handle(''), 1.6) + handle(`fill="${WOOD_D}" stroke="${INK}" stroke-width="1.3"`) +
    circ(cx, cy, 7, `fill="${WOOD}" stroke="${INK}" stroke-width="1.6"`) + circ(cx, cy, 5.3, fill(WOOD_DD)) + // the rim, and ale inside
    circ(cx - 0.4, cy - 0.4, 4.3, fill(LINEN)) + circ(cx + 1.3, cy + 0.9, 0.9, fill(CANVAS_D)) + circ(cx - 1.4, cy + 1.6, 0.7, fill(CANVAS_D)) + // foam
    line(arc(cx, cy, 6.2, 160, 280), WOOD_LL, 1.1, 0.8);
}

// seen from above a candle flame is a bright dot, with a warm glow round it
function candle(cx, cy) {
  return defs(BRASS, GLOW) + circ(cx, cy, 24, 'fill="url(#gl)"') + shadow(circ(cx, cy, 8), 1.5) +
    circ(cx, cy, 8, `fill="url(#brass)" stroke="${INK}" stroke-width="1.5"`) + path(`M${cx + 2} ${cy + 3}q1.5 2.5 3.5 2.5q-.5-2.5-1-4z`, fill(LINEN)) +
    circ(cx, cy, 4.4, `fill="${LINEN}" stroke="${mix(INK, LINEN, 0.4)}" stroke-width="1"`) + circ(cx, cy, 2.8, fill(FIRE)) + circ(cx - 0.4, cy - 0.4, 1.5, fill(HOT));
}

function book(cx, cy, rot, cover = CLOTH) {
  const at = `transform="translate(${cx} ${cy}) rotate(${rot})"`;
  return shadow(rect(-12, -9, 24, 18, `rx="1.5" ${at}`), 1.8) + g(at,
    path('M5 8v6l1.6-1.6 1.6 1.6v-6z', `fill="${GOLD_D}" stroke="${INK}" stroke-width=".8"`) + // the ribbon
    rect(-12, -9, 24, 18, `rx="1.5" fill="${cover}"`) + rect(-12, -9, 5, 18, `rx="1.5" fill="${mix(cover, INK, 0.35)}"`) +
    rect(-4.5, -6, 13.5, 12, ink(1, GOLD)) + circ(2.2, 0, 2.2, fill(GOLD)) + lit(rect(-12, -9, 24, 18)) + rect(-12, -9, 24, 18, `rx="1.5" ${ink(1.5)}`));
}

function table() {
  const x = 8, y = 10, w = 178, h = 74, e = 12, top = rect(x, y, w, h, 'rx="5"');
  let pegs = '';
  for (const py of [y + 14, y + 37, y + 60]) pegs += circ(x + 6, py, 1.7, fill(WOOD_DD)) + circ(x + w - 6, py, 1.7, fill(WOOD_DD));
  return shadow(top, 5) + defs(`<clipPath id="top">${top}</clipPath>`) +
    // long boards, held by breadboard ends pegged across the grain
    g('clip-path="url(#top)"', boards(x + e, y, w - 2 * e, h, 3, 7) + board(x, y, e, h, WOOD, 3) + board(x + w - e, y, e, h, mix(WOOD, WOOD_D, 0.2), 4) +
      line(`M${x + e} ${y}V${y + h}M${x + w - e} ${y}V${y + h}`, INK, 1.6, 0.8) + pegs) +
    lit(top) + rect(x, y, w, h, `rx="5" ${ink(4.5)}`) +
    plate(52, 50) + tankard(80, 28) + tankard(124, 66) + book(152, 42, -10);
}

function roundtable() {
  const cx = 96, cy = 96, R = 82, top = circ(cx, cy, R);
  return shadow(top, 5) + defs(`<clipPath id="top">${top}</clipPath>`) +
    g('clip-path="url(#top)"', boards(cx - R, cy - R, 2 * R, 2 * R, 6, 11, 'v') + litRound(top)) +
    circ(cx, cy, R - 7, ink(1.3, WOOD_DD)) + line(arc(cx, cy, R - 3.5, 150, 300), WOOD_LL, 2, 0.6) + circ(cx, cy, R, ink(5)) + // the moulded edge
    candle(cx, cy) + tankard(cx - 42, cy - 24) + tankard(cx + 38, cy + 32) + plate(cx - 22, cy + 46) + plate(cx + 26, cy - 44);
}

function chair() {
  const seat = rect(18, 22, 62, 60, 'rx="7"'), back = 'M13 15Q49 8 85 15V27Q49 21 13 27z';
  // the back posts show their end grain
  const post = (x) => circ(x, 21, 6.5, `fill="${WOOD_L}" stroke="${INK}" stroke-width="2.5"`) + circ(x, 21, 3.8, ink(0.9, WOOD_D)) + circ(x - 0.5, 20.5, 1.3, fill(WOOD_D));
  return shadow(seat, 3.5) + defs(`<clipPath id="seat">${seat}</clipPath>`) +
    g('clip-path="url(#seat)"', boards(18, 22, 62, 60, 3, 12, 'h') + litRound(seat)) + rect(18, 22, 62, 60, `rx="7" ${ink(4)}`) +
    shadow(path(back) + circ(16, 21, 6.5) + circ(82, 21, 6.5), 5.5) + // the tall back throws its shadow on the seat
    path(back, fill(WOOD_D)) + grain(13, 12, 72, 13, 5) + line('M13 15.5Q49 8.5 85 15.5', WOOD_LL, 1.6, 0.7) + path(back, ink(3.5)) + post(16) + post(82);
}

function bed() {
  const head = rect(4, 4, 88, 16, 'rx="4"'), foot = rect(4, 180, 88, 12, 'rx="4"');
  const post = (x, y, r) => circ(x, y, r, `fill="${WOOD}" stroke="${INK}" stroke-width="2.2"`) + circ(x - r * 0.3, y - r * 0.3, r * 0.4, fill(WOOD_LL));
  return defs(lin('blk', [[0, CLOTH_L], [0.1, CLOTH], [0.85, CLOTH], [1, CLOTH_D]], [0, 0, 1, 0]), radial('pil', [[0, '#fbf7ee'], [0.6, LINEN], [1, CANVAS_D]], 0.4, 0.35, 0.8)) +
    shadow(rect(6, 6, 84, 186, 'rx="4"'), 4) + board(6, 6, 84, 186, WOOD_D, 61) + // the frame, its side rails showing
    rect(12, 20, 72, 160, `rx="6" fill="${CANVAS_L}" stroke="${mix(INK, CANVAS_D, 0.5)}" stroke-width="1.2"`) +
    // the blanket hangs over the mattress sides; a band of sheet is turned down over its top
    rect(10, 76, 76, 104, 'rx="5" fill="url(#blk)"') + rect(10, 158, 76, 7, fill(CLOTH_D)) + line('M10 156.5H86M10 166.5H86', GOLD, 1.2, 0.85) +
    line('M27 92Q32 120 27 152M64 88Q58 116 66 148', CLOTH_D, 3, 0.35) + line('M30 94Q35 120 30 150M67 90Q61 116 69 146', CLOTH_L, 2, 0.3) + // soft folds
    line('M44 118Q47 140 43 154', CLOTH_D, 2.4, 0.3) +
    lit(rect(10, 76, 76, 104)) + rect(10, 76, 76, 104, `rx="5" ${ink(2)}`) +
    shadow(rect(10, 69, 76, 12, 'rx="4"'), 1.2) + rect(10, 69, 76, 12, `rx="4" fill="${LINEN}" stroke="${mix(INK, CANVAS_D, 0.5)}" stroke-width="1.2"`) + line('M14 72H82', '#ffffff', 1.2, 0.5) +
    shadow(rect(18, 26, 60, 34, 'rx="12"'), 1.8) + rect(18, 26, 60, 34, `rx="12" fill="url(#pil)" stroke="${mix(INK, CANVAS_D, 0.5)}" stroke-width="1.6"`) +
    line('M26 43Q48 38 70 43M22 31q4 3 3 7M74 31q-4 3-3 7M22 55q4-3 3-7M74 55q-4-3-3-7', CANVAS_D, 1.2, 0.8) +
    shadow(head, 3.5) + board(4, 4, 88, 16, WOOD, 62) + rect(4, 4, 88, 16, `rx="4" ${ink(3)}`) + post(10, 12, 6.5) + post(86, 12, 6.5) +
    board(4, 180, 88, 12, WOOD, 63) + rect(4, 180, 88, 12, `rx="4" ${ink(3)}`) + post(10, 186, 5.5) + post(86, 186, 5.5) +
    rect(6, 6, 84, 186, `rx="4" ${ink(4)}`);
}

const BINDINGS = [CLOTH, '#2c5a78', '#5c6b30', '#b08a2f', '#4a3f6b', CLOTH_D, '#6b4a2e'];
// a row of books on a shelf: bindings of every colour, the page edges showing at the back, gilt bands on some spines
function shelfBooks(x0, x1, yBack, yFront, seed) {
  const R = rng(seed);
  let x = x0, out = '';
  while (x < x1 - 5) {
    if (R() < 0.08 && x > x0 + 10) { x += 4 + R() * 4; continue; } // a gap
    const w = Math.min(8 + R() * 7, x1 - x), d = (yFront - yBack) * (0.72 + R() * 0.28), y = yFront - d, c = BINDINGS[Math.floor(R() * BINDINGS.length)];
    out += rect(x, y, w, d, fill(c)) + rect(x + 1.3, y + 1.3, w - 2.6, 3.4, fill(mix(CANVAS, CANVAS_L, R()))) +
      (R() < 0.5 ? line(`M${r1(x + 1)} ${yFront - 5}h${r1(w - 2)}M${r1(x + 1)} ${yFront - 9}h${r1(w - 2)}`, GOLD, 1.1, 0.9) : '') +
      line(`M${r1(x + 1)} ${r1(y + 5)}V${yFront}`, HOT, 1.2, 0.35) + line(`M${r1(x + w - 1)} ${r1(y + 5)}V${yFront}`, SHADOW, 1.2, 0.35) + rect(x, y, w, d, ink(1));
    x += w;
  }
  return out;
}

function bookshelf() {
  const x = 6, y = 16, w = 184, h = 66, X = x + w, Y = y + h, body = rect(x, y, w, h, 'rx="3"');
  return shadow(body, 5) + rect(x, y, w, h, `rx="3" fill="${WOOD_DD}"`) +
    shelfBooks(x + 8, 96, y + 8, Y - 5, 3) + shelfBooks(102, X - 8, y + 8, Y - 5, 8) + rect(x + 8, y + 8, w - 16, 4, `fill="${SHADOW}" opacity=".3"`) +
    // the case: back board, ends, a middle divider and the front lip of the shelf
    board(x, y, w, 8, WOOD_D, 71) + board(x, y + 8, 8, h - 8, WOOD, 72) + board(X - 8, y + 8, 8, h - 8, WOOD_D, 73) + board(96, y + 8, 6, h - 13, WOOD, 74) +
    board(x + 8, Y - 5, w - 16, 5, WOOD_L, 75) + line(`M${x + 8} ${y + 8}V${Y}M${X - 8} ${y + 8}V${Y}M${x + 8} ${y + 8}H${X - 8}M96 ${y + 8}V${Y - 5}M102 ${y + 8}V${Y - 5}M${x + 8} ${Y - 5}H${X - 8}`, INK, 1.2, 0.8) +
    lit(body) + rect(x, y, w, h, `rx="3" ${ink(4.5)}`);
}

function rug() {
  const x = 12, y = 16, w = 176, h = 268, X = x + w, Y = y + h, cx = 100, cy = 150, INDIGO = '#2c5a78';
  const lozenge = (px, py, sx, sy = sx) => `M${r1(px)} ${r1(py - sy)}L${r1(px + sx)} ${r1(py)}L${r1(px)} ${r1(py + sy)}L${r1(px - sx)} ${r1(py)}z`;
  let fringe = '', band = '', field = '', star = '';
  for (let fx = x + 4; fx <= X - 3; fx += 4.5) fringe += `M${r1(fx)} ${y - 9}V${y}M${r1(fx)} ${Y}V${Y + 9}`;
  for (let px = x + 16; px <= X - 16; px += 12) band += lozenge(px, y + 8, 4) + lozenge(px, Y - 8, 4);
  for (let py = y + 16; py <= Y - 16; py += 12) band += lozenge(x + 8, py, 4) + lozenge(X - 8, py, 4);
  for (let j = 0, py = y + 32; py < Y - 26; j++, py += 16) for (let px = x + 30 + (j % 2) * 8; px < X - 26; px += 16) field += lozenge(px, py, 1.8);
  for (let i = 0; i < 16; i++) star += `${i ? 'L' : 'M'}${P(polar(cx, cy, i % 2 ? 6 : 15, i * 22.5 - 90))}`;
  const corner = (px, py, sx, sy) => path(`M${px} ${py}h${36 * sx}L${px} ${py + 36 * sy}z`, `fill="${INDIGO}" stroke="${GOLD}" stroke-width="1.5"`);
  return line(fringe, LINEN, 2.4) + line(fringe, CANVAS_D, 0.8, 0.7) +
    rect(x, y, w, h, `rx="3" fill="${CLOTH_D}"`) + path(band, fill(GOLD)) + // the border, then the field inside it
    rect(x + 16, y + 16, w - 32, h - 32, `fill="${CLOTH}" stroke="${GOLD}" stroke-width="2.5"`) + rect(x + 20, y + 20, w - 40, h - 40, ink(1, GOLD_D)) +
    path(field, `fill="${GOLD}" opacity=".4"`) +
    corner(x + 20, y + 20, 1, 1) + corner(X - 20, y + 20, -1, 1) + corner(x + 20, Y - 20, 1, -1) + corner(X - 20, Y - 20, -1, -1) +
    // the medallion: a lozenge in a lozenge, a star at its heart and pendants at its tips
    path(lozenge(cx, cy - 98, 7, 9) + lozenge(cx, cy + 98, 7, 9), `fill="${GOLD}" stroke="${GOLD_D}" stroke-width="1"`) +
    path(lozenge(cx, cy, 56, 88), `fill="${CLOTH_D}" stroke="${GOLD}" stroke-width="3"`) + path(lozenge(cx, cy, 40, 64), ink(1, GOLD_D)) +
    path(lozenge(cx, cy, 30, 48), `fill="${INDIGO}" stroke="${GOLD}" stroke-width="2"`) + path(`${star}z`, `fill="${GOLD}" stroke="${GOLD_D}" stroke-width="1"`) +
    circ(cx, cy, 3.5, fill(CLOTH_D)) + lit(rect(x, y, w, h)) + rect(x, y, w, h, `rx="3" ${ink(3, '#4a1a16')}`);
}

/* ---------- doors and passages ---------- */

function door() {
  // the cut ends of the wall either side, two stones each
  const jamb = (x) => block(x, 31, 13, 19, 3, STONE) + block(x, 50, 13, 19, 3, mix(STONE, STONE_D, 0.3)) + rect(x, 31, 13, 38, ink(3));
  const leaf = rect(15, 40, 70, 20);
  return shadow(rect(2, 31, 13, 38) + rect(85, 31, 13, 38), 2.5) + jamb(2) + jamb(85) +
    rect(15, 36.5, 70, 27, fill(mix(STONE_D, STONE, 0.35))) + line('M15 36.5H85M15 63.5H85', INK, 1.3, 0.6) + // the threshold either side of the door
    shadow(leaf, 2) + boards(15, 40, 70, 20, 4, 8, 'v') + lit(leaf) + rect(15, 40, 70, 20, ink(3.5)) +
    // strap hinges seen edge-on along both faces, the hinge pins, and a ring pull either side
    rect(17, 38.2, 27, 2.6, `rx="1" fill="${IRON}" stroke="${INK}" stroke-width=".8"`) + rect(17, 59.2, 27, 2.6, `rx="1" fill="${IRON}" stroke="${INK}" stroke-width=".8"`) +
    circ(16, 41.5, 3, `fill="${IRON}" stroke="${INK}" stroke-width="1.2"`) + circ(16, 58.5, 3, `fill="${IRON}" stroke="${INK}" stroke-width="1.2"`) +
    path('M70 40a4 4 0 0 1 8 0', ink(4.2)) + path('M70 40a4 4 0 0 1 8 0', ink(2.2, IRON_L)) + path('M70 60a4 4 0 0 0 8 0', ink(4.2)) + path('M70 60a4 4 0 0 0 8 0', ink(2.2, IRON));
}

function trapdoor() {
  const x = 7, y = 7, s = 84, f = 7, a = x + f, n = s - 2 * f, box = rect(x, y, s, s, 'rx="2"');
  // a strap with a pointed end, riveted across the boards, and its hinge knuckle on the frame
  const strap = (sy) => rect(x + 1, sy - 1, 9, 9, `rx="1.5" fill="${IRON_D}" stroke="${INK}" stroke-width="1.2"`) +
    path(`M${a + 1} ${sy}H${a + n - 16}l7 3.5-7 3.5H${a + 1}z`, `fill="url(#strap)" stroke="${INK}" stroke-width="1.3"`) +
    [a + 9, a + 24, a + 39, a + 52].map((rx) => rivet(rx, sy + 3.5, 1.5)).join('');
  const rc = [a + n - 15, a + n / 2];
  return defs(lin('strap', [[0, IRON_L], [0.4, IRON], [1, IRON_D]], [0, 0, 0, 1])) +
    shadow(box, 1.2) + frame(x, y, s, s, f, 81, [WOOD_D, mix(WOOD_D, WOOD_DD, 0.4), WOOD_D, mix(WOOD_D, WOOD_DD, 0.3)]) +
    rect(a, a, n, n, fill(SOOT)) + boards(a + 1.5, a + 1.5, n - 3, n - 3, 4, 82, 'v') + // the hatch sits in its frame with a dark gap round it
    line(`M${a + 1.5} ${a + n - 1.5}V${a + 1.5}H${a + n - 1.5}`, SHADOW, 3, 0.35) + strap(a + 10) + strap(a + n - 17) +
    rect(rc[0] - 2.5, rc[1] - 9.5, 5, 5, `fill="${IRON_D}" stroke="${INK}" stroke-width="1"`) + // the ring pull in its staple
    circ(rc[0], rc[1], 6.5, ink(4.4)) + circ(rc[0], rc[1], 6.5, ink(2.4, IRON)) + line(arc(rc[0], rc[1], 6.5, 170, 280), IRON_L, 1.2) +
    lit(box) + rect(x, y, s, s, `rx="2" ${ink(4)}`);
}

function ladder() {
  const rails = [25, 65], rungs = [16, 35, 54, 73];
  const geo = rails.map((rx) => rect(rx, 4, 10, 91, 'rx="5"')).join('') + rungs.map((ry) => rect(33, ry - 3, 34, 6, 'rx="3"')).join('');
  return defs(lin('rail', [[0, WOOD_LL], [0.45, WOOD], [1, WOOD_DD]], [0, 0, 1, 0]), lin('rung', [[0, WOOD_LL], [0.5, WOOD_L], [1, WOOD_D]], [0, 0, 0, 1])) +
    shadow(geo, 3.5) +
    rungs.map((ry) => rect(33, ry - 3, 34, 6, `rx="3" fill="url(#rung)" stroke="${INK}" stroke-width="1.5"`)).join('') +
    rails.map((rx, i) => rect(rx, 4, 10, 91, 'rx="5" fill="url(#rail)"') + grain(rx + 1.5, 7, 7, 85, 90 + i, WOOD_DD, 0.35) + rect(rx, 4, 10, 91, `rx="5" ${ink(2.6)}`) +
      rungs.map((ry) => ell(rx + 5, ry, 2.2, 2.6, fill(WOOD_DD)) + ell(rx + 4.4, ry - 0.6, 0.9, 1.1, fill(WOOD_L))).join('')).join(''); // the rungs' wedged ends
}

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w * 100} ${h * 100}" stroke-linejoin="round" stroke-linecap="round"><defs>${LIGHT}</defs>${body}</svg>`;

const ART = {
  crate: [1, 1, 'Crate', crate()],
  barrel: [1, 1, 'Barrel', barrel()],
  sacks: [1, 1, 'Sacks', sacks()],
  chest: [1, 1, 'Chest', chest()],
  cart: [2, 1, 'Cart', `<rect x="58" y="3" width="18" height="94" rx="4" fill="${INK}"/><rect x="124" y="3" width="18" height="94" rx="4" fill="${INK}"/><rect x="26" y="14" width="146" height="72" rx="4" fill="${WOOD}" stroke="${INK}" stroke-width="5"/><path d="M26 38h146M26 62h146" stroke="${WOOD_D}" stroke-width="3"/><path d="M172 30h26M172 70h26" stroke="${WOOD_D}" stroke-width="7" stroke-linecap="round"/><path d="M196 30v40" stroke="${WOOD_D}" stroke-width="5"/>`],
  wagon: [3, 2, 'Covered wagon', `<rect x="40" y="4" width="34" height="22" rx="5" fill="${INK}"/><rect x="40" y="174" width="34" height="22" rx="5" fill="${INK}"/><rect x="200" y="4" width="34" height="22" rx="5" fill="${INK}"/><rect x="200" y="174" width="34" height="22" rx="5" fill="${INK}"/><rect x="18" y="22" width="238" height="156" rx="10" fill="${WOOD}" stroke="${INK}" stroke-width="5"/><rect x="30" y="30" width="214" height="140" rx="30" fill="${CANVAS}" stroke="${CANVAS_D}" stroke-width="4"/><path d="M72 30v140M114 30v140M156 30v140M198 30v140" stroke="${CANVAS_D}" stroke-width="5"/><path d="M256 80h40M256 120h40" stroke="${WOOD_D}" stroke-width="8" stroke-linecap="round"/>`],
  table: [2, 1, 'Table', table()],
  roundtable: [2, 2, 'Round table', roundtable()],
  chair: [1, 1, 'Chair', chair()],
  bed: [1, 2, 'Bed', bed()],
  bookshelf: [2, 1, 'Bookshelf', bookshelf()],
  door: [1, 1, 'Door', door()],
  trapdoor: [1, 1, 'Trapdoor', trapdoor()],
  ladder: [1, 1, 'Ladder', ladder()],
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
  rug: [2, 3, 'Rug', rug()],
  rowboat: [1, 3, 'Rowboat', `<path d="M50 6Q92 60 88 200Q86 270 50 294Q14 270 12 200Q8 60 50 6z" fill="${WOOD}" stroke="${INK}" stroke-width="5"/><path d="M50 18Q80 70 78 200Q76 258 50 280Q24 258 22 200Q20 70 50 18z" fill="${WOOD_D}"/><path d="M20 110h60M18 190h64" stroke="${WOOD_L}" stroke-width="12"/><path d="M12 150h-10M88 150h10" stroke="${WOOD_D}" stroke-width="6" stroke-linecap="round"/>`],
  anvil: [1, 1, 'Anvil', `<rect x="28" y="60" width="44" height="26" rx="3" fill="${WOOD_D}" stroke="${INK}" stroke-width="4"/><path d="M12 30h54q18 0 26 12-10 6-26 6H62v14H38V48H20q-8-8-8-18z" fill="${IRON}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`],
};

export const PROPS = Object.entries(ART).map(([id, [w, h, name, body, light]]) => ({
  id, name, w, h, light: light || null,
  url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg(w, h, body))}`,
}));

export const propById = (id) => PROPS.find((p) => p.id === id) || null;
