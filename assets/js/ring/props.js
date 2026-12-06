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

// a faceted rock: a flat top with sloped facets round it, each shaded by how squarely it faces the light;
// `over` is drawn clipped to the rock (moss, cracks) and needs a clip `id`
function rock(cx, cy, r, seed, { n = 7, tone = STONE, squash = 0.9, w = 3.5, sh = r * 0.12, over = '', id = '' } = {}) {
  const R = rng(seed), off = R() * 360, outer = [], inner = [];
  for (let i = 0; i < n; i++) {
    const a = off + ((i + (R() - 0.5) * 0.5) / n) * 360, ro = r * (0.8 + R() * 0.2), ri = ro * (0.42 + R() * 0.16);
    outer.push([cx + Math.cos(rad(a)) * ro, cy + Math.sin(rad(a)) * ro * squash]);
    inner.push([cx - r * 0.1 + Math.cos(rad(a)) * ri, cy - r * 0.12 + Math.sin(rad(a)) * ri * squash]);
  }
  let facets = '', edges = '';
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [ax, ay] = outer[i], [bx, by] = outer[j], len = Math.hypot(bx - ax, by - ay) || 1;
    const lit = (0.8 * (bx - ax) - 0.6 * (by - ay)) / len; // how much this facet faces the light (up and to the left)
    facets += path(poly([outer[i], outer[j], inner[j], inner[i]]), fill(lit > 0 ? mix(tone, STONE_LL, lit * 0.75) : mix(tone, STONE_DD, -lit * 0.85)));
    edges += `M${P(inner[i])}L${P(outer[i])}`;
  }
  const out = poly(outer), seam = mix(INK, tone, 0.45);
  return (sh ? shadow(path(out), sh) : '') + facets + path(poly(inner), fill(mix(tone, STONE_LL, 0.3))) + line(edges, seam, 1.1) + path(poly(inner), ink(1.1, seam)) +
    (over ? defs(`<clipPath id="${id}">${path(out)}</clipPath>`) + g(`clip-path="url(#${id})"`, over) : '') + path(out, ink(w));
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

/* ---------- stone ---------- */

function boulder() {
  const R = rng(4);
  // a patch of moss on the north face, and a couple of cracks
  const moss = path(scallop(31, 27, 12, 7, R), `fill="${LEAF_D}" opacity=".85"`) + path(scallop(29, 25, 8, 6, R), `fill="${LEAF}" opacity=".9"`) +
    path(scallop(19, 40, 6, 6, R), `fill="${LEAF_D}" opacity=".8"`) + [[27, 22], [32, 25], [29, 28], [18, 39]].map(([x, y]) => circ(x, y, 1.2, fill(LEAF_L))).join('') +
    line('M49 37l5 9-3 7 4 6M64 30l4 6', mix(INK, STONE, 0.4), 1.3);
  return rock(87, 88, 7, 11, { n: 6, w: 2.5, sh: 2 }) + rock(47, 46, 44, 5, { n: 8, w: 4.5, sh: 5, over: moss, id: 'moss' });
}

function rubble() {
  const R = rng(17);
  let grit = '';
  for (let i = 0; i < 24; i++) grit += circ(8 + R() * 84, 8 + R() * 84, 0.8 + R() * 1.4, fill(R() < 0.5 ? STONE_D : STONE_L));
  // a broken block of dressed stone among the rocks
  const slab = g('transform="rotate(14 64 70)"', shadow(rect(50, 60, 30, 20), 2) + block(50, 60, 30, 20, 4, STONE_L) + rect(50, 60, 30, 20, ink(2.6)) + line('M58 60l3 8-2 6', STONE_D, 1.2));
  return grit + rock(30, 30, 19, 21) + rock(70, 26, 14, 22, { n: 6, tone: STONE_L }) + rock(52, 48, 8, 25, { n: 5, tone: STONE_L, w: 2.5 }) +
    rock(26, 70, 16, 23, { n: 6, tone: STONE_D }) + slab + rock(85, 46, 6, 26, { n: 5, w: 2 }) + rock(12, 90, 5, 27, { n: 5, w: 2 }) + rock(44, 89, 6, 28, { n: 5, w: 2 });
}

function pillar() {
  const cx = 47, cy = 46, R = 30;
  // faint grooves of the fluting round the shaft's edge
  let flutes = '';
  for (let a = 9; a < 360; a += 18) flutes += `M${P(polar(cx, cy, R - 5, a))}L${P(polar(cx, cy, R - 0.5, a))}`;
  return defs(radial('col', [[0, STONE_LL], [0.5, STONE_L], [0.85, STONE], [1, STONE_D]], 0.38, 0.34, 0.75)) +
    shadow(rect(5, 4, 84, 84), 3) + block(5, 4, 84, 84, 9, STONE) + rect(14, 13, 66, 66, ink(1.2, mix(INK, STONE, 0.4))) + rect(5, 4, 84, 84, ink(4)) + // the plinth
    shadow(circ(cx, cy, R + 6), 2) + circ(cx, cy, R + 6, 'fill="url(#col)"') + circ(cx, cy, R + 6, ink(2.2)) + // the base moulding
    shadow(circ(cx, cy, R), 3.5) + circ(cx, cy, R, 'fill="url(#col)"') + line(flutes, STONE_D, 1.4, 0.35) +
    line(arc(cx, cy, R - 4, 165, 285), STONE_LL, 2.5, 0.6) + circ(cx, cy, R, ink(3.2));
}

