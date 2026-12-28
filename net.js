// Playing online: the line to the game server. It says where you are and what you do, and hears the same about the others in your server; mates.js draws them, online.js has the menus.
// Everybody in one server has the same clock, date and weather and sees the same players. Passers-by, traffic and police belong to each player alone.
// If the server cannot be reached the game goes on without it. Another server can be named in the address (?server=), but only while the page runs on your own computer.
const SERVER = (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('server')) || 'https://kalinga-751.humdono.workers.dev';
const ONL = { on: false, st: 'off', ws: null, id: 0, code: '', key: '', room: null, host: false, off: 0, car: null, ask: false, sent: 0, tries: 0, t: 0, due: 0, heard: 0 };      // st: off, join, on, lost
const WHY = { 4001: 'This server is full', 4002: 'The game was updated. Load the page again', 4003: 'No server has this code', 4004: 'This server is locked. Ask whoever made it', 4005: 'You were sent out of this server', 4006: 'The connection was too busy', 4007: 'The server did not understand this page' }, NOWAY = 'The server cannot be reached';
// what the others may see you do; the number goes over the line, so new ones are added at the end
const DOES = ['', 'namaste', 'talk', 'call', 'shove', 'phone', 'point', 'wave', 'stop', 'arm', 'hurt', 'up', 'scared', 'cheer', 'fold', 'akimbo', 'drink', 'throw', 'kick', 'bat', 'bowl', 'salute', 'back', 'ready', 'serve', 'umb', 'ear', 'angry'];
const PHRASES = ['Namaste!', 'Idhar aao!', 'Mere peeche aao!', 'Chalo, race lagate hain!', 'Ruko!', 'Haan!', 'Nahi yaar!', 'Shukriya!', 'Sorry yaar!', 'Haha! Mast!', 'Gaadi mein baitho!', 'Police aa rahi hai!', 'Campus 6 chalo!', 'Kuch khaane chalein?', 'Kya baat hai!', 'Phir milte hain!'];
// ---- in and out
const tell_ = m => { if (ONL.ws?.readyState === 1) ONL.ws.send(JSON.stringify(m)); };
const netAsk = async (path, body) => {      // a question before you are in: how many people, make a server, does this code exist
  const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); try { const r = await fetch(SERVER + path, { signal: c.signal, ...(body && { method: 'POST', body: JSON.stringify(body) }) }); return r.headers.get('content-type')?.includes('json') ? await r.json() : { error: NOWAY }; } catch (e) { return { error: NOWAY }; } finally { clearTimeout(t); }
};
function netJoin(code, key = '') {      // code: OPEN for a public server, else the six letters of a private one. Ends with {ok} or {why}
  netDrop(); Object.assign(ONL, { code, key, st: 'join', car: null, sent: 0, asked: 0 }); PACKED.fill(0);
  return new Promise(done => {
    let over = false; const end = r => { if (!over) { over = true; clearTimeout(t); done(r); } }; let ws; try { ws = ONL.ws = new WebSocket(SERVER.replace(/^http/, 'ws') + '/play?c=' + code); } catch (e) { ONL.st = 'off'; return done({ why: NOWAY }); }
    const gone = () => setTimeout(() => ws.onclose?.({ code: 1006 }), 400), t = setTimeout(() => { ws.close(); gone(); }, 9000); ws.onerror = gone;      // where a page may not connect at all, no "close" ever comes
    ws.binaryType = 'arraybuffer'; ws.onopen = () => tell_({ t: 'hi', v: 1, n: YOU.n, l: YOU.l, pid: YOU.pid, tab: YOU.tab, key });
    ws.onmessage = e => { if (ws !== ONL.ws) return; ONL.heard = performance.now(); if (typeof e.data !== 'string') return netStates(new DataView(e.data)); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } netHear(m); if (ONL.st === 'on') end({ ok: true }); };
    ws.onclose = e => { if (ws !== ONL.ws) return; ONL.ws = null; if (over) return netLost(e.code); ONL.st = 'off'; end({ why: WHY[e.code] || NOWAY, code: e.code }); };
  });
}
function netDrop() { const w = ONL.ws; ONL.ws = null; ONL.on = false; ONL.st = 'off'; ONL.tries = 0; matesClear(); if (GAME.on) S.pace = 1 / 120; if (w) { w.onclose = w.onmessage = null; w.close(1000); } }      // you leave
function netLost(code) {      // the line broke: try again for a while, unless the server said why
  if (WHY[code] && code !== 4001) { netDrop(); feed(WHY[code] + '. You play alone now'); netFace(); return; } ONL.st = 'lost'; matesClear(); const k = ++ONL.tries; if (k > 8) { netDrop(); feed('The server is gone. You play alone now'); netFace(); return; } if (k === 1) feed('The line broke. Trying again'); netFace();
  setTimeout(async () => { if (ONL.st !== 'lost') return; const n = ONL.tries, r = await netJoin(code === 4001 && ONL.room?.open ? 'OPEN' : ONL.room?.c || ONL.code, ONL.key); if (r.ok) { ONL.tries = 0; feed('You are back online'); netFace(); } else { ONL.tries = n; ONL.st = 'lost'; netLost(r.code); } }, Math.min(1000 * 1.8 ** (k - 1), 20000) * (.8 + .4 * Math.random()));
}
// ---- what the server says
function netHear(m) {
  if (m.t === 'in') { Object.assign(ONL, { on: true, st: 'on', id: m.id, room: m.room, host: m.host, off: m.now - Date.now(), ask: true, car: null }); YOU.as = m.n; matesClear(); for (const p of m.who) mateNew(p); netFace(); }
  else if (m.t === 'join') { mateNew(m); feed(m.n + ' is here'); netFace(); } else if (m.t === 'left') { const M = MATES.get(m.id); if (M) { feed(M.n + ' has left'); mateGone(M); netFace(); } } else if (m.t === 'ask') ONL.ask = true;
  else if (m.t === 'car') { const M = MATES.get(m.id); if (M && m.car) M.cars.set(m.car.n & 65535, m.car); } else if (m.t === 'look') { const M = MATES.get(m.id); if (M) dress_(M.P, M.l = m.l); } else if (m.t === 'say') { const M = MATES.get(m.id), s = PHRASES[m.i]; if (M && s) mateSays(M, s); }
  else if (m.t === 'room') { const was = ONL.room; ONL.room = m.room; ONL.off = m.now - Date.now(); if (was && was.lock !== m.room.lock) feed(m.room.lock ? 'Nobody else can come in now' : 'The server is open again'); if (was && was.shift !== m.room.shift) { feed('It is ' + clock(netClock().hour) + ' now'); L.t = -1; } netFace(); }
}
function netStates(D_) { if (D_.getUint8(0) !== 2) return; for (let o = 1; o + 25 <= D_.byteLength; o += 25) { const M = MATES.get(D_.getUint8(o)); if (M) mateHeard(M, unpack(D_, o + 1)); } }
// ---- the clock of the server: a day of the game takes 48 minutes, each real day begins with today's date. From 5:30 to 19:30 it runs for 36 of them, the night is over in 12
const sunHour = u => u < .1375 ? u * 40 : u < .8875 ? 5.5 + (u - .1375) * 14 / .75 : 19.5 + (u - .8875) * 40, sunPart = h => h < 5.5 ? h / 40 : h < 19.5 ? .1375 + (h - 5.5) * .75 / 14 : .8875 + (h - 19.5) / 40, netTime = () => (Date.now() + ONL.off) / 1000;
function netClock() { const t = netTime(), m = Math.floor((t + 19800) / 86400) * 86400 - 19800, U_ = s => s / 2880 + (ONL.room?.shift || 0) / 24, u = U_(t) % 1, d = (((m + 19800) * 1000 - WX0) / DAY_ + Math.floor(U_(t)) - Math.floor(U_(m))) % 365; return { hour: sunHour(u), day: (Math.round(d) + 365) % 365, sec: t % 1e5, pace: u < .1375 || u > .8875 ? 1 / 72 : 7 / 1080 }; }
const netShift = h => 24 * ((sunPart(h) - netTime() / 2880) % 1 + 1) % 24;      // what the maker of a server sends to make it this hour
// ---- one state in 24 bytes. On foot: gesture, head, jump, blaster; at the wheel: steering, lean, lights, damage; riding along: with whom
const PACK = new DataView(new ArrayBuffer(24)), PACKED = new Uint8Array(24), PACK8 = new Uint8Array(PACK.buffer), b8 = (v, k) => clamp(Math.round(v * k), -127, 127);
function packMe() {
  const p = PACK, v = ME.drive, R_ = ONL.ride, P = ME.P, s = P.s, m = v ? 1 : R_ ? 2 : 0, own = !v && !P.sc, x = own ? ME.x : v ? v.x : s.x, y = own ? ME.y : v ? v.y : s.y, h = v ? v.h : own ? ME.b : s.h, sp = v ? v.u_ : R_ ? 0 : own ? ME.v : s.v, fire = v ? HANDS.horn : ARM.show && (ARM.fire || ARM.tap); PACK8.fill(0, 4);
  p.setUint8(0, 1); p.setUint8(1, m | (!ME.on || document.hidden || GAME.pause ? 4 : 0) | (COL.ride ? 8 : 0) | (fire ? 16 : 0) | Math.min(FORCE.n || 0, 5) << 5); p.setInt32(4, Math.round(x * 100), true); p.setInt32(8, Math.round(y * 100), true); p.setUint16(12, Math.round((h / 6.283185307 % 1 + 1) % 1 * 65535), true); p.setInt16(14, clamp(Math.round(sp * 100), -32000, 32000), true);
  if (v) { p.setInt8(16, b8(v.st || 0, 140)); p.setInt8(17, b8(v.lean || 0, 140)); p.setUint8(18, v.lt & 255); p.setUint8(19, Math.round(clamp(v.dmg || 0, 0, 1) * 255)); p.setInt16(20, clamp(Math.round((v.r || 0) * 1000), -32000, 32000), true); p.setUint16(22, v.n & 65535, true); }
  else if (R_) { p.setUint8(16, R_.M.id); p.setUint8(17, R_.i); }
  else { const a = ARM.show && ARM.up > .02, L_ = s.limp > .05; p.setUint8(16, Math.max(0, DOES.indexOf(a ? 'arm' : NOW < P.actTill && P.act || '')) | (L_ ? 32 : 0) | (L_ && s.limpS > 0 ? 64 : 0) | (ME.down ? 128 : 0)); p.setInt8(17, b8(s.look[0], 16)); p.setInt8(18, b8(s.look[1], 16)); p.setUint8(19, Math.round(clamp(ME.air || 0, 0, 2.5) * 100)); if (ARM.show) { p.setUint8(20, ARM.i + 1 | (ARM.up > .35 ? 128 : 0)); if (a && s.arm) { p.setInt8(21, b8(s.arm.a, 70)); p.setInt8(22, b8(s.arm.p, 70)); } } p.setUint8(23, ME.rev ? 1 : 0); }
}
function unpack(D_, o) {      // the same back, and nothing in it is taken for granted
  const f = D_.getUint8(o + 1), q = { t: D_.getUint16(o + 2, true), m: f & 3, away: !!(f & 4), hid: !!(f & 8), fire: !!(f & 16), stars: Math.min(f >> 5, 5), x: clamp(D_.getInt32(o + 4, true) / 100, -9990, 9990), y: clamp(D_.getInt32(o + 8, true) / 100, -9990, 9990), h: D_.getUint16(o + 12, true) / 65535 * 6.283185307, v: clamp(D_.getInt16(o + 14, true) / 100, -30, 90) };
  if (q.m === 1) Object.assign(q, { st: D_.getInt8(o + 16) / 140, lean: D_.getInt8(o + 17) / 140, lt: D_.getUint8(o + 18), dmg: D_.getUint8(o + 19) / 255, r: D_.getInt16(o + 20, true) / 1000, tag: D_.getUint16(o + 22, true) }); else if (q.m === 2) Object.assign(q, { with: D_.getUint8(o + 16), seat: D_.getUint8(o + 17) });
  else { const a = D_.getUint8(o + 16), g = D_.getUint8(o + 20); Object.assign(q, { act: DOES[a & 31] || null, limp: !!(a & 32), limpS: a & 64 ? 1 : -1, down: !!(a & 128), ly: D_.getInt8(o + 17) / 16, lp: D_.getInt8(o + 18) / 16, air: D_.getUint8(o + 19) / 100, gun: Math.min(g & 127, GUNS.length), up: !!(g & 128), ga: D_.getInt8(o + 21) / 70, gp: D_.getInt8(o + 22) / 70, rev: !!(D_.getUint8(o + 23) & 1) }); } return q;
}
// ---- sent often while you move, hardly ever while you stand: the server is free, but only up to so many messages a day
function netSend() {
  if (ONL.st !== 'on' || !ME.P || !ME.put) return; const n = performance.now(), v = ME.drive; if (v !== ONL.car) { ONL.car = v; if (v) { v.n ??= 1 + Math.floor(Math.random() * 2147483000); tell_({ t: 'car', car: { n: v.n, k: v.k, c: v.c | 0, c2: v.c2 | 0, u: +(+v.u || 0).toFixed(4), p: v.from ?? -1 } }); } else tell_({ t: 'car', car: null }); }
  if (!MATES.size && !ONL.ask) return;      // nobody is there to see it: the server may sleep, it asks when somebody comes
  packMe(); let d = ONL.ask ? 2 : 0; for (let i = 1; i < 24; i++) if (i !== 2 && i !== 3 && PACK8[i] !== PACKED[i]) d |= i === 1 || !v && (i === 16 || i === 20) ? 2 : 1; if (!d) return; const gap = n - ONL.sent; if (gap < (d & 2 ? 70 : v && v.v > .3 ? 115 : ME.v > .1 || ARM.show && ARM.up > .3 ? 165 : 260)) return;
  PACK.setUint16(2, n & 65535, true); ONL.ws.send(PACK.buffer); PACKED.set(PACK8); ONL.sent = n; ONL.ask = false;
}
function netDead() { const w = ONL.ws; if (!w || ONL.st !== 'on') return; ONL.ws = null; w.onclose = w.onmessage = null; w.close(); netLost(1006); }
setInterval(() => { if (ONL.st !== 'on' || !ONL.ws) return; if (ONL.asked > ONL.heard) return netDead(); ONL.asked = performance.now(); if (ONL.ws.readyState === 1) ONL.ws.send('ping'); }, 12000);      // answered without waking the server; no answer until the next one means the line is dead
addEventListener('offline', netDead);
document.addEventListener('visibilitychange', () => { if (document.hidden) netSend(); else ONL.ask = true; });
