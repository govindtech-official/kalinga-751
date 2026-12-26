// The air above Bhubaneswar: Rayleigh, haze and ozone (Bruneton 2008, Hillaire 2020). Kilometres. Sunlight, shade colour, haze and reflections all come from here.
const AIR = { Rg: 6360, Rt: 6460, H: Math.sqrt(6460 ** 2 - 6360 ** 2), ray: [5.802e-3, 13.558e-3, 33.1e-3], mie: 3.996e-3 * 7, mia: .444e-3 * 7, oz: [.65e-3, 1.881e-3, .085e-3], g: .8, r0: 6360.25, TW: 128, TH: 32, MW: 32, MH: 16, sun: 6 };
function airTables() {
  const A = AIR, { TW, TH, MW, MH } = A, T = A.T = new Float32Array(TW * TH * 4), Q = A.Q = new Float32Array(MW * MH * 4);
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {      // light left after the way out of the air
    const rho = A.H * j / (TH - 1), r = Math.sqrt(rho * rho + A.Rg ** 2), a = A.Rt - r, b = rho + A.H, d = a + (b - a) * i / (TW - 1), mu = d < 1e-6 ? 1 : clamp((A.H * A.H - rho * rho - d * d) / (2 * r * d), -1, 1), N = 40, o = [0, 0, 0]; for (let k = 0; k < N; k++) { const t = (k + .5) / N * d, h = Math.sqrt(r * r + t * t + 2 * r * mu * t) - A.Rg, m = airAt(h); for (let c = 0; c < 3; c++) o[c] += m.e[c] * d / N; } for (let c = 0; c < 3; c++) T[(j * TW + i) * 4 + c] = Math.exp(-o[c]); T[(j * TW + i) * 4 + 3] = 1;
  }
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {      // light that has bounced in the air more than once
    const mu = i / (MW - 1) * 2 - 1, r = A.Rg + .05 + 99 * (j / (MH - 1)) ** 2, L = [0, 0, 0], F = [0, 0, 0], n = 64; for (let k = 0; k < n; k++) { const z = 1 - (k + .5) / n * 2, a = k * 2.39996, s = Math.sqrt(1 - z * z), cs = s * Math.cos(a) * Math.sqrt(1 - mu * mu) + z * mu, q = march(r, z, [[mu, cs, [1, 1, 1]]], 20, true); for (let c = 0; c < 3; c++) { L[c] += q.L[c] / n; F[c] += q.F[c] / n; } } for (let c = 0; c < 3; c++) Q[(j * MW + i) * 4 + c] = L[c] / (1 - F[c]); Q[(j * MW + i) * 4 + 3] = 1;
  }
}
const airAt = h => { const A = AIR, r = Math.exp(-h / 8), m = Math.exp(-h / 1.2), o = Math.max(0, 1 - Math.abs(h - 25) / 15); return { r, m, e: [0, 1, 2].map(c => A.ray[c] * r + (A.mie + A.mia) * m + A.oz[c] * o) }; };
const bil = (t, w, h, x, y, c) => { x = clamp(x, 0, 1) * (w - 1); y = clamp(y, 0, 1) * (h - 1); const i = Math.min(x | 0, w - 2), j = Math.min(y | 0, h - 2), f = x - i, g = y - j, o = (j * w + i) * 4 + c; return mix(mix(t[o], t[o + 4], f), mix(t[o + w * 4], t[o + w * 4 + 4], f), g); };
function through(r, mu) { const A = AIR, rho = Math.sqrt(Math.max(r * r - A.Rg ** 2, 0)), dis = r * r * (mu * mu - 1) + A.Rt ** 2, d = Math.max(0, -r * mu + Math.sqrt(Math.max(dis, 0))), a = A.Rt - r, b = rho + A.H, x = (d - a) / (b - a), y = rho / A.H; return [0, 1, 2].map(c => bil(A.T, A.TW, A.TH, x, y, c)); }
const lowSun = (r, mu) => { const s = -Math.sqrt(Math.max(1 - (AIR.Rg / r) ** 2, 0)); return smooth(s - .006, s + .006, mu); };
function march(r, mz, lights, N, first) {      // light gathered along one line of sight; lights: [height cosine, cosine to the view, colour]
  const A = AIR, dg = r * r * (mz * mz - 1) + A.Rg ** 2, hit = mz < 0 && dg > 0, tm = hit ? -r * mz - Math.sqrt(dg) : -r * mz + Math.sqrt(Math.max(r * r * (mz * mz - 1) + A.Rt ** 2, 0)), L = [0, 0, 0], F = [0, 0, 0], T = [1, 1, 1]; let t0 = 0;
  for (let k = 0; k < N; k++) {
    const t1 = tm * ((k + 1) / N) ** 2, dt = t1 - t0, t = t0 + dt * .4, rr = Math.sqrt(r * r + t * t + 2 * r * mz * t), m = airAt(rr - A.Rg); t0 = t1; const S = [0, 0, 0];
    for (const [ms, cs, col] of lights) { const mu = clamp((r * ms + t * cs) / rr, -1, 1), tr = through(rr, mu), v = lowSun(rr, mu), pr = first ? .0795775 : .0596831 * (1 + cs * cs), g = A.g, pm = first ? .0795775 : .119366 * (1 - g * g) * (1 + cs * cs) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * cs, 1.5)); for (let c = 0; c < 3; c++) S[c] += col[c] * ((A.ray[c] * m.r * pr + A.mie * m.m * pm) * tr[c] * v + (first ? 0 : (A.ray[c] * m.r + A.mie * m.m) * bil(A.Q, A.MW, A.MH, mu * .5 + .5, Math.sqrt(Math.max(rr - A.Rg - .05, 0) / 99), c))); }
    for (let c = 0; c < 3; c++) { const e = m.e[c], a = Math.exp(-e * dt), s = A.ray[c] * m.r + A.mie * m.m; L[c] += T[c] * S[c] * (1 - a) / e; F[c] += T[c] * s * (1 - a) / e; T[c] *= a; }
  }
  if (hit && first) { const rr = A.Rg, mu = lights[0][0], tr = through(rr, Math.max(mu, 0)); for (let c = 0; c < 3; c++) L[c] += T[c] * tr[c] * Math.max(mu, 0) * .3 / Math.PI; }
  return { L, F };
}
// the same in GLSL for the sky picture
const AIRG = () => `
const float Rg = 6360., Rt = 6460., HH = ${AIR.H.toFixed(4)}; const vec3 bR = vec3(${AIR.ray}), bO = vec3(${AIR.oz}); const float bM = ${AIR.mie.toFixed(6)}, bA = ${AIR.mia.toFixed(6)}, g = ${AIR.g};
uniform sampler2D uTr; uniform sampler2D uMs; uniform vec4 uL1; uniform vec3 uK1; uniform vec4 uL2; uniform vec3 uK2;
vec3 thr(float r, float mu) { float rho = sqrt(max(r * r - Rg * Rg, 0.)), d = max(0., -r * mu + sqrt(max(r * r * (mu * mu - 1.) + Rt * Rt, 0.))), a = Rt - r, b = rho + HH; vec2 s = vec2(${AIR.TW}., ${AIR.TH}.), u = vec2((d - a) / (b - a), rho / HH); return textureLod(uTr, (clamp(u, 0., 1.) * (s - 1.) + .5) / s, 0.).rgb; }
vec3 one(float r, float t, float rr, vec3 d, vec3 l, vec3 k, float mr, float mm) { float cs = dot(d, l), mu = clamp((r * l.z + t * cs) / rr, -1., 1.), lo = -sqrt(max(1. - Rg * Rg / (rr * rr), 0.)); vec2 s = vec2(${AIR.MW}., ${AIR.MH}.), u = vec2(mu * .5 + .5, sqrt(max(rr - Rg - .05, 0.) / 99.)); float pr = .0596831 * (1. + cs * cs), pm = .119366 * (1. - g * g) * (1. + cs * cs) / ((2. + g * g) * pow(1. + g * g - 2. * g * cs, 1.5)); return k * ((bR * mr * pr + bM * mm * pm) * thr(rr, mu) * smoothstep(lo - .006, lo + .006, mu) + (bR * mr + bM * mm) * textureLod(uMs, (clamp(u, 0., 1.) * (s - 1.) + .5) / s, 0.).rgb); }
vec3 air(vec3 d) { float r = ${AIR.r0}, mz = max(d.z, .0005), tm = -r * mz + sqrt(r * r * (mz * mz - 1.) + Rt * Rt), t0 = 0.; vec3 L = vec3(0.), T = vec3(1.); for (int i = 0; i < 30; i++) { float q = float(i + 1) / 30., t1 = tm * q * q, dt = t1 - t0, t = t0 + dt * .4, rr = sqrt(r * r + t * t + 2. * r * mz * t), h = rr - Rg, mr = exp(-h / 8.), mm = exp(-h / 1.2); t0 = t1; vec3 e = bR * mr + (bM + bA) * mm + bO * max(0., 1. - abs(h - 25.) / 15.), S = one(r, t, rr, d, uL1.xyz, uK1, mr, mm); if (uL2.w > 0.) S += one(r, t, rr, d, uL2.xyz, uK2, mr, mm); vec3 a = exp(-e * dt); L += T * S * (1. - a) / e; T *= a; } return L; }
`;