function wall() {
  // three courses of bevelled stones, joints staggered. Tiles in any direction: no outline (the mortar at the edges is
  // as wide as the joints inside) and one stone per course runs over the cell's side, drawn again on the far side, so a
  // run of walls never shows a straight joint at each cell edge
  const R = rng(31), courses = [[0, 33, [14, 52, 86]], [33, 34, [6, 32, 72]], [67, 33, [22, 60, 94]]];
  let stones = '';
  for (const [y, h, xs] of courses) for (let i = 0; i < xs.length; i++) {
    const x0 = xs[i], x1 = i < xs.length - 1 ? xs[i + 1] : xs[0] + 100;
    const tone = mix(STONE, R() < 0.5 ? STONE_L : STONE_D, R() * 0.55);
    for (const dx of x1 > 100 ? [0, -100] : [0]) stones += block(x0 + dx + 1.4, y + 1.4, x1 - x0 - 2.8, h - 2.8, 4.5, tone);
  }
  return rect(0, 0, 100, 100, fill(STONE_DD)) + stones + line('M40 9l3 7-2 6M15 45l6 3M70 79l5-4 4 6M89 40l-4 8', mix(INK, STONE, 0.35), 1.2, 0.8);
}

function statue() {
  // a robed figure standing on a stepped plinth, both hands on a sword planted point-down before it (drawn upright:
  // a figure seen straight from above does not read at table sizes)
  const robe = 'M37 40C40 37 43 36 47 36C51 36 54 37 57 40C60 46 61 52 61 58L66 79C59 83 35 83 28 79L33 58C33 52 34 46 37 40z';
  const arms = 'M37 41C33 45 32 51 34 56L44 57V53L39 51C38 47 38 44 39 41zM57 41C61 45 62 51 60 56L50 57V53L55 51C56 47 56 44 55 41z';
  const blade = 'M45 60h4v18l-2 4-2-4z', stone = `fill="url(#fig)" stroke="${INK}" stroke-width="2"`;
  return defs(radial('fig', [[0, '#e2ddd2'], [0.5, STONE_LL], [1, STONE_L]], 0.35, 0.3, 0.8)) +
    shadow(rect(5, 4, 84, 84), 3) + block(5, 4, 84, 84, 8, STONE_D, STONE_L, STONE_DD) + rect(5, 4, 84, 84, ink(4)) + // the plinth
    block(19, 70, 56, 13, 3, STONE, STONE_LL, STONE_DD) + rect(19, 70, 56, 13, ink(2)) + // the step it stands on
    shadow(circ(47, 27, 8.5) + path(robe) + path(arms), 4.5) +
    path(robe, stone) + line('M39 60Q38 70 35 79M55 60Q56 70 59 79M42 62Q42 72 41 80M52 62Q52 72 53 80', STONE_D, 1.2, 0.8) + // the robe and its folds
    path(blade, `fill="${STONE_LL}" stroke="${INK}" stroke-width="1.6"`) + path(arms, stone) +
    rect(38, 56.5, 18, 3.4, `rx="1.5" ${stone}`) + ell(47, 54.5, 4.6, 3.2, stone) + circ(47, 50, 2.3, stone) + // crossguard, hands, pommel
    circ(47, 27, 8.5, stone) + line('M39.5 25q7.5-7 15 0', STONE_D, 1.2) + line('M42 38q5 3 10 0', STONE_D, 1.1, 0.8); // head, hair, collar
}

function altar() {
  const x = 8, y = 14, w = 178, h = 68, slab = rect(x, y, w, h);
  let fringe = '';
  for (let fx = 79; fx <= 116; fx += 3.2) fringe += `M${r1(fx)} 11V7M${r1(fx)} 85V89`;
  // a cross pattée stitched in gold on the runner
  const cross = poly([[-3, -3], [-6, -15], [6, -15], [3, -3], [15, -6], [15, 6], [3, 3], [6, 15], [-6, 15], [-3, 3], [-15, 6], [-15, -6]].map(([px, py]) => [97 + px, 48 + py]));
  return defs(lin('cl', [[0, CLOTH_L], [0.5, CLOTH], [1, CLOTH_D]], [0, 0, 1, 0]), BRASS) +
    shadow(slab, 4) + block(x, y, w, h, 7, STONE_L) + rect(x + 7, y + 7, w - 14, h - 14, ink(1.2, mix(INK, STONE_L, 0.4))) + rect(x, y, w, h, ink(4.5)) +
    // the runner hangs over the back and front edges, fringed at both ends
    line(fringe, GOLD, 1.4) + shadow(rect(77, 11, 40, 74), 1.5) + rect(77, 11, 40, 74, 'fill="url(#cl)"') + line('M81 11V85M113 11V85', GOLD, 1.5) +
    line('M77 14.5H117M77 81.5H117', CLOTH_D, 1.4, 0.8) + rect(77, 11, 40, 74, ink(2)) +
    path(cross, `fill="url(#brass)" stroke="${GOLD_D}" stroke-width="1"`) + candle(36, 48) + candle(158, 48);
}

