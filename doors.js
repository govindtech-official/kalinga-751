// Doors that open. A vehicle with an open door is drawn by itself: the body without the leaf, the leaf turned about its hinge, and what is inside.
// Which kinds have a front door here, where it is cut, and what a seat looks like behind it. The insides are plain shapes of my own, no maker's drawing.
const DOORS = new Map(), DOOR_KINDS = [0, 1, 2, 3, 11, 12, 13, 14, 15, 16, 17, 22, 25];
function leafOf(k) {
  if (DOORS.has(k)) return DOORS.get(k); let q = null;
  if (k === 22) q = { xf: 1.54, xr: .86, x2: -9, hz: .98, zt: 1.70, zb: 1.03, hw: .725, g: [1.84, 1.03, 1.60, 1.64], fl: .50 };
  else if (DOOR_KINDS.includes(k)) { const D = KINDS[k].D || CARS[k], s = KINDS[k].seam, top = curve(D.top), belt = curve(D.belt); q = { xf: s[0], xr: s[1], x2: s[2], hz: s[3], zt: top(s[1]) - .07, zb: belt((s[0] + s[1]) / 2), hw: Math.max(...D.half.map(h => h[1])), g: [D.glass[0], top(D.glass[0]), D.glass[1], top(D.glass[1])], fl: .42 }; }
  if (q) { q.y = Math.min(.36, q.hw - .40); q.at = 26 + DOOR_KINDS.indexOf(k); q.seat = [q.xr + .20, -q.y, q.hz - .23]; q.foot = q.fl + .09; q.wheel = [q.xr + .62, q.hz - .02]; } DOORS.set(k, q); return q;
}
function doorMeshes() {      // for each kind: the inside, the lining of the right leaf, the lining of the left leaf
  return DOOR_KINDS.map(k => { const q = leafOf(k), w = q.hw - .09, x0 = q.x2 > -5 ? q.x2 - .10 : q.xr - (k === 22 ? .20 : .95), was = CARLOD; CARLOD = 0; const K = kit().crease(.6), box = (a, b, m, r = .02) => rb(K, a.map((v, i) => (v + b[i]) / 2), a.map((v, i) => Math.abs(b[i] - v)), m, r);
    box([x0, -w, q.fl - .05], [q.g[0] - .12, w, q.fl], 8, .01); box([q.xf + .02, -w, q.fl], [q.xf + .07, w, q.zb - .20], 8, .01); box([q.xr + .76, -w + .02, q.zb - .33], [q.g[0] - .04, w - .02, q.zb + .015], 8, .05); box([q.xr + .72, -q.y - .20, q.zb - .10], [q.xr + .86, -q.y + .20, q.zb + .05], 8, .03);
    box([q.xr + .74, -.13, q.zb - .20], [q.xr + .77, .13, q.zb - .04], 1, .01); box([q.xr - .10, -.10, q.fl], [q.xr + .78, .10, q.fl + .20], 8, .03); K.tube([[q.xr + .42, .02, q.fl + .19], [q.xr + .40, .02, q.fl + .33]], .012, 3, 5); K.ball([q.xr + .40, .02, q.fl + .35], [.025, .025, .03], 2, 7);
    const seat = (x, y, wd) => { box([x - .02, y - wd / 2 + .03, q.fl], [x + .42, y + wd / 2 - .03, q.hz - .45], 8, .03); rb(K, [x + .22, y, q.hz - .385], [.54, wd, .15], 7, .055, -.07); rb(K, [x - .10, y, q.hz - .02], [.14, wd - .02, .64], 7, .05, -.24); }; for (const s of [1, -1]) { seat(q.xr + .06, s * q.y, .50); rb(K, [q.xr - .135, s * q.y, q.hz + .385], [.075, .25, .16], 7, .035, -.12); }
    if (q.x2 > -5) seat(q.x2 + .06, 0, 2 * w - .10); else if (k !== 22) seat(q.xr - .75, 0, 2 * w - .30);
    hoop(K, [q.wheel[0], -q.y, q.wheel[1]], .185, .016, 2, 26, 6); K.tube([[q.wheel[0], -q.y - .17, q.wheel[1]], [q.wheel[0] + .02, -q.y, q.wheel[1] - .02], [q.wheel[0], -q.y + .17, q.wheel[1]]], .018, 2, 5); K.tube([[q.wheel[0] + .01, -q.y, q.wheel[1] - .02], [q.xr + .84, -q.y, q.zb - .16]], .03, 2, 6);
    for (const s of [1, -1]) { box([q.xr - .10, s * w - .05, q.fl], [q.xr - .01, s * w + .05, q.zb], 8, .02); box([q.xr - .02, s * w - .10, q.fl - .06], [q.xf + .02, s * w + .05, q.fl + .012], 8, .02); }
    const inside = K.done(v => clamp(.42 + .5 * (v[2] - q.fl), .4, .85)), leaf = s => { const L = kit().crease(.6), y = s * (q.hw - .085), m = (q.xf + q.xr) / 2, l = q.xf - q.xr; rb(L, [m, y, (q.fl + q.zb) / 2 + .01], [l - .06, .055, q.zb - q.fl - .02], 8, .02); rb(L, [m - .08, y - s * .055, q.hz - .10], [l * .52, .075, .055], 7, .02); rb(L, [m + .06, y - s * .045, q.fl + .11], [l * .55, .05, .14], 8, .02); rb(L, [m + l * .22, y - s * .032, q.hz + .02], [.12, .02, .035], 20, .008); return L.done(() => .8); }; const o = [inside, leaf(-1), leaf(1)]; CARLOD = was; return o; });
}
// ---- drawing: v.dr = { r, l } are the angles of the two front doors
const doorOpen = v => v.dr && (v.dr.r > .004 || v.dr.l > .004) && !!leafOf(v.k);
function doorsDraw() {
  let u = null; for (const v of CARS_) { if (!doorOpen(v) || v.dead || v.hid || !seen(v.x, v.y, v.z - .5, v.z + 2.5, 4)) continue; const q = leafOf(v.k), d = v.dr;
    if (!u) { u = use('thing'); gl.uniform1f(u.uMv, 1); gl.bindVertexArray(GV.thing); B.dor ??= gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, B.dor); }
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([v.x, v.y, v.z, v.h, v.sf, v.sl, v.lean, v.u, (v.c >> 16 & 255) / 255, (v.c >> 8 & 255) / 255, (v.c & 255) / 255, v.k, v.roll, v.steer, v.lt, v.c2]), gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 64, i * 16);
    kindOn(v.k); gl.uniform4f(u.uDw, q.xf, q.xr, q.zt, q.hw); gl.uniform4f(u.uDp, ...q.g); const part = (mode, [a, n]) => { gl.uniform4f(u.uDo, mode, d.r, d.l, q.zb); gl.drawArraysInstanced(gl.TRIANGLES, a, n, 1); }, body = TH.parts[v.k][0], [ins, pr, pl] = TH.parts[q.at]; part(1, body); part(4, ins); if (d.r > .004) { part(2, body); part(5, pr); } if (d.l > .004) { part(3, body); part(6, pl); }
  } if (u) gl.uniform4f(u.uDo, 0, 0, 0, 0);
}
