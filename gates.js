// Gates: you ask the guard, the guard comes and opens, the leaves swing, you walk or drive through, and it closes behind you.
// Whoever is wanted, or was rude to the guard, is not let in. Out you may always go. All of it is rules.
Object.assign(TALK, {
  gateId: ['ID card dikhaiye.', 'Student ho? ID dikhao zara.', 'Kahan jaana hai? ID card?'], gatePass: ['Gaadi ka pass dikhaiye.', 'Gaadi andar le jaani hai? Pass dikhaiye.'], gateLate: ['Itni raat ko? Naam batao, entry likhni padegi.', 'Is time gate band rehta hai. ID dikhao.'],
  gateYes: ['Theek hai, {kholta|kholti} hoon.', 'Haan, ek minute, {kholta|kholti} hoon.', 'Achha, theek hai. Aaiye.'], gateKnown: ['Arre aap! Abhi {kholta|kholti} hoon.', 'Haan haan, aaiye.', 'Aap ko toh {pehchanta|pehchanti} hoon. Aaiye.'], gateOut: ['Theek hai, dhyan se jaiye.', 'Haan, {kholta|kholti} hoon.'],
  gateNo: ['Control se phone aaya hai. Aap andar nahi jaa sakte!', 'Aap ko andar jaane dene ka order nahi hai.'], gateDead: ['Yeh gate band hi rehta hai. Main gate se jaiye.', 'Idhar se raasta nahi hai, doosre gate se jaiye.'], gateGo: ['Aaiye.', 'Chaliye, nikal jaiye.', 'Jaldi nikliye, gate band karna hai.']
});
const GATE = { ask: null, open: new Set(), t: 0, n: 0 };
const gateOut = g => { const o = outward(g); return (ME.x - g.x) * o.nx + (ME.y - g.y) * o.ny; };      // more than 0: you stand outside
const gatePair = g => g.pair ??= HARD.gates.filter(o => o.w > 1.5 && Math.hypot(o.x - g.x, o.y - g.y) < 2.2);      // two gates in one place open together
const gateLeaf = g => KQ.gates.find(q => q.g === g) || gateSwing(g, outward(g));
const gateIsOpen = g => { const q = gateLeaf(g); return !!q && q.o > .6; };
function gateMan(g) { if (g.P) return g.P; let b = null, d = 15; for (const o of HARD.gates) if (o.P) { const l = Math.hypot(o.x - g.x, o.y - g.y); if (l < d) { d = l; b = o.P; } } return b; }
function gateRoom(g) { return g.room ??= (() => { const o = outward(g), ux = (g.x1 - g.x0) / g.w, uy = (g.y1 - g.y0) / g.w; return [1, -1].every(s => { for (let b = 1; b < 2.1; b += .5) if (![0, .6, -.6, 1.2, -1.2].some(a => Math.abs(a) < g.w / 2 && free(g.x + o.nx * b * s + a * ux, g.y + o.ny * b * s + a * uy, .3))) return false; return true; }); })(); }      // is there a way on both sides
// what is solid of an open gate: the posts and the leaves that stand aside
function gateSolid(g, q) {
  const on = q.o > .6; if (g.l.open === on) return; g.l.open = on; const ux = (g.x1 - g.x0) / g.w, uy = (g.y1 - g.y0) / g.w, boom = g.s === 16, h = boom ? .3 : .32, L_ = []; if (on) { for (const [x, y, e] of [[g.x0, g.y0, 1], [g.x1, g.y1, -1]]) { L_.push([x, y, x + ux * h * e, y + uy * h * e]); if (boom || g.s === 13 && e < 0) continue; const r = g.s === 13 ? g.w - .5 : g.w / 2 - .33, c = Math.cos(1.44) * r * e, s = Math.sin(1.44) * r * q.side; L_.push([x + ux * h * e, y + uy * h * e, x + ux * (h * e + c) - uy * s, y + uy * (h * e + c) + ux * s]); } } g.l.aside = L_;
  for (let X = Math.floor((g.x - g.w - 2) / 16); X <= Math.floor((g.x + g.w + 2) / 16); X++) for (let Y = Math.floor((g.y - g.w - 2) / 16); Y <= Math.floor((g.y + g.w + 2) / 16); Y++) { HARD.m.delete(hk(X, Y)); HARD.t.delete(hk(X, Y)); }
}
function gateInWay(g) {      // somebody or something stands where the leaves pass
  const ux = (g.x1 - g.x0) / g.w, uy = (g.y1 - g.y0) / g.w, near = (x, y, r) => { const X = x - g.x, Y = y - g.y; return Math.abs(X * ux + Y * uy) < g.w / 2 + .3 && Math.abs(Y * ux - X * uy) < r; }, r = g.s === 16 ? 1.2 : Math.min(g.w / 2, 3.2); if (!ME.drive && near(ME.x, ME.y, Math.min(r, 1.6))) return true; for (const P of FOLK) if (near(P.s.x, P.s.y, .7)) return true;
  for (const v of CARS_) if (!v.dead && Math.abs(v.x - g.x) < 14 && Math.abs(v.y - g.y) < 14) for (let a = -2; a < 3; a++) if (boxFar(g.x + ux * a * g.w * .22, g.y + uy * a * g.w * .22, v.x, v.y, v.h, v.l / 2, v.w / 2) < (v.mine ? r : .6)) return true; return false;
}
function gateOpen(g) {
  const n = [-(g.y1 - g.y0), g.x1 - g.x0], away = -(Math.sign((ME.x - g.x) * n[0] + (ME.y - g.y) * n[1]) || 1); for (const o of gatePair(g)) { const q = gateLeaf(o); if (!q) continue; if (q.o === 0) q.side = away * (Math.sign(n[0] * -(o.y1 - o.y0) + n[1] * (o.x1 - o.x0)) || 1); o.till = NOW + 16; o.from = Math.sign(gateOut(o)) || 1; o.went = false; GATE.open.add(o); }
}
function gatesStep(dt, T) {
  for (const [g, q] of COL.doors) if (q) gateSolid(g, q); for (const q of KQ.gates) gateSolid(q.g, q);
  const A = GATE.ask; if (A && (T > A.till || !ME.on || Math.hypot(ME.x - A.g.x, ME.y - A.g.y) > 22)) { GATE.ask = null; if (A.P.job?.gate) { A.P.job = null; goHome(A.P); } }
  if (T < GATE.t) return; GATE.t = T + .15; for (const g of GATE.open) { const q = gateLeaf(g), s = gateOut(g), d = Math.hypot(ME.x - g.x, ME.y - g.y), hold = gateInWay(g); if (!g.went && s * g.from < -(ME.drive ? ME.drive.l / 2 + 1 : 1.6)) { g.went = true; g.till = Math.min(g.till, T + 1.4); } if (d > 26) g.till = Math.min(g.till, T + .5); if (hold) g.till = Math.max(g.till, T + 1.2); if (T < g.till) q.want = q.ask = T + .5; else if (q.o === 0) GATE.open.delete(g); }
}
// ---- you ask
function gateAsk(g = ME.gate) {
  if (!g || !ME.on || ME.P?.sc || ME.held > NOW || GATE.ask) return; const V_ = ME.drive; if (V_ && V_.v > 3) return note('Stop at the gate first'); if (gateIsOpen(g)) return note('The gate is open'); const P = gateMan(g); if (!P || !FOLK.includes(P)) return note('No guard is here to open it'); if (P.sc || P.job?.hunt || P.haltTill > NOW + 4) return note('The guard is busy');
  const inside = gateOut(g) < 0, late = S.hour > 22.5 || S.hour < 5, known = P.mem.gate && NOW - P.mem.gate < 420, id = ++GATE.n, me = (t, sec = 1.5) => { hand(t); ME.sign('talk', sec, P.s.x, P.s.y); ME.P.talkTill = NOW + sec * .8; }, still = () => GATE.ask?.id === id && FOLK.includes(P) && !P.sc && !P.job?.hunt, no = (l, why) => { act(P, 'stop', 2.2); say(P, line_(P, l)); GATE.ask = null; note(why); };
  GATE.ask = { g, P, id, till: NOW + 20 }; P.move = NOW + 30; me(inside ? 'Bahar jaana hai, gate khol dijiye.' : V_ ? 'Gaadi andar le jaani hai, gate khol dijiye.' : 'Namaste, gate khol dijiye.'); lookMe(P, 9); turnBody(P, ME.x, ME.y, 8);
  const go = l => { say(P, line_(P, l), 2); P.mem.gate = NOW; feel(P, 0, 0, .05, .03); if (late && !inside) act(P, 'talk', 1.4); later(late && !inside ? 1.7 : .7, () => { if (!still()) { if (GATE.ask?.id === id) GATE.ask = null; return; } const spot = gateSpot(g, P); let done = false; const swing = () => { if (done || GATE.ask?.id !== id) return; done = true; GATE.ask = null; gateOpen(g); act(P, 'point', 1.8, 0); turnBody(P, ME.x, ME.y, 4); later(1.2, () => { if (FOLK.includes(P) && !P.job) say(P, line_(P, TALK.gateGo), 1.8); }); note(V_ ? 'The gate opens. Drive through' : 'The gate opens. Walk through'); later(5, () => { if (FOLK.includes(P) && !P.job && !P.sc) goHome(P); }); }; P.haltTill = 0; P.job = { gate: 1, till: NOW + 7, v: 1.9, r: .5, to: () => spot, at: () => { P.job = null; swing(); }, end: swing }; }); };
  later(1.3, () => {
    if (!still()) { if (GATE.ask?.id === id) GATE.ask = null; return; } if (!gateRoom(g)) return no(TALK.gateDead, 'This gate stays locked'); if (inside) return go(TALK.gateOut); if (FORCE.n || LAW.heat) return no(TALK.gateNo, 'You are wanted. No guard lets you in'); if (P.op < -.45) return no(TALK.gatebad, 'Say namaste (N) first, then ask again'); if (known) return go(TALK.gateKnown);
    act(P, 'talk', 1.6); say(P, line_(P, late ? TALK.gateLate : V_ ? TALK.gatePass : TALK.gateId), 2); later(1.7, () => { if (!still()) { if (GATE.ask?.id === id) GATE.ask = null; return; } me(V_ && !late ? 'Yeh lijiye, pass.' : 'Yeh lijiye, ID card.', 1.3); later(1.3, () => { if (still()) go(TALK.gateYes); else if (GATE.ask?.id === id) GATE.ask = null; }); });
  });
}
function gateSpot(g, P) {      // where the guard stands while it opens: beside the opening, clear of the leaves
  const ux = (g.x1 - g.x0) / g.w, uy = (g.y1 - g.y0) / g.w, o = outward(g), s = Math.sign((P.s.x - g.x) * o.nx + (P.s.y - g.y) * o.ny) || 1, toMe = Math.sign(gateOut(g)) !== s, side_ = Math.sign((P.s.x - g.x) * ux + (P.s.y - g.y) * uy) || 1; let b = null, bs = 1e9; for (const e of [side_, -side_]) for (const a of toMe ? [g.w / 2 + .6, g.w / 2 + .1, g.w / 2 - .6] : [g.w / 2 - .5, g.w / 2 - .9]) for (const d of toMe ? [g.w / 2 + .4, g.w / 2 + 1, 1.2] : [.9, 1.3, 1.8]) { const x = g.x + ux * a * e + o.nx * s * d, y = g.y + uy * a * e + o.ny * s * d; if (!free(x, y, .3)) continue; const c = Math.hypot(x - P.s.x, y - P.s.y) + (toMe && d < g.w / 2 ? 4 : 0); if (c < bs) { bs = c; b = [x, y]; } } return b || [P.s.x, P.s.y];
}
DO.gate = () => gateAsk();