function coffin() {
  const outer = poly([[31, 6], [65, 6], [84, 48], [76, 190], [20, 190], [12, 48]]);
  const lid = poly([[34.5, 12.5], [61.5, 12.5], [77.5, 49.5], [70.5, 183.5], [25.5, 183.5], [18.5, 49.5]]);
  const cross = 'M44 40h8v18h14v8H52v40h-8V66H30v-8h14z';
  // iron loop handles on the sides (sweep 0 bulges left, 1 right)
  const handle = (x, y, s) => { const d = `M${x} ${y - 6}A6 6 0 0 ${s} ${x} ${y + 6}`; return path(d, ink(4.6)) + path(d, ink(2.4, IRON)); };
  let nails = '';
  for (const [x, y] of [[33, 9.5], [48, 9.5], [63, 9.5], [16, 49], [80, 49], [21.5, 120], [74.5, 120], [23, 186.5], [48, 186.5], [73, 186.5]]) nails += rivet(x, y, 1.3);
  return shadow(path(outer), 4.5) + handle(14.5, 92, 0) + handle(17.5, 146, 0) + handle(81.5, 92, 1) + handle(78.5, 146, 1) +
    path(outer, fill(WOOD_D)) + lit(path(outer)) + defs(`<clipPath id="lid">${path(lid)}</clipPath>`) +
    g('clip-path="url(#lid)"', boards(18, 12, 60, 172, 3, 50, 'v', [WOOD_D, mix(WOOD_D, WOOD, 0.35), mix(WOOD_D, WOOD_DD, 0.3)]) + lit(path(lid))) +
    path(lid, ink(1.6)) + nails + shadow(path(cross), 1.5) + path(cross, fill(WOOD_L)) + lit(path(cross)) + path(cross, ink(1.5)) + path(outer, ink(4.5));
}

function bucket(cx, cy) {
  return shadow(circ(cx, cy, 8), 2) + circ(cx, cy, 8, `fill="${WOOD}" stroke="${INK}" stroke-width="2"`) + circ(cx, cy, 6.6, ink(1.4, IRON)) +
    circ(cx, cy, 5.4, fill(WATER)) + circ(cx - 1.5, cy - 1.5, 1.6, `fill="${WATER_L}" opacity=".7"`) + line(`M${cx - 8} ${cy - 2.5}L${cx + 8} ${cy + 2.5}`, IRON_D, 1.6);
}

function well() {
  const cx = 46, cy = 47, R = 41, r = 25, T = rng(8);
  let stones = '';
  for (let i = 0; i < 12; i++) {
    const a0 = i * 30 + 1.6, a1 = (i + 1) * 30 - 1.6, faces = Math.cos(rad((a0 + a1) / 2 - 233)); // +1 when the stone's outer face looks to the light
    stones += path(ringSeg(cx, cy, r + 1.5, R - 1.5, a0, a1), fill(mix(STONE, T() < 0.5 ? STONE_L : STONE_D, T() * 0.5))) +
      line(arc(cx, cy, R - 3, a0 + 1, a1 - 1), faces > 0 ? STONE_LL : STONE_DD, 2, r1(Math.abs(faces) * 0.8)) +
      line(arc(cx, cy, r + 3, a0 + 1, a1 - 1), faces > 0 ? STONE_DD : STONE_LL, 1.6, r1(Math.abs(faces) * 0.6));
  }
  const by = cy - 4.5, beam = rect(3, by, 86, 9), posts = rect(1, cy - 7, 12, 14) + rect(79, cy - 7, 12, 14);
  let rope = '';
  for (let x = 38; x < 58; x += 3) rope += `M${x} ${cy - 7}l-2 14`;
  return defs(radial('wat', [[0, WATER_L], [0.45, WATER], [1, WATER_D]], 0.55, 0.6, 0.6), `<clipPath id="shaft">${circ(cx, cy, r)}</clipPath>`) +
    shadow(circ(cx, cy, R), 3) + circ(cx, cy, R, fill(STONE_DD)) + stones + litRound(circ(cx, cy, R)) + circ(cx, cy, R, ink(4.5)) +
    // the water far down the shaft, the rim's shadow across its upper left
    circ(cx, cy, r, fill(WATER_D)) + g('clip-path="url(#shaft)"', circ(cx + 4, cy + 5, r, 'fill="url(#wat)"') + ell(cx + 5, cy + 9, 8, 4, ink(1, WATER_L)) + ell(cx + 5, cy + 9, 13, 7, `${ink(0.8, WATER_L)} opacity=".5"`)) +
    circ(cx, cy, r, ink(2.5)) +
    // two posts and a beam across, with the rope wound on a drum and a crank at the end
    shadow(beam + posts, 3) + block(1, cy - 7, 12, 14, 2.5, WOOD, WOOD_LL, WOOD_DD) + block(79, cy - 7, 12, 14, 2.5, WOOD, WOOD_LL, WOOD_DD) + rect(1, cy - 7, 12, 14, ink(2)) + rect(79, cy - 7, 12, 14, ink(2)) +
    board(3, by, 86, 9, WOOD_L, 91) + rect(3, by, 86, 9, ink(2.4)) +
    rect(36, cy - 7, 22, 14, `rx="3" fill="${ROPE}"`) + line(rope, mix(ROPE, WOOD_D, 0.5), 1.1) + rect(36, cy - 7, 22, 14, `rx="3" ${ink(1.8)}`) +
    path(`M89 ${cy}H96V${cy + 10}`, ink(4.4)) + path(`M89 ${cy}H96V${cy + 10}`, ink(2.4, IRON)) + bucket(68, 74);
}

/* ---------- fire and light ---------- */

