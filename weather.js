// The weather. One real year over Bhubaneswar, 26 December 2025 to 25 December 2026, half hour by half hour (weather.py): the airport's own reports say when it rained, thundered or was foggy.
// From the hour and the date come rain, fog, clouds, wind, wet roads and puddles, and also the height of the sun and the phase of the moon.
const WX = { film: 0, pud: 0, rain: 0, flash: 0, D: 0, z0: 25, k: 1 / 120, sun: 1, R: 0, ov: 0, T: 25, rh: 60, ws: 2, wd: 300, cc: .2, vis: 6000, rate: 0, fl: 0, d: null, mode: 'real', hit: 0, next: 0, dec: -.4084, eq: 0, moon: Math.PI + .24, mdec: .4712 };
const WX0 = Date.UTC(2025, 11, 26), DAY_ = 864e5, dayOf = d => ((Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - WX0) / DAY_)) % 365 + 365) % 365, dateOf = i => new Date(WX0 + i * DAY_), MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], dayName = (i, short) => { const d = dateOf(i), m = MON[d.getUTCMonth()]; return d.getUTCDate() + ' ' + (short ? m.slice(0, 3) : m); };
S.day = dayOf(new Date());
async function weatherLoad() { try { const r = await thrice(() => fetch('weather.bin')); if (r.ok) WX.d = new Uint8Array(await r.arrayBuffer()); } catch (e) { } if (!WX.d || WX.d.length !== 175200) WX.d = null; }
function weatherAt(day, h) {      // one moment of the record, between two reports
  const N = 17520, t = day * 48 + h * 2, i = Math.floor(t) % N, j = (i + 1) % N, f = t - Math.floor(t), a = i * 10, b = j * 10, D_ = WX.d, m = k => mix(D_[a + k], D_[b + k], f), r = k => (D_[k + 6] / 255) ** 2 * 70; let q = (D_[b + 3] - D_[a + 3]) / 255; q -= Math.round(q); const e = smooth(.0, .22, f), fl = D_[a + 7];
  return { T: m(0) / 6 + 5, rh: m(1) / 2.5, ws: m(2) / 10, wd: ((D_[a + 3] / 255 + q * f) * 360 + 360) % 360, cc: m(4) / 255, vis: 50 * Math.exp(m(5) / 255 * Math.log(200)), rate: r(a) > 0 ? mix(mix(r((i + N - 1) % N * 10), r(a), .5), r(a), e) : r((i + N - 1) % N * 10) * (1 - smooth(0, .12, f)), fl, film: m(8) / 255, pud: m(9) / 255 };
}
const SKIES = {      // the same sky by hand, for looking at one kind of weather at any hour
  clear: { T: 26, rh: 50, ws: 2.4, wd: 300, cc: .12, vis: 9000, rate: 0, fl: 0, film: 0, pud: 0 }, cloudy: { T: 27, rh: 72, ws: 4, wd: 200, cc: .92, vis: 6000, rate: 0, fl: 0, film: 0, pud: 0 }, fog: { T: 16, rh: 99, ws: .8, wd: 20, cc: .25, vis: 260, rate: 0, fl: 2, film: .12, pud: 0 },
  drizzle: { T: 26, rh: 92, ws: 3, wd: 210, cc: .95, vis: 4200, rate: 1, fl: 0, film: .8, pud: .22 }, rain: { T: 26, rh: 96, ws: 5, wd: 210, cc: 1, vis: 2600, rate: 9, fl: 0, film: 1, pud: .62 }, storm: { T: 25, rh: 98, ws: 11, wd: 190, cc: 1, vis: 1300, rate: 42, fl: 1, film: 1, pud: .95 } };
