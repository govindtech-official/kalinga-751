// The start of the game: slow shots of the real map with a menu over them, then the drop from the sky down to you. The same drop takes you from one place to another.
const FRONT = { on: false, i: -1, t: 0, hour: 0, last: 0 }, SAVE_KEY = 'kalinga751';
const SHOTS = [      // hour, name, and the camera at both ends: x, y, distance, heading, tilt; s: seconds
  { h: 6.9, n: 'Campus 6', s: 10, a: [-30, 14, 175, 2.75, .30], b: [-30, 4, 120, 3.25, .20] },
  { h: 17.0, n: 'KIIT Stadium', s: 9, a: [-184, 425, 300, 2.5, .30], b: [-184, 425, 240, 2.95, .22] },
  { h: 18.4, n: 'KIIT Square', s: 9, a: [60, -20, 210, 4.0, .26], b: [30, -30, 170, 4.4, .20] },
  { h: 9.2, n: 'Campus 25', s: 10, a: [-341, 1128, 330, 5.4, .36], b: [-341, 1128, 250, 5.95, .22] },
  { h: 7.4, n: 'Campus 17', s: 9, a: [-30, -470, 260, 1.4, .24], b: [-30, -470, 200, 1.85, .18] },
  { h: 20.5, n: 'Patia', s: 9, a: [500, 330, 420, 3.6, .40], b: [420, 260, 330, 3.95, .28] }];