// flames seen from above: tongues curling round a hot heart (deep red, orange, pale gold, then white heat)
function flames(cx, cy, r, seed, n = 7) {
  const R = rng(seed), step = 360 / n, tips = Array.from({ length: n }, (_, i) => [i * step + R() * 22, 0.6 + R() * 0.4]);
  // each tongue swells on its leading side and curls round to its tip
  const layer = (s, c, twist) => {
    let d = '';
    tips.forEach(([a, k], i) => {
      const rr = r * s * k, at = (f, da) => P(polar(cx, cy, rr * f, a + step * da));
      d += `${i ? 'L' : 'M'}${P(polar(cx, cy, r * s * 0.4, a - step / 2))}C${at(0.62, -0.62)} ${at(0.92, -0.2)} ${P(polar(cx, cy, rr, a + twist))}` +
        `C${at(0.78, 0.28)} ${at(0.5, 0.55)} ${P(polar(cx, cy, r * s * 0.4, a + step / 2))}`;
    });
    return path(`${d}z`, fill(c));
  };
  return layer(1, FIRE_D, 8) + layer(0.78, FIRE, 6) + layer(0.54, FIRE_L, 4) + circ(cx, cy, r * 0.26, fill(HOT));
}

// a flame seen from the side, its foot at x, y: the same layers, rising h units
const TONGUE = 'M0 0C-.34 0-.42-.32-.28-.55C-.24-.42-.14-.4-.12-.47C-.16-.68-.02-.85.08-1C.06-.82.3-.72.32-.45C.42-.3.36 0 0 0z';
const flame = (x, y, h) => [[1, FIRE_D], [0.74, FIRE], [0.5, FIRE_L], [0.27, HOT]]
  .map(([k, c]) => path(TONGUE, `fill="${c}" transform="translate(${x} ${r1(y - (1 - k) * h * 0.1)}) scale(${r1(h * k)})"`)).join('');

// glowing sparks thrown up round a fire
function sparks(cx, cy, r0, r2, n, seed) {
  const R = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) { const [x, y] = polar(cx, cy, r0 + R() * (r2 - r0), R() * 360); out += circ(x, y, 0.8 + R() * 0.9, `fill="${R() < 0.5 ? FIRE_L : HOT}"`); }
  return out;
}

function campfire() {
  const cx = 50, cy = 50, T = rng(13);
  let ring = '', logs = '', embers = '';
  for (let i = 0; i < 11; i++) { const [x, y] = polar(cx, cy, 37, i * 32.7 + 12); ring += rock(x, y, 8 + (i % 3) * 1.1, 40 + i, { n: 6, w: 2.4, sh: 1.2 }); }
  for (let i = 0; i < 12; i++) { const [x, y] = polar(cx, cy, 8 + T() * 16, T() * 360); embers += circ(x, y, 1 + T() * 1.4, fill(T() < 0.5 ? FIRE_D : FIRE)); }
  // four logs laid like spokes: bark, a sawn end outwards, charred and glowing where they meet
  for (const a of [20, 110, 200, 290]) logs += g(`transform="translate(${cx} ${cy}) rotate(${a})"`,
    shadow(rect(3, -4.5, 21, 9, 'rx="4.5"'), 1.2) + rect(3, -4.5, 21, 9, `rx="4.5" fill="${WOOD_DD}"`) + line('M9 -2.3H20M11 1H19M8 3H15', WOOD_D, 1.1) +
    rect(3, -4.5, 9, 9, `rx="4.5" fill="${SOOT}"`) + line('M5 -1.5l3 1-2 2M8 1.5l2 1', FIRE, 1.1) +
    rect(3, -4.5, 21, 9, `rx="4.5" ${ink(1.8)}`) + ell(23.5, 0, 2.4, 4.3, `fill="${WOOD_L}" stroke="${INK}" stroke-width="1.2"`) + ell(23.5, 0, 1.1, 2.1, ink(0.7, WOOD_D)));
  return defs(GLOW, radial('ash', [[0, SOOT, 0.9], [0.7, SOOT, 0.55], [1, SOOT, 0]], 0.5, 0.5, 0.5)) +
    circ(cx, cy, 49, 'fill="url(#gl)"') + circ(cx, cy, 30, 'fill="url(#ash)"') + ring + embers + logs + flames(cx, cy, 26, 3, 8) + sparks(cx, cy, 20, 31, 7, 2);
}

function brazier() {
  const cx = 48, cy = 48, T = rng(9);
  let legs = '', rivets = '', coals = '';
  // three legs splay out under the bowl, each ending in a round foot
  for (const a of [90, 210, 330]) {
    const leg = `M${P(polar(cx, cy, 30, a))}L${P(polar(cx, cy, 43, a))}`, [fx, fy] = polar(cx, cy, 43, a);
    legs += line(leg, INK, 8) + line(leg, IRON, 5) + circ(fx, fy, 4.2, `fill="${IRON}" stroke="${INK}" stroke-width="1.8"`) + circ(fx - 1.2, fy - 1.2, 1.4, fill(IRON_L));
  }
  for (let a = 18; a < 360; a += 36) rivets += rivet(...polar(cx, cy, 33, a), 1.4);
  // coals heaped in the bowl: dark lumps, the glow showing between them, brightest in the middle
  for (let i = 0; i < 16; i++) {
    const d = 5 + T() * 20, [x, y] = polar(cx, cy, d, T() * 360), s = 3 + T() * 3;
    coals += path(poly(Array.from({ length: 5 }, (_, k) => polar(x, y, s * (0.7 + T() * 0.3), k * 72 + T() * 30))), `fill="${mix(SOOT, '#3e332b', T())}" stroke="${FIRE_D}" stroke-width=".8" opacity="${r1(0.45 + d / 50)}"`);
  }
  return defs(GLOW, radial('bowl', [[0, IRON_L], [0.45, IRON], [1, IRON_D]], 0.35, 0.3, 0.8), radial('coal', [[0, HOT], [0.3, FIRE_L], [0.65, FIRE], [1, FIRE_D]], 0.5, 0.5, 0.5)) +
    circ(cx, cy, 48, 'fill="url(#gl)"') + shadow(circ(cx, cy, 37), 3) + legs +
    circ(cx, cy, 37, 'fill="url(#bowl)"') + circ(cx, cy, 37, ink(4)) + line(arc(cx, cy, 35, 160, 290), IRON_L, 1.5, 0.8) + rivets +
    circ(cx, cy, 29, fill(IRON_D)) + circ(cx + 1, cy + 1.3, 27, 'fill="url(#coal)"') + coals + flames(cx, cy, 14, 5, 6) + circ(cx, cy, 29, ink(2)) + sparks(cx, cy, 10, 26, 5, 4);
}

