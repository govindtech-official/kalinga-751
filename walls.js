// Boundary walls and gates of the campuses: every wall is a row of short bays that share their end points, so there is no gap between them.
// A vertex is (part of the length, metres along, metres across, metres up); minus is the street side. All shapes and paintings are made here from numbers.
const BAY = { n: 0, G: [], parts: [] };
function bayMesh(style, lod) {
  const F = [], N = [], K = [], bar = [];      // positions, normals, colour + material; thin things go into "bar" and throw no shadow far away
  let to = F, wing = 0; const tn = () => (to === F ? N : bar.N), tk = () => (to === F ? K : bar.K); bar.N = []; bar.K = [];
  const quad = (a, b, c, d, n, col, m) => { for (const p of [a, b, c, a, c, d]) { to.push(...p); tn().push(...n, wing); tk().push(...col, m); } };
  // box from (f0 + u0) to (f1 + u1) along, v0..v1 across, z0..z1 up; skip: faces that nobody sees
  const box = (f0, u0, f1, u1, v0, v1, z0, z1, col, m, skip = '') => {
    if (!skip.includes('f')) quad([f0, u0, v0, z0], [f1, u1, v0, z0], [f1, u1, v0, z1], [f0, u0, v0, z1], [0, -127, 0], col, m);
    if (!skip.includes('b')) quad([f0, u0, v1, z0], [f1, u1, v1, z0], [f1, u1, v1, z1], [f0, u0, v1, z1], [0, 127, 0], col, m);
    if (!skip.includes('t')) quad([f0, u0, v0, z1], [f1, u1, v0, z1], [f1, u1, v1, z1], [f0, u0, v1, z1], [0, 0, 127], col, m);
    if (!skip.includes('s')) { quad([f0, u0, v0, z0], [f0, u0, v1, z0], [f0, u0, v1, z1], [f0, u0, v0, z1], [-127, 0, 0], col, m); quad([f1, u1, v0, z0], [f1, u1, v1, z0], [f1, u1, v1, z1], [f1, u1, v0, z1], [127, 0, 0], col, m); }
    if (skip.includes('U')) quad([f0, u0, v0, z0], [f1, u1, v0, z0], [f1, u1, v1, z0], [f0, u0, v1, z0], [0, 0, -127], col, m); };
  const pier = (w, d, h, col, m, cap, capCol = col, f = 0, u = 0) => { box(f, u - w / 2, f, u + w / 2, -d / 2, d / 2, -.6, h, col, m); if (cap && lod < 2) box(f, u - w / 2 - .04, f, u + w / 2 + .04, -d / 2 - .04, d / 2 + .04, h, h + cap, capCol, m, 'U'); };
  // upright bars: real ones close by, one see-through sheet further away
  const bars = (f0, u0, f1, u1, n, w, z0, z1, col, tip = 0) => { to = bar; if (lod === 0) for (let i = 0; i < n; i++) { const t = (i + .5) / n, f = f0 + (f1 - f0) * t, u = u0 + (u1 - u0) * t, z = z1 + (tip && i % 2 ? tip : 0); box(f, u - w / 2, f, u + w / 2, -w / 2, w / 2, z0, z, col, 1, tip ? '' : 't'); }
    else quad([f0, u0, 0, z0], [f1, u1, 0, z0], [f1, u1, 0, z1 + tip * .5], [f0, u0, 0, z1 + tip * .5], [0, -127, 0], col, 38); to = F; };
  const rail = (f0, u0, f1, u1, z, h, d, col) => { to = bar; box(f0, u0, f1, u1, -d / 2, d / 2, z, z + h, col, 1, lod ? 's' : ''); to = F; };
  const far = lod === 2, RENDER = 35, STONE = 24, PAINT = 0, CORR = 18;
  if (style === 0) {      // KIIT Road: grey-brown stone base, stone piers, dark green bars
    const s = [92, 84, 76], g = [22, 40, 32]; box(0, 0, 1, 0, -.16, .16, -.6, 1.02, s, STONE, 's'); if (!far) box(0, 0, 1, 0, -.21, .21, 1.02, 1.10, [122, 114, 104], STONE, 'sU'); pier(.46, .46, 1.92, s, STONE, .10, [128, 120, 110]);
    bars(0, .24, 1, -.24, 22, .022, 1.10, 1.78, g, .06); if (!far) { rail(0, .2, 1, -.2, 1.16, .035, .03, g); rail(0, .2, 1, -.2, 1.66, .035, .03, g); }
  } else if (style === 1) {      // maroon piers with a grey-green grille
    const s = [86, 50, 43], g = [84, 92, 84]; box(0, 0, 1, 0, -.12, .12, -.6, .38, [82, 50, 43], RENDER, 's'); pier(.50, .36, 1.52, s, RENDER, .05, [96, 60, 51]);
    bars(0, .26, 1, -.26, 20, .016, .38, 1.38, g, .10); if (!far) { for (const z of [.46, .78, 1.10, 1.32]) rail(0, .24, 1, -.24, z, .026, .024, g); }
  } else if (style === 2) {      // old cement wall
    const s = [134, 126, 112]; box(0, 0, 1, 0, -.10, .10, -.6, 2.05, s, RENDER, 's'); if (!far) { pier(.30, .32, 2.05, [126, 118, 106], RENDER, 0); box(0, 0, 1, 0, -.14, .14, 2.05, 2.12, [112, 106, 96], RENDER, 'sU'); box(0, 0, 1, 0, -.15, .15, -.6, .24, [110, 102, 90], RENDER, 's'); }
  } else if (style === 3) {      // cream wall with sunk panels
    const s = [176, 156, 122], d = [150, 128, 96]; box(0, 0, 1, 0, -.09, .09, -.6, 1.92, s, RENDER, 's'); if (!far) { pier(.36, .34, 2.02, [184, 165, 132], RENDER, .07, [196, 180, 150]); box(0, 0, 1, 0, -.15, .15, 1.92, 2.0, [188, 170, 138], RENDER, 'sU'); box(0, 0, 1, 0, -.14, .14, -.6, .36, d, RENDER, 's');
      for (const v of [-1, 1]) for (const [a, b, c, e] of [[.10, .13, .50, 1.74], [.87, .90, .50, 1.74]]) box(a, 0, b, 0, v < 0 ? -.13 : .09, v < 0 ? -.09 : .13, c, e, d, RENDER, v < 0 ? 'b' : 'f'); for (const z of [.50, 1.70]) box(.10, 0, .90, 0, -.13, -.09, z, z + .05, d, RENDER, 'b'); }
  } else if (style === 4) {      // International School: low wall, green pickets
    const s = [150, 142, 128], g = [30, 76, 46]; box(0, 0, 1, 0, -.12, .12, -.6, .46, s, RENDER, 's'); pier(.12, .12, 1.86, g, 1, 0); bars(0, .08, 1, -.08, 19, .034, .46, 1.70, g, .10); if (!far) { rail(0, .05, 1, -.05, .62, .04, .03, g); rail(0, .05, 1, -.05, 1.50, .04, .03, g); }
  } else if (style === 5) {      // Campus 25: smooth white plaster over a grey foot
    const s = [196, 192, 184], d = [112, 108, 102]; box(0, 0, 1, 0, -.11, .11, -.6, 2.28, s, RENDER, 's'); if (!far) { box(0, 0, 1, 0, -.13, .13, -.6, .62, d, RENDER, 's'); box(0, 0, 1, 0, -.15, .15, 2.28, 2.36, d, RENDER, 'sU'); pier(.24, .27, 2.28, [188, 184, 176], RENDER, 0); }
  } else if (style === 6) {      // black fence between pale piers
    const g = [20, 21, 22]; box(0, 0, 1, 0, -.12, .12, -.6, .34, [150, 144, 132], RENDER, 's'); pier(.34, .34, 1.62, [184, 178, 166], RENDER, .07); bars(0, .18, 1, -.18, 21, .020, .34, 1.50, g, .06); if (!far) { rail(0, .16, 1, -.16, .46, .035, .03, g); rail(0, .16, 1, -.16, 1.36, .035, .03, g); }
  } else if (style === 7) {      // KIMS: dark green sheets between stone piers
    const g = [20, 62, 54]; box(0, 0, 1, 0, -.12, .12, -.6, .22, [96, 88, 80], STONE, 's'); box(0, .2, 1, -.2, -.03, .03, .22, 1.92, g, CORR, 's'); pier(.44, .44, 2.06, [98, 90, 82], STONE, .09, [128, 120, 110]); if (!far) for (const z of [.30, 1.02, 1.84]) rail(0, .2, 1, -.2, z, .05, .10, [16, 48, 42]);
  } else if (style >= 8 && style < 13) mural(style - 8); else if (style === 16) boom(); else gate(style - 13);
  // the painted wall on KIIT Road: temples of Odisha on a blue ground between terracotta half columns (my own drawings)
  function mural(k) {
    const blue = [92, 122, 133], tc = [134, 88, 68], navy = [34, 42, 54]; box(0, 0, 1, 0, -.11, .11, -.6, 2.30, [150, 142, 128], RENDER, 'sf'); quad([0, 0, -.11, .30], [1, 0, -.11, .30], [1, 0, -.11, 2.30], [0, 0, -.11, 2.30], [0, -127, 0], blue, PAINT); box(0, 0, 1, 0, -.13, .13, -.6, .30, navy, PAINT, 's'); box(0, 0, 1, 0, -.15, .15, 2.30, 2.40, tc, RENDER, 'sU'); if (far) return;
    for (const [w, d, a, b] of [[.30, .20, .30, .46], [.20, .17, .46, 2.06], [.32, .21, 2.06, 2.30]]) box(0, -w / 2, 0, w / 2, -d, .11, a, b, a > .4 && b < 2.1 ? [142, 96, 75] : tc, RENDER, 'b');
    let lay = 0; const H = [[128, 92, 66], [100, 70, 50], [158, 126, 92], [66, 46, 36], [178, 154, 118]], poly = (c, ...p) => { lay++; const y = -.112 - lay * .0004; for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0], p[i], p[i + 1]]) { F.push(q[0], 0, y, q[1]); N.push(0, -127, 0, 0); K.push(...H[c], PAINT); } };
    const X = .5, u = v => v / 3, rect = (c, x0, x1, a, b) => poly(c, [X + u(x0), a], [X + u(x1), a], [X + u(x1), b], [X + u(x0), b]);
    const deul = (x, w, a, h) => { rect(1, x - w * .56, x + w * .56, a, a + h * .10); for (let i = 0; i < 7; i++) { const f = t => w * .5 * (1 - .62 * t ** 2.6), t0 = i / 7, t1 = (i + 1) / 7, A = a + h * (.10 + .72 * t0), B = a + h * (.10 + .72 * t1); poly(i % 2 ? 0 : 2, [X + u(x - f(t0)), A], [X + u(x + f(t0)), A], [X + u(x + f(t1)), B], [X + u(x - f(t1)), B]); } rect(3, x - w * .05, x + w * .05, a + h * .12, a + h * .80); rect(1, x - w * .26, x + w * .26, a + h * .82, a + h * .88); rect(4, x - w * .10, x + w * .10, a + h * .88, a + h * .94); rect(3, x - .008, x + .008, a + h * .94, a + h); };
    const pidha = (x, w, a, h) => { rect(0, x - w / 2, x + w / 2, a, a + h * .42); for (let i = 0; i < 5; i++) { const q = w * (1.10 - i * .19) / 2; rect(i % 2 ? 2 : 1, x - q, x + q, a + h * (.42 + i * .095), a + h * (.51 + i * .095)); } rect(4, x - .05, x + .05, a + h * .89, a + h); rect(3, x - w * .12, x + w * .12, a, a + h * .32); };
    const wheel = (x, z, r) => { const ring = (c, a, b, n = 28) => { for (let i = 0; i < n; i++) { const s = i / n * 6.2832, t = (i + 1) / n * 6.2832; poly(c, [X + u(x + Math.cos(s) * a), z + Math.sin(s) * a], [X + u(x + Math.cos(s) * b), z + Math.sin(s) * b], [X + u(x + Math.cos(t) * b), z + Math.sin(t) * b], [X + u(x + Math.cos(t) * a), z + Math.sin(t) * a]); lay--; } lay++; }; ring(1, 0, r); ring(2, r * .82, r * .97); for (let i = 0; i < 16; i++) { const s = i / 16 * 6.2832, w = i % 2 ? .012 : .028, c = Math.cos(s), d = Math.sin(s); poly(i % 2 ? 0 : 2, [X + u(x + c * r * .2 - d * w), z + d * r * .2 + c * w], [X + u(x + c * r * .2 + d * w), z + d * r * .2 - c * w], [X + u(x + c * r * .84 + d * w * .6), z + d * r * .84 - c * w * .6], [X + u(x + c * r * .84 - d * w * .6), z + d * r * .84 + c * w * .6]); } ring(4, 0, r * .22); ring(1, 0, r * .10); };
    rect(1, -1.18, 1.18, .30, .44); if (k === 0) { deul(-.45, .72, .44, 1.72); pidha(.38, .86, .44, 1.02); } else if (k === 1) { rect(0, -1.0, 1.0, .44, .60); wheel(0, 1.30, .78); } else if (k === 2) { deul(.52, .62, .44, 1.50); for (const x of [-.86, -.22]) { rect(2, x - .07, x + .07, .44, 1.34); rect(1, x - .11, x + .11, 1.34, 1.44); } for (let i = 0; i < 12; i++) { const s = i / 12 * Math.PI, t = (i + 1) / 12 * Math.PI, p = (r, q) => [X + u(-.54 + Math.cos(q) * r), 1.44 + Math.sin(q) * r]; poly(i % 2 ? 0 : 2, p(.28, s), p(.44, s), p(.44, t), p(.28, t)); } } else if (k === 3) { pidha(-.55, .74, .44, 1.20); pidha(.55, .74, .44, 1.20); deul(0, .46, .44, 1.66); } else { rect(0, -1.05, 1.05, .44, .62); for (let i = 0; i < 7; i++) { rect(2, -.93 + i * .30, -.85 + i * .30, .62, 1.42); } rect(1, -1.05, 1.05, 1.42, 1.54); for (let i = 0; i < 4; i++) rect(i % 2 ? 2 : 0, -.95 + i * .2, .95 - i * .2, 1.54 + i * .12, 1.66 + i * .12); }
  }
  // a red and white bar from each side: at the three openings whose own leaves always stand open (these bars are a guess, not measured)
  function boom() {
    for (const f of [0, 1]) { const e = f ? -1 : 1, at = u => e * u; to = F; box(f, Math.min(at(.10), at(.34)), f, Math.max(at(.10), at(.34)), -.13, .13, -.4, 1.12, [206, 158, 26], PAINT); if (!far) box(f, Math.min(at(.07), at(.37)), f, Math.max(at(.07), at(.37)), -.16, .16, 1.12, 1.16, [48, 50, 52], 1, 'U'); wing = e * 45; to = bar; const n = far ? 1 : 8, F0 = f, U0 = at(.22), F1 = .5, U1 = at(-.05); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; box(F0 + (F1 - F0) * a, U0 + (U1 - U0) * a, F0 + (F1 - F0) * b, U0 + (U1 - U0) * b, -.035, .035, .95, 1.05, i % 2 ? [226, 222, 212] : [176, 32, 28], PAINT, lod ? '' : 'U'); } to = F; wing = 0; }
  }
  // closed gate leaves between two piers: 0 up to 2.4 m wide, 1 up to 5.5 m, 2 wider
  function gate(k) {
    const g = [22, 27, 26], c = [172, 154, 124], n = [16, 38, 66][k], leaves = k ? [[.0, .32, .5, -.012], [.5, .012, 1, -.32]] : [[0, .22, 1, -.22]], w = k ? .52 : .34, h = k ? 2.55 : 2.2;
    for (const f of [0, 1]) { box(f, f ? -w / 2 : -w / 2, f, w / 2, -w / 2, w / 2, -.6, h, c, RENDER); if (!far) { box(f, -w / 2 - .06, f, w / 2 + .06, -w / 2 - .06, w / 2 + .06, h, h + .10, [190, 174, 146], RENDER, 'U'); box(f, -w / 2 - .02, f, w / 2 + .02, -w / 2 - .02, w / 2 + .02, -.6, .35, [128, 110, 84], RENDER); } }
    for (const [f0, u0, f1, u1] of leaves) { wing = f0 ? -90 : 90; to = bar; box(f0, u0, f1, u1, -.012, .012, .10, .86, [26, 40, 38], CORR, 's'); to = F; bars(f0, u0, f1, u1, Math.round(n / leaves.length), .020, .86, 2.02, g, .07); for (const z of far ? [2.0] : [.08, .84, 1.45, 1.96]) rail(f0, u0, f1, u1, z, .05, .045, g); to = bar; for (const [f, u] of [[f0, u0], [f1, u1]]) box(f, u - .03, f, u + .03, -.03, .03, .08, 2.10, g, 1); to = F; wing = 0; }
  }
  return { solid: [F, N, K], bar: [bar, bar.N, bar.K] };
}
const BAYS = 17;
const BOOMS = [[-34.85, 4.39, -22.75, 3.42, 43.46, 43.16], [-333.9, 1127.7, -335.3, 1133.4, 21.11, 20.96], [-348.6, 1140.7, -343.1, 1141.2, 20.65, 20.68]];      // x, y of both ends, heights of the ground
function bayBuffer() {
  const P = [], N = [], K = []; let n = 0; for (let s = 0; s < BAYS; s++) { BAY.parts[s] = []; for (let l = 0; l < 3; l++) { const m = bayMesh(s, l), a = n, one = m.solid[0].length / 4, two = m.bar[0].length / 4; for (const [p, q, k] of [m.solid, m.bar]) { for (const v of p) P.push(v); for (const v of q) N.push(v); for (const v of k) K.push(v); } n += one + two; BAY.parts[s][l] = [a, one, one + two]; } }
  const b = new ArrayBuffer(n * 24), f = new Float32Array(b), i8 = new Int8Array(b), u8 = new Uint8Array(b); for (let i = 0; i < n; i++) { f.set(P.slice(i * 4, i * 4 + 4), i * 6); i8.set(N.slice(i * 4, i * 4 + 4), i * 24 + 16); u8.set(K.slice(i * 4, i * 4 + 4), i * 24 + 20); } return b;
}
// the list from the map: x, y of both ends and their ground heights in steps of 5 cm, then the style; grouped by style and by squares of 64 m
function bayList(q0) {
  const q = new Int16Array(q0.length + BOOMS.length * 8); q.set(q0); BOOMS.forEach((b, i) => q.set([...b.map(v => Math.round(v * 20)), 16, 0], q0.length + i * 8));
  const n = q.length / 8, id = [...Array(n).keys()], cell = i => Math.floor((q[i * 8] + q[i * 8 + 2]) / 2560) * 1000 + Math.floor((q[i * 8 + 1] + q[i * 8 + 3]) / 2560); id.sort((a, b) => q[a * 8 + 6] - q[b * 8 + 6] || cell(a) - cell(b)); const f = BAY.f = new Float32Array(n * 7); BAY.n = n; BAY.G = []; let g = null;
  id.forEach((i, k) => { const o = i * 8, s = q[o + 6], c = cell(i), x0 = q[o] / 20, y0 = q[o + 1] / 20, x1 = q[o + 2] / 20, y1 = q[o + 3] / 20, z0 = q[o + 4] / 20, z1 = q[o + 5] / 20; f.set([x0, y0, z0, x1, y1, z1, (i * .618034) % 1], k * 7); if (!g || g.s !== s || g.c !== c) BAY.G.push(g = { s, c, a: k, n: 0, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, z0: 1e9, z1: -1e9 }); g.n++; g.x0 = Math.min(g.x0, x0, x1); g.x1 = Math.max(g.x1, x0, x1); g.y0 = Math.min(g.y0, y0, y1); g.y1 = Math.max(g.y1, y0, y1); g.z0 = Math.min(g.z0, z0, z1); g.z1 = Math.max(g.z1, z0, z1); });
  for (const g of BAY.G) { if (g.s === 16) g.z1 += 4; else if (g.s > 12) { g.x0 -= 6; g.x1 += 6; g.y0 -= 6; g.y1 += 6; } g.x = (g.x0 + g.x1) / 2; g.y = (g.y0 + g.y1) / 2; g.r = Math.hypot(g.x1 - g.x0, g.y1 - g.y0) / 2 + 1; } return f;
}