function weatherSet(h) {      // from the record to what the picture needs
  const w = WX.mode === 'real' && WX.d ? weatherAt(S.day, h) : { ...(SKIES[WX.mode] || SKIES.clear) }; Object.assign(WX, w); if (S.sure) Object.assign(WX, { rate: 0, film: 0, pud: 0 });
  WX.rain = WX.rate > .02 ? clamp(Math.pow(WX.rate / 45, .45), .08, 1) : 0; WX.ov = Math.max(smooth(.60, .98, WX.cc), Math.min(WX.rate / 1.2, 1)); const f = smooth(2600, 900, WX.vis), r = Math.min(WX.rate / 3, 1), H = mix(mix(150, 42, f), 420, r); WX.D = 3.9 / WX.vis * mix(mix(.30, 1, f), .62, r); WX.k = 1 / H; WX.sun = mix(.9, .42, f) * (1 - .9 * WX.ov);
  S.cover = mix(.80, .10, Math.pow(WX.cc, .85)); const a = (WX.wd + 180) * Math.PI / 180; WIND.to = [Math.sin(a), Math.cos(a)]; WIND.v = clamp(WX.ws, .5, 16); WIND.on = CALM ? 0 : clamp(.35 + WX.ws * .19, .4, 2.3);
  // the sky of that day: how high the sun stands, how fast the clock runs ahead of it, and the moon
  const n = (WX0 + S.day * DAY_ - Date.UTC(2000, 0, 1, 12)) / DAY_ + (h - 5.5) / 24, ls = (280.46 + .9856474 * n) * Math.PI / 180, g = (357.528 + .9856003 * n) * Math.PI / 180, lon = ls + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * Math.PI / 180, ob = .40909, ra = Math.atan2(Math.cos(ob) * Math.sin(lon), Math.cos(lon)); let eq = (ls - ra) % (2 * Math.PI); if (eq > Math.PI) eq -= 2 * Math.PI; if (eq < -Math.PI) eq += 2 * Math.PI;
  WX.dec = Math.asin(Math.sin(ob) * Math.sin(lon)); WX.eq = eq * 12 / Math.PI; WX.moon = 2 * Math.PI * (((n - 5.76) / 29.530588 % 1 + 1) % 1); WX.mdec = Math.asin(Math.sin(ob) * Math.sin(lon + WX.moon)); WX.mlit = (1 - Math.cos(WX.moon)) / 2;
}
function weatherLight() {      // a closed cloud cover takes the sun away and spreads what is left evenly
  const o = WX.ov, heavy = smooth(2, 40, WX.rate); if (o <= 0) return; const up = L.dir[2], all = [0, 1, 2].map(c => L.sun[c] * up + L.sky[c]), lum = (all[0] * .3 + all[1] * .6 + all[2] * .1) * mix(mix(.36, .15, heavy), .95, L.night), grey = [.96, 1, 1.06].map(v => v * lum);
  L.sun = V.mul(L.sun, 1 - .985 * o); L.sky = L.sky.map((v, c) => mix(v, grey[c], o)); L.side = L.side.map(s => s.map((v, c) => mix(v, grey[c] * .60, o))); L.gnd = L.gnd.map((v, c) => mix(v, grey[c] * .16, o)); L.haze = L.haze.map((v, c) => mix(v, grey[c] * .86, o)); L.cloud = V.mul(L.cloud, 1 - .93 * o); L.k1 = V.mul(L.k1, 1 - .86 * o); L.k2 = V.mul(L.k2, 1 - .9 * o); L.moon[3] *= 1 - o; L.ex *= mix(1, 1.75, o * (1 - L.night)); L.gold *= 1 - o; if (heavy > .1 && L.alt < 9) L.lit = Math.max(L.lit, .25 * heavy);
}
// ---- lightning: a double flash, then the thunder as late as the distance says
function weatherStep(dt, T) {
  if (!(WX.fl & 1) || S.sure) { if (WX.flash) { WX.flash = 0; return true; } return false; } if (WX.next < T - 60) WX.next = T + 2 + Math.random() * 5;
  if (T > WX.next) { WX.next = T + 5 + Math.random() * 16; WX.hit = T; WX.far = .6 + Math.random() * 5; if (typeof thunder === 'function') thunder(WX.far); } const u = T - WX.hit, k = CALM ? 0 : (Math.exp(-u * 9) + (u > .22 ? .7 * Math.exp(-(u - .22) * 7) : 0)) * (1.5 / (1 + WX.far * .5)), was = WX.flash; WX.flash = k < .01 ? 0 : Math.min(k, 1); return WX.flash > 0 || was > 0;
}