function torch() {
  // the torch leans out of a wall ring; its flame rises straight up
  const at = 'transform="rotate(-25 50 62)"';
  return defs(GLOW, lin('hdl', [[0, WOOD_LL], [0.45, WOOD], [1, WOOD_DD]], [0, 0, 1, 0])) + circ(40, 30, 34, 'fill="url(#gl)"') +
    shadow(g(at, rect(46, 50, 8, 42, 'rx="3"') + rect(44, 36, 12, 16, 'rx="3"')), 3) +
    g(at, rect(46, 50, 8, 42, `rx="3" fill="url(#hdl)"`) + grain(47.5, 52, 5, 38, 7, WOOD_DD, 0.35) + rect(46, 50, 8, 42, `rx="3" ${ink(2.2)}`) +
      rect(43.5, 72, 13, 5, `rx="2" fill="${IRON}" stroke="${INK}" stroke-width="1.5"`) + // the wall ring
      rect(44, 36, 12, 16, `rx="3" fill="${SOOT}" stroke="${INK}" stroke-width="2"`) + line('M44 41l12-2M44 46l12-2M44 50l12-2', WOOD_D, 1.3) + // the pitch-soaked wrapping
      rect(45, 49, 10, 4, `rx="1" fill="${IRON}" stroke="${INK}" stroke-width="1.2"`)) +
    flame(40, 42, 34) + sparks(40, 22, 14, 24, 5, 6);
}

/* ---------- nature ---------- */

// a leafy crown seen from above: an inked, lobed silhouette, then clumps of leaves, each lit on its upper left
// with a darker crescent under it, the highest clump last
function crown(cx, cy, r, seed, ring, inner) {
  const R = rng(seed), clumps = [];
  for (let i = 0; i < ring; i++) clumps.push([...polar(cx, cy, r * 0.6, (i / ring) * 360 + R() * 20), r * (0.36 + R() * 0.06)]);
  for (let i = 0; i < inner; i++) clumps.push([...polar(cx - r * 0.06, cy - r * 0.08, r * 0.28, (i / inner) * 360 + 30 + R() * 30), r * (0.3 + R() * 0.05)]);
  clumps.push([cx - r * 0.1, cy - r * 0.12, r * 0.28]);
  const shapes = clumps.map(([x, y, q]) => scallop(x, y, q, 7, R));
  const blob = shapes.slice(0, ring).map((d) => path(d)).join('') + circ(cx, cy, r * 0.62);
  let leaves = '';
  shapes.forEach((d, i) => {
    const [x, y, q] = clumps[i];
    leaves += path(d, `fill="${LEAF_DD}" opacity=".7" transform="translate(${r1(q * 0.12)} ${r1(q * 0.16)})"`) + path(d, `fill="url(#${i < ring ? 'lo' : 'lf'})"`); // the outer ring sits lower, in more shade
    for (let j = 0; j < 4; j++) {
      const [lx, ly] = polar(x, y, q * (0.3 + R() * 0.4), 190 + R() * 80);
      leaves += ell(lx, ly, q * 0.13, q * 0.07, `fill="${LEAF_LL}" opacity=".75" transform="rotate(${r1(R() * 180)} ${r1(lx)} ${r1(ly)})"`);
    }
  });
  return defs(radial('lf', [[0, LEAF_LL], [0.3, LEAF_L], [0.65, LEAF], [1, LEAF_D]], 0.33, 0.28, 0.72),
    radial('lo', [[0, LEAF_L], [0.35, LEAF], [0.75, LEAF_D], [1, mix(LEAF_D, LEAF_DD, 0.5)]], 0.33, 0.28, 0.72), `<clipPath id="crown">${blob}</clipPath>`) +
    shadow(blob, r * 0.09) + g(`fill="${INK}" stroke="${INK}" stroke-width="${r1(r * 0.11)}"`, blob) + g(fill(LEAF_D), blob) + g('clip-path="url(#crown)"', leaves);
}

const tree = () => crown(95, 95, 76, 3, 10, 5);
const bush = () => crown(47, 47, 36, 9, 7, 3);

/* ---------- travel ---------- */

// a round pole from one point to another: ink, wood, a lit streak on the side facing the light, shade on the other
function pole(x1, y1, x2, y2, w, tone = WOOD) {
  const len = Math.hypot(x2 - x1, y2 - y1), nx = (y2 - y1) / len, ny = -(x2 - x1) / len, s = nx * -0.6 + ny * -0.8 > 0 ? 1 : -1;
  const ox = nx * s * w * 0.22, oy = ny * s * w * 0.22, seg = (dx, dy) => `M${P([x1 + dx, y1 + dy])}L${P([x2 + dx, y2 + dy])}`;
  return line(seg(0, 0), INK, w + 3) + line(seg(0, 0), tone, w) + line(seg(ox, oy), WOOD_LL, r1(w * 0.28), 0.8) + line(seg(-ox, -oy), WOOD_DD, r1(w * 0.25), 0.5);
}