// ---- a tab that was open before an update still plays the old copy. It looks now and then whether there is a newer one, and offers it
const FRESH = { t: 0, on: false }, freshMine = () => [...document.querySelectorAll('script[src*="?v="], link[href*="?v="]')].map(e => (e.getAttribute('src') || e.getAttribute('href')).split('?v=')[1]).sort().join();      // asked only when all scripts of the page are there
async function freshLook(now_) {
  if (FRESH.on || document.hidden || document.readyState !== 'complete' || !now_ && Date.now() - FRESH.t < 150000) return; const mine_ = freshMine(); if (!mine_) return; FRESH.t = Date.now(); let h; try { const r = await fetch(location.pathname, { cache: 'reload' }); if (!r.ok) return; h = await r.text(); } catch (e) { return; } const new_ = [...h.matchAll(/\?v=(\w+)"/g)].map(m => m[1]).sort().join(); if (!new_ || new_ === mine_ || FRESH.on) return; FRESH.on = true;
  const b = document.createElement('div'); b.id = 'fresh'; b.setAttribute('role', 'status'); b.innerHTML = '<p><b>The game was updated</b><span>This tab still plays the old copy</span></p><button data-f="go">Load the new one</button><button data-f="no">Later</button>'; document.body.append(b); b.onclick = e => { const k = e.target.dataset.f; if (k === 'no') b.remove(); if (k === 'go') { if (GAME.on && ME.on && !ME.P?.sc) gameSave(); location.reload(); } };
}
setInterval(freshLook, 60000); document.addEventListener('visibilitychange', () => freshLook()); addEventListener('focus', () => freshLook());
const savedGame = () => { try { const g = JSON.parse(localStorage.getItem(SAVE_KEY)); return g && Number.isFinite(g.x) && Number.isFinite(g.cash) ? g : null; } catch (e) { return null; } };
const nap = ms => new Promise(r => setTimeout(r, ms));
function frontMake() {
  if ($('#front')) return; const f = document.createElement('section'); f.id = 'front'; f.hidden = true; f.setAttribute('aria-label', 'Start'); f.innerHTML = `<div class="frontshade"></div><div class="frontcut"></div>
  <div class="frontbody"><h1 class="mile" aria-label="Kalinga 751"><span>KALINGA</span><b>751</b></h1>
  <nav aria-label="Game"><button data-go="on" hidden><b>Continue</b><span></span></button><button data-go="free"><b>Free mode</b><span>The whole city is open. Go where you like</span></button><button data-go="net"><b>Play online</b><span>With friends or whoever is there</span></button><button data-go="story" aria-disabled="true"><b>Story mode</b><span>Coming later</span></button><button data-go="map"><b>Look at the map</b><span>KIIT and 10 km around Campus 6</span></button></nav></div>
  <p class="frontplace" aria-hidden="true"><b></b><span></span></p>`; document.body.append(f); const w = document.createElement('div'); w.id = 'drop'; w.hidden = true; w.innerHTML = '<p><b></b><span></span></p><button>Skip</button>'; document.body.append(w); w.lastChild.onclick = () => { DROP.skip = true; };
  f.querySelector('nav').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.go; if (k === 'story') { b.querySelector('span').textContent = 'The story is not written yet'; return; } frontGo(k); };
  f.addEventListener('keydown', e => { const L_ = [...f.querySelectorAll('nav button:not([hidden])')], i = L_.indexOf(document.activeElement); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { L_[(i + (e.key === 'ArrowDown' ? 1 : -1) + L_.length) % L_.length].focus(); e.preventDefault(); } e.stopPropagation(); });
}
function frontShow() {
  if (ONL.st !== 'off') { netDrop(); netFace(); } frontMake(); const g = savedGame(), f = $('#front'), c = f.querySelector('[data-go=on]'); c.hidden = !g; if (g) c.querySelector('span').textContent = `Day ${g.day || 1}, ₹${Math.round(g.cash).toLocaleString('en-IN')}`; f.querySelector('[data-go=free] b').textContent = g ? 'New free mode' : 'Free mode';
  FRONT.on = true; FRONT.hour = S.hour; FRONT.i = -1; FRONT.t = 0; run(false); $('#ui').hidden = true; f.hidden = false; f.classList.remove('gone'); document.body.classList.add('front'); cam.pin = null; frontCut(); FRONT.last = performance.now(); requestAnimationFrame(frontStep); f.querySelector('nav button:not([hidden])').focus({ preventScroll: true });
}
function frontCut() { FRONT.i = (FRONT.i + 1) % SHOTS.length; FRONT.t = 0; const s = SHOTS[FRONT.i]; S.hour = s.h; L.t = -1; const p = $('.frontplace'); p.children[0].textContent = s.n; p.children[1].textContent = 'Bhubaneswar, ' + clock(s.h); p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; }
function frontStep(n) {
  if (!FRONT.on) return; requestAnimationFrame(frontStep); const dt = Math.min((n - FRONT.last) / 1000, .1); FRONT.last = n; if (FRONT.dress) { $('.frontcut').style.opacity = 0; fly = null; stageCam(); return; } const s = SHOTS[FRONT.i], cut = $('.frontcut'); if (!CALM) FRONT.t += dt; const u = FRONT.t / s.s, k = ['x', 'y', 'd', 'yaw', 'pitch']; fly = null; k.forEach((q, i) => cam[q] = go[q] = mix(s.a[i], s.b[i], CALM ? .5 : u)); cut.style.opacity = CALM ? 0 : Math.max(1 - FRONT.t / .7, (FRONT.t - s.s + .5) / .5, 0).toFixed(3); if (u >= 1) frontCut(); wake();
}
function frontHide() { FRONT.on = false; document.body.classList.remove('front'); const f = $('#front'); f.classList.add('gone'); setTimeout(() => f.hidden = true, 420); $('#ui').hidden = false; }
async function frontGo(k) {
  if (!FRONT.on || FRONT.busy) return; if (k === 'net') return lobbyOpen(); if (k === 'map') { frontHide(); S.hour = FRONT.hour; L.t = -1; flyTo({ x: 40, y: 40, d: 520, yaw: .55, pitch: .42 }, 2.4); wake(); return; }
  FRONT.busy = true; try { if (!SND.on) soundOn(true); } catch (e) { } gong(); await dim(true); const g = k === 'on' ? savedGame() : null; gameStart(g); frontHide(); $('#ui').hidden = true; FRONT.busy = false; const at = g ? Object.assign([g.x, g.y], { h: g.h || 0 }) : null; await dropTo(at || [-20, -36], g ? 'Continue' : 'Free mode', true);
}
// ---- the drop: still pictures from high above, each much nearer than the last, then down behind your back
const DROP = { on: false, skip: false };
function gong() { if (!SND.on || !SND.c) return; const c = SND.c, T_ = c.currentTime; for (const [f, v, l] of [[55, .5, 1.6], [82.4, .28, 1.2], [110, .2, .9], [220, .06, .5]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.6, T_); o.frequency.exponentialRampToValueAtTime(f, T_ + .09); g.gain.setValueAtTime(v, T_); g.gain.exponentialRampToValueAtTime(.001, T_ + l); o.connect(g).connect(SND.out); o.start(T_); o.stop(T_ + l); } }
function whoosh(l = .5, v = .5) { if (!SND.on || !SND.c) return; const c = SND.c, T_ = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.noise; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(300, T_); f.frequency.exponentialRampToValueAtTime(2600, T_ + l * .7); g.gain.setValueAtTime(.001, T_); g.gain.linearRampToValueAtTime(v, T_ + l * .5); g.gain.linearRampToValueAtTime(.001, T_ + l); s.connect(f).connect(g).connect(SND.out); s.start(T_, Math.random()); s.stop(T_ + l); }
const camTo = (o, sec) => new Promise(r => { const a = { ...cam }, t0 = performance.now(), f = () => { const u = DROP.skip ? 1 : clamp((performance.now() - t0) / sec / 1000, 0, 1), e = u * u * (3 - 2 * u); fly = null; for (const k in o) cam[k] = go[k] = k === 'd' ? a.d * (o.d / a.d) ** e : mix(a[k], o[k], e); wake(); u < 1 ? requestAnimationFrame(f) : r(); }; f(); });
async function dropTo(at, name = '', first = false) {      // at: [x, y], or with .h exactly there
  if (DROP.on) return; const p = at.h !== undefined ? at : ME.spot(...at) || at; if (at.h === undefined) p.h = at.face ?? 0; DROP.on = true; DROP.skip = false; frontMake(); const w = $('#drop'), h = p.h, from = first ? null : [ME.x, ME.y]; const place = nearestCampus(p[0], p[1]); w.querySelector('b').textContent = first ? place : name || place; w.querySelector('span').textContent = first ? 'Bhubaneswar' : 'Bhubaneswar, ' + clock(S.hour);
  if (CALM) { await ME.enter(p); $('#ui').hidden = false; DROP.on = false; return; } $('#ui').hidden = true; w.hidden = false; const top = (x, y, d) => { fly = null; Object.assign(cam, { x, y, d, yaw: h, pitch: 1.54 }); Object.assign(go, cam); wake(); };
  const hold_ = async (x, y, d, sec) => { top(x, y, d); await camTo({ d: d * .955 }, sec); };
  if (from) { await dim(true); ME.on = false; ME.hide = false; cam.pin = null; document.body.classList.remove('walking', 'driving'); hudWalk.hidden = true; top(...from, 90); await dim(false); gong(); for (const d of [160, 620, 2400]) { if (DROP.skip) break; whoosh(.3, .3); await camTo({ d }, .16); await hold_(from[0], from[1], d, .42); } if (!DROP.skip) await camTo({ x: p[0], y: p[1] }, clamp(Math.hypot(p[0] - from[0], p[1] - from[1]) / 2600, .5, 1.5)); } else { top(p[0], p[1], 9000); await dim(false); }
  for (const [d, s] of from ? [[2400, .3], [620, .55], [170, .6]] : [[9000, 1.5], [2600, 1.0], [700, .95], [190, .85]]) { if (DROP.skip) break; gong(); await hold_(p[0], p[1], d, s); whoosh(.3, .4); }
  if (!DROP.skip) await camTo({ d: 26, pitch: .35 }, .75); w.classList.add('gone'); await ME.enter(p); $('#ui').hidden = false; setTimeout(() => { w.hidden = true; w.classList.remove('gone'); }, 500); DROP.on = false;
}
const nearestCampus = (x, y) => { let b = null, bd = 420; for (const c of D.campuses) { const d = Math.hypot(c[1] - x, c[2] - y); if (d < bd) { bd = d; b = c; } } return b ? 'Campus ' + b[0].split(' ')[0] : byCampus(x, y) < 2500 ? 'Patia' : 'Bhubaneswar'; };
