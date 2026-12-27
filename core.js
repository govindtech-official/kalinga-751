// Small helpers, the data file and the matrices. World: metres from Campus 6, x east, y north, z above sea.
const $ = (s, r = document) => r.querySelector(s), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const V = { add: (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s] };
const M = {
  mul(a, b) { const o = new Float64Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  persp(f, asp, n, r) { const t = 1 / Math.tan(f / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]; },
  basis(R, U, B, e) { return [R[0], U[0], B[0], 0, R[1], U[1], B[1], 0, R[2], U[2], B[2], 0, -V.dot(R, e), -V.dot(U, e), -V.dot(B, e), 1]; },
  ortho(w, h, n, f) { return [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]; },
  inv(m) { const a = [...m], o = new Float64Array(16); const [a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, b0, b1, b2, b3, b4, b5] = a, c0 = a0 * a5 - a1 * a4, c1 = a0 * a6 - a2 * a4, c2 = a0 * a7 - a3 * a4, c3 = a1 * a6 - a2 * a5, c4 = a1 * a7 - a3 * a5, c5 = a2 * a7 - a3 * a6, d0 = a8 * b3 - a9 * b2, d1 = a8 * b4 - b0 * b2, d2 = a8 * b5 - b1 * b2, d3 = a9 * b4 - b0 * b3, d4 = a9 * b5 - b1 * b3, d5 = b0 * b5 - b1 * b4; const d = 1 / (c0 * d5 - c1 * d4 + c2 * d3 + c3 * d2 - c4 * d1 + c5 * d0);
    o[0] = (a5 * d5 - a6 * d4 + a7 * d3) * d; o[1] = (a2 * d4 - a1 * d5 - a3 * d3) * d; o[2] = (b3 * c5 - b4 * c4 + b5 * c3) * d; o[3] = (b0 * c4 - a9 * c5 - b1 * c3) * d; o[4] = (a6 * d2 - a4 * d5 - a7 * d1) * d; o[5] = (a0 * d5 - a2 * d2 + a3 * d1) * d; o[6] = (b4 * c2 - b2 * c5 - b5 * c1) * d; o[7] = (a8 * c5 - b0 * c2 + b1 * c1) * d; o[8] = (a4 * d4 - a5 * d2 + a7 * d0) * d; o[9] = (a1 * d2 - a0 * d4 - a3 * d0) * d; o[10] = (b2 * c4 - b3 * c2 + b5 * c0) * d; o[11] = (a9 * c2 - a8 * c4 - b1 * c0) * d; o[12] = (a5 * d1 - a4 * d3 - a6 * d0) * d; o[13] = (a0 * d3 - a1 * d1 + a2 * d0) * d; o[14] = (b3 * c1 - b2 * c3 - b4 * c0) * d; o[15] = (a8 * c3 - a9 * c1 + b0 * c0) * d; return o; },
  at(m, p) { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, (m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]) / w, w]; }
};
// ---- the packed map
const D = {};      // everything read from the file
async function thrice(f) { for (let k = 0; ; k++) try { return await f(); } catch (e) { if (k > 1) throw e; await new Promise(r => setTimeout(r, 900 * (k + 1))); } }      // a weak connection gets two more chances
async function readPack(progress) {
  let bytes; const tag = $('#pack');
  if (tag) { const s = atob(tag.textContent.trim()); bytes = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i); tag.remove(); progress(.6); }
  else {
    await thrice(async () => { const r = await fetch('kiit.bin'); if (!r.ok) throw Error('The map file did not load (' + r.status + ').'); const parts = []; let n = 0; const rd = r.body.getReader(), all = +document.body.dataset.size || 9e6;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; progress(Math.min(.95, n / all) * .7); }
    bytes = new Blob(parts); });
  }
  const buf = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(), dv = new DataView(buf), hl = dv.getUint32(4, true); Object.assign(D, JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)))); const o0 = 8 + hl, T = { u1: Uint8Array, i2: Int16Array, u2: Uint16Array, i4: Int32Array };
  D.get = k => { const [off, ty, n, pl] = D.sec[k], C = T[ty], sz = C.BYTES_PER_ELEMENT; if (!pl) return new C(buf, o0 + off, n); const s = new Uint8Array(buf, o0 + off, n * sz), a = new Uint8Array(n * sz); for (let p = 0; p < sz; p++) for (let i = 0, j = p, e = p * n; i < n; i++, j += sz) a[j] = s[e + i]; return new C(a.buffer); };
  progress(.75);
}
const tick = () => new Promise(r => setTimeout(r, 0));
function groundTable() { const { n } = D.ground, d = D.get('gh'), h = D.gh = new Float32Array(n * n); for (let y = 0, i = 0; y < n; y++) { let v = 0; for (let x = 0; x < n; x++, i++) { v += d[i]; h[i] = v / 20; } } }
function groundAt(x, y) { const n = D.ground.n, a = clamp((x + 10200) / 20, 0, n - 1.001), b = clamp((10200 - y) / 20, 0, n - 1.001), i = a | 0, j = b | 0, f = a - i, g = b - j, h = D.gh, k = j * n + i; return mix(mix(h[k], h[k + 1], f), mix(h[k + n], h[k + n + 1], f), g); }
// ---- solids: wall instances (12 bytes), roof corners (8 bytes), roof triangles
function solids() {
  const nv = D.get('nv'), bx = D.get('bx'), by = D.get('by'), wf = D.get('wf'), tn = D.get('tn'), tri = D.get('tri'), de = D.get('de'), n = nv.length, start = new Uint32Array(n + 1); let tv = 0, nw = 0, ni = 0;
  for (let i = 0; i < n; i++) { start[i] = tv; tv += nv[i]; ni += tn[i] || 6; } start[n] = tv; for (let i = 0; i < wf.length; i++) if (!(wf[i] & 1)) nw++;
  const X = bx, Y = by; for (let i = 0; i < n; i++) for (let k = start[i] + 1; k < start[i + 1]; k++) { X[k] += X[k - 1]; Y[k] += Y[k - 1]; }
  for (const i of GONE_NOW) for (let k = start[i]; k < start[i + 1]; k++) { X[k] = X[start[i]]; Y[k] = Y[start[i]]; }      // not there any more: shrunk to nothing
  const wall = new ArrayBuffer(nw * 12), ws = new Int16Array(wall), wu = new Uint32Array(wall), roof = new ArrayBuffer(tv * 8), rs = new Int16Array(roof), ru = new Uint32Array(roof), idx = new Uint32Array(ni); let w = 0, t = 0, q = 0; D.G = [];
  for (const g of D.groups) {
    const [kx, ky, a, c0, c1, c2] = g, G = { x: kx * 1000 + 500, y: ky * 1000 + 500, z0: g[9], z1: g[10], a, n: c0 + c1 + c2, w: [], i: [], w0: w, i0: t }; let s = a;
    for (const c of [c0, c1, c2]) {
      for (const e = s + c; s < e; s++) {
        const v0 = start[s], m = nv[s], rg = D.multi[s] || [m]; let v = v0;
        for (const len of rg) { for (let k = 0; k < len; k++) { const p = v + k, r = v + (k + 1) % len; rs[p * 4] = X[p]; rs[p * 4 + 1] = Y[p]; ru[p * 2 + 1] = s; if (wf[p] & 1) continue; ws[w * 6] = X[p]; ws[w * 6 + 1] = Y[p]; ws[w * 6 + 2] = X[r]; ws[w * 6 + 3] = Y[r]; wu[w * 3 + 2] = s | (wf[p] >> 1) << 18 | (de[s] === p - v0 ? 1 << 20 : 0); w++; } v += len; }
        if (tn[s]) for (let k = 0; k < tn[s]; k++) idx[t++] = v0 + tri[q++]; else { idx[t++] = v0; idx[t++] = v0 + 1; idx[t++] = v0 + 2; idx[t++] = v0; idx[t++] = v0 + 2; idx[t++] = v0 + 3; }
      }
      G.w.push(w - G.w0); G.i.push(t - G.i0);
    }
    D.G.push(G);
  }
  const z0 = D.get('z0'), h = D.get('h'), fl = D.get('fl'), use = D.get('use'), fg = D.get('fg'), dt = D.get('dt'), fa = D.get('fa'), wc = D.get('wc'), rc = D.get('rc'), pal = D.get('pal'), wcol = new Uint32Array(n), dr = new Uint8Array(n), rows = Math.ceil(n / 1024); for (const i of GONE_NOW) h[i] = 0; const B = new Uint32Array(1024 * rows * 4), rgb = c => pal[c * 3] | pal[c * 3 + 1] << 8 | pal[c * 3 + 2] << 16;
  Object.assign(D, { use, cp: D.get('cp'), wcol, dr, wf, de, dt }); for (let i = 0, k = 0; i < n; i++, k += 4) { B[k] = (z0[i] + 10000) | h[i] << 16; B[k + 1] = fl[i] | use[i] << 8 | dt[i] << 16 | fa[i] << 24; const [own, f] = dress(i, rgb(wc[i]) !== 0); wcol[i] = OWN_NOW[i] ?? (own ? pk(own) : rgb(wc[i])); dr[i] = f; B[k + 2] = wcol[i] | (fg[i] & 71 | f) << 24; B[k + 3] = rgb(rc[i]) | (Math.imul(i + 7, 2654435761) >>> 24) << 24; }
  Object.assign(D, { n, X, Y, start, nv, z0, h, fl, use, fg, wall, roof, idx, B, rows });
}
const ringOf = i => { const g = D.G[groupOf(i)], m = (D.multi[i] || [D.nv[i]])[0], r = []; for (let k = D.start[i]; k < D.start[i] + m; k++) r.push([g.x + D.X[k] / 10, g.y + D.Y[k] / 10]); return r; };
const groupOf = i => { let a = 0, b = D.G.length - 1; while (a < b) { const m = (a + b + 1) >> 1; D.G[m].a <= i ? a = m : b = m - 1; } return a; };
const centreOf = i => { const r = ringOf(i); let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; };
// ---- trees: 8 bytes each, sorted into 125 m cells inside their 1 km group
function trees() {
  const tp = D.get('tp'), th = D.get('th'), tc = D.get('tc'), ts = D.get('ts'), palms = {}; let np = 0; for (const [k, x, y, h, c] of D.things || []) if (k === 6) { const g = Math.floor(x / 1e5) + '_' + Math.floor(y / 1e5); (palms[g] ??= []).push([x / 100, y / 100, h / 100, c]); np++; } D.things = (D.things || []).filter(t => t[0] !== 6);
  const n = th.length + np, buf = new ArrayBuffer(n * 8), u2 = new Uint16Array(buf), u1 = new Uint8Array(buf); let at = 0; D.TG = []; D.kinds_ = {}; const put = (o, X, Y, h, r, kd, src) => { u2[o * 4] = X * 4; u2[o * 4 + 1] = Y * 4; u1[o * 8 + 4] = clamp(Math.round(h * 8), 8, 255); u1[o * 8 + 5] = clamp(Math.round(r * 20), 8, 255); u1[o * 8 + 6] = src | kd << 2; u1[o * 8 + 7] = Math.imul((X * 4 | 0) + (Y * 4 | 0) * 4096 + 11, 2654435761) >>> 24; D.kinds_[kd] = (D.kinds_[kd] || 0) + 1; };
  for (const [kx, ky, a, c] of D.tg) {
    const more = palms[kx + '_' + ky] || [], m = c + more.length, X = new Float32Array(m), Y = new Float32Array(m), cnt = new Uint32Array(65), cell = new Uint8Array(m); let zm = 0; for (let i = 0; i < m; i++) { if (i < c) { const o = (a + i) * 3, p = tp[o] | tp[o + 1] << 8 | tp[o + 2] << 16; X[i] = (p & 4095) / 4; Y[i] = (p >> 12) / 4; } else { X[i] = more[i - c][0] - kx * 1000; Y[i] = more[i - c][1] - ky * 1000; } cell[i] = Math.min(7, X[i] / 125 | 0) + 8 * Math.min(7, Y[i] / 125 | 0); cnt[cell[i] + 1]++; } for (let i = 0; i < 64; i++) cnt[i + 1] += cnt[i]; const f = cnt.slice();
    for (let i = 0; i < m; i++) { const o = at + f[cell[i]]++; if (i < c) { const h = th[a + i] / 8, [kd, r] = kindOf(kx * 1000 + X[i], ky * 1000 + Y[i], h, tc[a + i] / 20, ts[a + i]); put(o, X[i], Y[i], h, r, kd, ts[a + i]); zm = Math.max(zm, h); } else { const t = more[i - c][2], q = t / 5, k = q ** .38 * smooth(-.05, .62, q) * mix(.58, 1, smooth(.5, 1.35, q)), tall = t > 7.5, h = t / (tall ? .885 : .78); put(o, X[i], Y[i], h, 3.05 * k, tall ? FK.palm2 : FK.palm, 2); zm = Math.max(zm, h); } }
    D.TG.push({ x: kx * 1000, y: ky * 1000, a: at, n: m, cells: cnt, h: zm, z: groundAt(kx * 1000 + 500, ky * 1000 + 500) }); at += m;
  }
  for (const g of D.TG) for (let i = g.a; i < g.a + g.n; i++) if (cleared(g.x + u2[i * 4] / 4, g.y + u2[i * 4 + 1] / 4)) u1[i * 8 + 4] = 0;      // height 0: not drawn
  D.tree = { buf, u2, u1 }; D.treeZ = new Float32Array(n).fill(NaN);
  if (D.bg) {      // bushes, already sorted by squares of 125 m; all of them are estimates
    const bp = D.get('bp'), bh = D.get('bh'), bc = D.get('bc'), bk = D.get('bk'), N = bh.length, b2 = new ArrayBuffer(N * 8), w2 = new Uint16Array(b2), w1 = new Uint8Array(b2); D.BG = [];
    for (const [kx, ky, a, c] of D.bg) { const cnt = new Uint32Array(65); let zm = 0; for (let i = a; i < a + c; i++) { const X = bp[i * 2], Y = bp[i * 2 + 1]; w2[i * 4] = X; w2[i * 4 + 1] = Y; w1[i * 8 + 4] = cleared(kx * 1000 + X / 4, ky * 1000 + Y / 4) ? 0 : bh[i]; w1[i * 8 + 5] = bc[i]; w1[i * 8 + 6] = 1 | (FK.shrub + bk[i]) << 2; w1[i * 8 + 7] = Math.imul(X + Y * 4096 + 5, 2654435761) >>> 24; cnt[Math.min(7, X / 500 | 0) + 8 * Math.min(7, Y / 500 | 0) + 1]++; zm = Math.max(zm, bh[i] / 40); } for (let i = 0; i < 64; i++) cnt[i + 1] += cnt[i]; D.BG.push({ x: kx * 1000, y: ky * 1000, a, n: c, cells: cnt, h: zm, z: groundAt(kx * 1000 + 500, ky * 1000 + 500) }); }
    D.bush = { buf: b2, u2: w2, u1: w1 }; D.bushZ = new Float32Array(N).fill(NaN);
  }
}
function lamps() {
  const lp = D.get('lp'), ld = D.get('ld'), n = ld.length, f = new Float32Array(n * 5); D.LG = [];
  for (const [kx, ky, a, c] of D.lg) { for (let i = a; i < a + c; i++) { const p = lp[i * 4] | lp[i * 4 + 1] << 8 | lp[i * 4 + 2] << 16, x = kx * 1000 + (p & 4095) / 4, y = ky * 1000 + (p >> 12) / 4; f.set([x, y, groundAt(x, y), ld[i] / 256 * Math.PI * 2, lp[i * 4 + 3]], i * 5); } D.LG.push({ x: kx * 1000 + 500, y: ky * 1000 + 500, a, n: c }); }
  D.lamp = f;
}
// ---- hand-made places: 16 bytes a corner (place inside its group in 2 mm steps, normal, colour, material)
function places3() {
  const v = D.get('qv'), n = D.get('qn'), i = D.get('qi'), c = i.length, b = new ArrayBuffer(c * 16), s = new Int16Array(b), g = new Int8Array(b), k = new Uint32Array(b); for (let a = 0; a < c; a++) { s[a * 8] = v[a * 3]; s[a * 8 + 1] = v[a * 3 + 1]; s[a * 8 + 2] = v[a * 3 + 2]; g[a * 16 + 8] = n[a * 3] - 128; g[a * 16 + 9] = n[a * 3 + 1] - 128; g[a * 16 + 10] = n[a * 3 + 2] - 128; k[a * 4 + 3] = D.pal3[i[a]]; }
  D.placeBuf = b; D.P3 = D.place3.map(([name, x, y, z, r, z0, z1, far, live, a, n, lights, note]) => ({ name, x, y, z, r, z0, z1, far, live, a, n, note, A: new Float32Array(lights.flatMap(l => l.slice(0, 4))), L: lights }));
}
// ---- roads as segments: a, b, half width, kind, distance along the road, flags
function roads() {
  const rl = D.get('rl'), r0 = D.get('r0'), rx = D.get('rx'), ry = D.get('ry'), rk = D.get('rk'), rw = D.get('rw'), rf = D.get('rf'), rn = D.get('rn'), segs = [], jx = D.get('jx'), jw = D.get('jw'); D.R = [];
  for (let i = 0, p = 0; i < rl.length; i++) {
    let x = r0[i * 2], y = r0[i * 2 + 1], s = 0; const pts = [[x / 10, y / 10]];
    for (let k = 1; k < rl[i]; k++) { const a = x, b = y; x += rx[p + k]; y += ry[p + k]; const l = Math.hypot(x - a, y - b) / 10; segs.push([a / 10, b / 10, x / 10, y / 10, rw[i] / 10, rk[i], s, rf[i]]); s += l; pts.push([x / 10, y / 10]); }
    p += rl[i]; D.R.push({ pts, name: D.rn[rn[i]], kind: rk[i], w: rw[i] / 5, len: s, f: rf[i] });
  }
  const rank = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 12], cell = s => Math.floor((s[0] + s[2]) / 2000) + 100 * Math.floor((s[1] + s[3]) / 2000); segs.sort((a, b) => cell(a) - cell(b) || rank[b[5]] - rank[a[5]]); D.RG = [];
  const f = D.seg = new Float32Array(segs.length * 8); segs.forEach((s, i) => { f.set(s, i * 8); const c = cell(s), g = D.RG.at(-1); if (!g || g.c !== c) D.RG.push({ c, a: i, n: 1, m: 0, x: Math.floor((s[0] + s[2]) / 2000) * 1000 + 500, y: Math.floor((s[1] + s[3]) / 2000) * 1000 + 500 }); else g.n++; if (s[5] > 3) D.RG.at(-1).m++; });
  const jk = D.get('jk'), cx = D.get('cx'), co = D.get('co'), cr = D.get('cr'), ck = D.get('ck'), zx = D.get('zx'), za = D.get('za'), zw = D.get('zw');
  D.junc = new Float32Array(jw.length * 4); for (let i = 0; i < jw.length; i++) D.junc.set([jx[i * 2] / 10, jx[i * 2 + 1] / 10, jw[i] / 10, jk[i]], i * 4);
  D.corner = new Float32Array(cr.length * 6); for (let i = 0; i < cr.length; i++) { const x = cx[i * 2] / 20, y = cx[i * 2 + 1] / 20; D.corner.set([x, y, x + co[i * 2] / 100, y + co[i * 2 + 1] / 100, cr[i] / 20, ck[i]], i * 6); }
  D.zebra = new Float32Array(zw.length * 4); for (let i = 0; i < zw.length; i++) D.zebra.set([zx[i * 2] / 10, zx[i * 2 + 1] / 10, za[i] / 255 * Math.PI, zw[i] / 10], i * 4);
  const dl = D.get('dl'), d0 = D.get('d0'), dx = D.get('dx'), dw = D.get('dw'), md = []; D.mid = []; for (let i = 0, p = 0; i < dl.length; i++) { let x = d0[i * 2], y = d0[i * 2 + 1], s = 0; const q = [x / 10, y / 10]; for (let k = 1; k < dl[i]; k++, p++) { const a = x, b = y; x += dx[p * 2]; y += dx[p * 2 + 1]; md.push(a / 10, b / 10, x / 10, y / 10, dw[i] / 20, 20, s, (k === 1 ? 0 : 1) | (k === dl[i] - 1 ? 0 : 2)); s += Math.hypot(x - a, y - b) / 10; q.push(x / 10, y / 10); } D.mid.push([dw[i] / 10, q]); } D.md = new Float32Array(md);
}