// a wooden wheel seen from above: the felloe with its iron tyre along the middle, and the hub sticking out on the
// outer side (out: -1 up, 1 down)
function wheel(x, y, w, h, out) {
  return shadow(rect(x, y, w, h, 'rx="4"'), 2.5) + rect(x + w / 2 - 4, out < 0 ? y - 3 : y + h - 1, 8, 4, `rx="1.5" fill="${WOOD_D}" stroke="${INK}" stroke-width="1.2"`) +
    rect(x, y, w, h, `rx="${r1(h * 0.4)}" fill="${WOOD_D}"`) + rect(x + 1.5, y + h * 0.28, w - 3, h * 0.44, `rx="${r1(h * 0.2)}" fill="${IRON}"`) +
    line(`M${x + 3} ${r1(y + h * 0.36)}H${x + w - 3}`, IRON_L, 1.2, 0.8) + line(`M${x + 3} ${r1(y + 1.4)}H${x + w - 3}`, WOOD_L, 1, 0.6) +
    rect(x, y, w, h, `rx="${r1(h * 0.4)}" ${ink(2)}`);
}

function cart() {
  const x = 20, y = 14, w = 148, h = 72, X = x + w, Y = y + h, f = 8, bed = rect(x, y, w, h, 'rx="3"'), R = rng(5);
  let straw = '', stakes = '';
  for (let i = 0; i < 16; i++) straw += `M${P([x + 14 + R() * (w - 28), y + 14 + R() * (h - 28)])}l${P(polar(0, 0, 5 + R() * 5, R() * 180))}`;
  for (const sx of [50, 94, 138]) for (const sy of [y + 1, Y - 7]) stakes += rect(sx - 3, sy, 6, 6, `fill="${WOOD_L}" stroke="${INK}" stroke-width="1"`); // the side stakes' end grain
  return wheel(56, 3, 28, 10, -1) + wheel(118, 3, 28, 10, -1) + wheel(56, 87, 28, 10, 1) + wheel(118, 87, 28, 10, 1) +
    shadow(bed + rect(X, 25, 28, 6) + rect(X, 69, 28, 6), 4) +
    pole(X - 4, 28, 194, 28, 5.5) + pole(X - 4, 72, 194, 72, 5.5) + pole(192, 28, 192, 72, 4.5) + // the shafts and their handle bar
    defs(`<clipPath id="bed">${bed}</clipPath>`) +
    g('clip-path="url(#bed)"', boards(x + f, y + f, w - 2 * f, h - 2 * f, 4, 41) + line(straw, GOLD_L, 1.2, 0.7) + line(`M${x + f} ${Y - f}V${y + f}H${X - f}`, SHADOW, 5, 0.35)) +
    frame(x, y, w, h, f, 42) + stakes + lit(bed) + rect(x, y, w, h, `rx="3" ${ink(4.5)}`);
}

function wagon() {
  // the canvas is drawn tight over six hoops and sags between them along both sides
  const hoops = [34, 74, 114, 154, 194, 232];
  let top = `M${hoops[0]} 18`, bot = '', ribs = '', gathers = '';
  for (let i = 1; i < hoops.length; i++) top += `Q${(hoops[i - 1] + hoops[i]) / 2} 23 ${hoops[i]} 18`;
  for (let i = hoops.length - 1; i > 0; i--) bot += `Q${(hoops[i - 1] + hoops[i]) / 2} 177 ${hoops[i - 1]} 182`;
  const cover = `${top}C239 40 239 160 232 182${bot}C27 160 27 40 34 18z`;
  for (const hx of hoops.slice(1, -1)) ribs += rect(hx, 14, 12, 172, 'fill="url(#sag)"') + line(`M${hx} 14V186`, CANVAS_L, 3, 0.9) + line(`M${hx + 2} 14V186`, CANVAS_D, 1.4, 0.8);
  for (let k = -3; k <= 3; k++) gathers += `M30 ${100 + k * 19}L38 ${100 + k * 13}M236 ${100 + k * 19}L228 ${100 + k * 13}`; // drawn in at both ends
  const wheels = [44, 186].map((wx) => wheel(wx, 4, 44, 12, -1) + wheel(wx, 184, 44, 12, 1)).join('');
  return defs(lin('cov', [[0, CANVAS_L], [0.35, CANVAS], [0.75, CANVAS_D], [1, mix(CANVAS_D, WOOD_D, 0.35)]], [0, 0, 0, 1]),
    lin('sag', [[0, SHADOW, 0.2], [1, SHADOW, 0]], [0, 0, 1, 0]), `<clipPath id="cov">${path(cover)}</clipPath>`) +
    wheels + shadow(rect(16, 24, 240, 152, 'rx="6"') + path(cover), 6) + pole(254, 84, 296, 84, 6) + pole(254, 116, 296, 116, 6) + // the shafts
    boards(16, 24, 240, 152, 6, 53) + rect(16, 24, 240, 152, `rx="6" ${ink(4)}`) + // the bed shows at the tail and in front
    board(240, 32, 12, 136, WOOD_L, 51) + rect(240, 32, 12, 136, ink(2)) + // the driver's bench
    path(cover, 'fill="url(#cov)"') + g('clip-path="url(#cov)"', ribs) + line(gathers, CANVAS_D, 1.6) + path(cover, ink(4.5));
}

function tent() {
  // a ridge tent: the left slope faces the light, the right one is in shade; guy ropes run out to pegs
  const left = 'M98 14Q62 22 26 22Q31 100 26 178Q62 178 98 186z', right = 'M98 14Q134 22 170 22Q165 100 170 178Q134 178 98 186z';
  const ties = [[26, 22, 10, 8], [170, 22, 186, 8], [26, 178, 10, 192], [170, 178, 186, 192], [29, 100, 8, 100], [167, 100, 188, 100]];
  const ropes = ties.map(([a, b, c, d]) => `M${a} ${b}L${c} ${d}`).join(''), pegs = ties.map(([, , c, d]) => rect(c - 2.5, d - 2.5, 5, 5, `fill="${WOOD_DD}" stroke="${INK}" stroke-width="1"`)).join('');
  const stitch = `fill="none" stroke="${CANVAS_D}" stroke-width="1.2" stroke-dasharray="3 3"`;
  const roll = 'M78 179Q87 169 95 157'; // the door flap, rolled back and tied
  return defs(lin('tl', [[0, CANVAS_L], [1, CANVAS]]), lin('tr', [[0, CANVAS_D], [1, mix(CANVAS_D, WOOD_D, 0.3)]])) +
    line(ropes, INK, 2.6) + line(ropes, ROPE, 1.4) + pegs + shadow(path(left) + path(right), 7) +
    path(left, 'fill="url(#tl)"') + path(right, 'fill="url(#tr)"') +
    path('M50 21Q54 100 50 181M74 18Q77 100 74 184', stitch) + path('M146 21Q142 100 146 181M122 18Q119 100 122 184', stitch) + // seams
    line('M26 22l14 12M170 22l-14 12M26 178l14-12M170 178l-14-12M29 100h14M167 100h-14', CANVAS_D, 1.2, 0.8) + // creases where the ropes pull
    path('M98 186V158Q91 170 80 181Q90 183 98 186z', fill(SOOT)) + path(left, ink(4)) + path(right, ink(4)) + // the open door
    line(roll, INK, 7) + line(roll, CANVAS, 4.4) + line(roll, CANVAS_L, 1.4, 0.8) + line('M83 170l5 4', ROPE, 1.8) + line('M97 15V185', CANVAS_L, 1.4, 0.8) + line('M99 15V185', INK, 1.6) + // the ridge
    circ(98, 11, 3.6, `fill="${WOOD}" stroke="${INK}" stroke-width="1.6"`) + circ(98, 189, 3.6, `fill="${WOOD}" stroke="${INK}" stroke-width="1.6"`);
}

// the rowboat's outline (k narrows it, i insets its ends): a pointed bow at the top, a flat stern at the bottom
function hull(k, i = 0) {
  const c = 48, w = 38 * k, ws = 22 * k;
  return `M${c} ${6 + i}C${r1(c + w * 0.58)} ${30 + i} ${r1(c + w)} 80 ${r1(c + w)} 150C${r1(c + w)} 220 ${r1(c + w * 0.8)} 268 ${r1(c + ws)} ${290 - i}` +
    `H${r1(c - ws)}C${r1(c - w * 0.8)} 268 ${r1(c - w)} 220 ${r1(c - w)} 150C${r1(c - w)} 80 ${r1(c - w * 0.58)} ${30 + i} ${c} ${6 + i}z`;
}

// an oar from its handle to the tip of its blade
function oar(x1, y1, x2, y2) {
  const a = Math.atan2(y2 - y1, x2 - x1), bx = x2 - Math.cos(a) * 22, by = y2 - Math.sin(a) * 22, at = `transform="translate(${r1(bx)} ${r1(by)}) rotate(${r1((a * 180) / Math.PI - 90)})"`;
  return g('transform="translate(2 2.5)" opacity=".25"', line(`M${x1} ${y1}L${r1(bx)} ${r1(by)}`, SHADOW, 6) + ell(0, 0, 6, 23, `${at} fill="${SHADOW}"`)) +
    pole(x1, y1, bx, by, 4, WOOD_L) + g(at, ell(0, 0, 6, 23, `fill="${WOOD_L}" stroke="${INK}" stroke-width="1.8"`) + line('M0 -20V20', WOOD_D, 1.2) + line('M-2.5 -16V16', WOOD_LL, 1, 0.6));
}

function rowboat() {
  const outer = hull(1), inner = hull(0.84, 9);
  let ribs = '';
  for (let y = 40; y < 280; y += 18) ribs += `M0 ${y}H100`;
  const seat = (y, h) => board(0, y, 100, h, WOOD_L, y) + line(`M0 ${y}H100M0 ${y + h}H100`, INK, 1.5);
  return defs(lin('hin', [[0, SHADOW, 0.4], [0.35, SHADOW, 0], [0.8, HOT, 0], [1, HOT, 0.18]], [0, 0, 1, 0]), `<clipPath id="in">${path(inner)}</clipPath>`) +
    shadow(path(outer), 4) + path(outer, fill(WOOD_L)) + lit(path(outer)) + path(inner, fill(WOOD)) + // the gunwale, then the hull's inside
    g('clip-path="url(#in)"', line(hull(0.62, 20) + hull(0.38, 32), WOOD_D, 1.4, 0.7) + line(ribs, WOOD_D, 3, 0.8) + boards(40, 30, 16, 250, 2, 61, 'v') +
      rect(0, 0, 100, 300, 'fill="url(#hin)"') + // the inside wall nearest the light is in shade
      shadow(rect(0, 106, 100, 13) + rect(0, 190, 100, 13) + rect(0, 258, 100, 16), 2.5) + seat(106, 13) + seat(190, 13) + seat(258, 16)) +
    path(inner, ink(2)) + rect(8, 134, 5, 9, `rx="1.5" fill="${IRON}" stroke="${INK}" stroke-width="1.2"`) + rect(83, 134, 5, 9, `rx="1.5" fill="${IRON}" stroke="${INK}" stroke-width="1.2"`) + // oarlocks
    oar(41, 72, 34, 250) + oar(56, 72, 63, 250) +
    line('M48 36V15', INK, 3.6) + line('M48 36V15', ROPE, 2) + circ(48, 44, 8, `fill="${ROPE}" stroke="${INK}" stroke-width="1.4"`) + circ(48, 44, 5.2, ink(1, mix(ROPE, WOOD_D, 0.5))) + circ(48, 44, 2.4, ink(1, mix(ROPE, WOOD_D, 0.5))) + // a coil of rope in the bow
    path(outer, ink(4.5));
}

/* ---------- the smithy ---------- */

function anvil() {
  // drawn side-on, like the statue: from straight above an anvil is a grey wedge that reads as nothing much
  const body = 'M10 28H64C76 28 86 32 93 39C85 43 75 45 64 46H61C59 49 58 52 58 55L64 60V64H36V60L42 55C42 52 41 49 39 46H22C16 44 12 38 10 28z';
  const block = rect(30, 62, 40, 30, 'rx="2"'), head = 'transform="translate(84 62) rotate(-18)"';
  return defs(lin('iron', [[0, IRON_L], [0.3, IRON], [1, IRON_D]], [0, 0, 0, 1]), lin('blk', [[0, WOOD_L], [0.5, WOOD], [1, WOOD_DD]], [0, 0, 1, 0])) +
    ell(52, 92, 36, 4, `fill="${SHADOW}" opacity=".25"`) + // its shadow on the floor
    // the wooden block it stands on, bound with iron
    rect(30, 62, 40, 30, 'rx="2" fill="url(#blk)"') + grain(32, 64, 36, 26, 4, WOOD_DD, 0.45) + rect(30, 68, 40, 4, fill(IRON)) + rect(30, 83, 40, 4, fill(IRON)) +
    line('M30 68.8H70M30 83.8H70', IRON_L, 0.9, 0.7) + rect(30, 62, 40, 30, `rx="2" ${ink(3)}`) +
    // a hammer leaning on the block
    pole(78, 91, 86, 64, 3.5, WOOD_L) + g(head, rect(-8, -4, 16, 8, `rx="1.5" fill="url(#iron)" stroke="${INK}" stroke-width="1.6"`)) +
    // the anvil: lit face, the horn and heel, a shadowed waist and feet
    shadow(path(body), 2.5) + path(body, 'fill="url(#iron)"') + rect(11, 28.5, 53, 4.5, fill(IRON_L)) + line('M14 29.6H60', HOT, 1.2, 0.55) +
    path('M61 46C59 49 58 52 58 55L64 60H36L42 55C42 52 41 49 39 46z', `fill="${IRON_D}" opacity=".5"`) + // the waist, in its own shade
    rect(17, 29, 4, 2.5, fill(INK)) + rect(25, 29.2, 2.5, 2.2, fill(INK)) + path(body, ink(3.2)); // hardy and pritchel holes
}

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w * 100} ${h * 100}" stroke-linejoin="round" stroke-linecap="round"><defs>${LIGHT}</defs>${body}</svg>`;

const ART = {
  crate: [1, 1, 'Crate', crate()],
  barrel: [1, 1, 'Barrel', barrel()],
  sacks: [1, 1, 'Sacks', sacks()],
  chest: [1, 1, 'Chest', chest()],
  cart: [2, 1, 'Cart', cart()],
  wagon: [3, 2, 'Covered wagon', wagon()],
  table: [2, 1, 'Table', table()],
  roundtable: [2, 2, 'Round table', roundtable()],
  chair: [1, 1, 'Chair', chair()],
  bed: [1, 2, 'Bed', bed()],
  bookshelf: [2, 1, 'Bookshelf', bookshelf()],
  door: [1, 1, 'Door', door()],
  trapdoor: [1, 1, 'Trapdoor', trapdoor()],
  ladder: [1, 1, 'Ladder', ladder()],
  boulder: [1, 1, 'Boulder', boulder()],
  rubble: [1, 1, 'Rubble', rubble()],
  pillar: [1, 1, 'Pillar', pillar()],
  wall: [1, 1, 'Stone wall', wall()],
  statue: [1, 1, 'Statue', statue()],
  altar: [2, 1, 'Altar', altar()],
  coffin: [1, 2, 'Coffin', coffin()],
  well: [1, 1, 'Well', well()],
  campfire: [1, 1, 'Campfire', campfire(), { bright: 20, dim: 20 }],
  brazier: [1, 1, 'Brazier', brazier(), { bright: 10, dim: 10 }],
  torch: [1, 1, 'Torch', torch(), { bright: 20, dim: 20 }],
  tree: [2, 2, 'Tree', tree()],
  bush: [1, 1, 'Bush', bush()],
  tent: [2, 2, 'Tent', tent()],
  rug: [2, 3, 'Rug', rug()],
  rowboat: [1, 3, 'Rowboat', rowboat()],
  anvil: [1, 1, 'Anvil', anvil()],
};

export const PROPS = Object.entries(ART).map(([id, [w, h, name, body, light]]) => ({
  id, name, w, h, light: light || null,
  url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg(w, h, body))}`,
}));

export const propById = (id) => PROPS.find((p) => p.id === id) || null;
