// Tests of the server. Start it first (npx wrangler dev --port 8787), then: node --test test/rooms.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';

const HOST = process.env.SERVER ?? 'http://127.0.0.1:8787', PAGE = 'http://localhost:8420';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (path, o = {}) => fetch(HOST + path, { ...o, headers: { Origin: PAGE, ...o.headers } });
const make = async (name) => (await get('/make', { method: 'POST', body: JSON.stringify({ name }) })).json();

// one player: keeps everything that comes in
async function player(code, hi = {}, origin = PAGE) {
  const ws = new WebSocket(`${HOST.replace('http', 'ws')}/play?c=${code}`, { headers: { Origin: origin } });
  ws.binaryType = 'arraybuffer';
  const p = { ws, got: [], states: new Map(), packs: 0, closed: null };
  ws.onmessage = (e) => {
    if (typeof e.data !== 'string') {
      const b = new Uint8Array(e.data);
      p.packs++;
      assert.equal(b[0], 2);
      for (let o = 1; o < b.length; o += 25) p.states.set(b[o], b.slice(o + 1, o + 25));
    } else if (e.data !== 'pong') p.got.push(JSON.parse(e.data));
    else p.pong = true;
  };
  ws.onclose = (e) => (p.closed = e.code);
  await new Promise((r) => ((ws.onopen = r), (ws.onerror = r)));
  p.say = (m) => ws.send(typeof m === 'string' ? m : JSON.stringify(m));
  p.last = (t) => p.got.findLast((m) => m.t === t);
  p.until = async (f, ms = 3000) => {
    for (const t = Date.now(); Date.now() - t < ms; await wait(15)) if (f()) return true;
    return false;
  };
  if (hi && ws.readyState === 1) {
    p.say({ t: 'hi', v: 1, n: 'Test', l: { s: 'm', u: 2 }, pid: 'pid-' + crypto.randomUUID(), ...hi });
    await p.until(() => p.last('in') || p.closed);
  }
  return p;
}
const state = (x, y) => {
  const b = new DataView(new ArrayBuffer(24));
  b.setUint8(0, 1);
  b.setInt32(4, x * 100, true);
  b.setInt32(8, y * 100, true);
  return b.buffer;
};

test('only the game may ask', async () => {
  assert.equal((await fetch(HOST + '/people', { headers: { Origin: 'https://somewhere.example' } })).status, 403);
  assert.equal((await fetch(HOST + '/people')).status, 403);
  assert.equal((await get('/people')).headers.get('access-control-allow-origin'), PAGE);
});

test('a private server: made, found by its code, unknown codes are refused', async () => {
  const r = await make('Govind ka adda');
  assert.match(r.code, /^[A-HJKMNP-Z2-9]{6}$/);
  assert.equal(r.name, 'Govind ka adda');
  assert.deepEqual(await (await get('/room?c=' + r.code)).json(), { code: r.code, name: 'Govind ka adda', n: 0, max: 24, lock: false });
  assert.equal((await get('/room?c=ZZZZZZ')).status, 404);
  assert.equal((await player('ZZZZZZ')).closed, 4003);
});

test('two people see each other come, move, speak, drive and go', async () => {
  const { code } = await make('Two'), a = await player(code, { n: 'Asha' }), b = await player(code, { n: 'Ravi', l: { s: 'f', u: 5, k: 3 } });
  const ia = a.last('in').id, ib = b.last('in').id;
  assert.notEqual(ia, ib);
  assert.equal(b.last('in').who[0].n, 'Asha');
  assert.ok(await a.until(() => a.last('join')?.n === 'Ravi' && a.last('ask')));
  assert.deepEqual(a.last('join').l, { s: 'f', u: 5, l: 0, h: 0, k: 3, b: 0 });
  a.ws.send(state(12.5, -7));
  assert.ok(await b.until(() => b.states.has(ia)));
  assert.equal(new DataView(b.states.get(ia).buffer).getInt32(4, true), 1250);
  await wait(150);
  assert.equal(a.states.size, 0, 'nobody gets only their own position back');
  b.say({ t: 'say', i: 3 });
  assert.ok(await a.until(() => a.last('say')?.i === 3 && a.last('say').id === ib));
  b.say({ t: 'car', car: { n: 77, k: 12, c: 0xff0000, c2: 5, u: 0.4, p: 4321 } });
  assert.ok(await a.until(() => a.last('car')?.car?.k === 12));
  assert.equal(a.last('car').car.p, 4321, 'the parked vehicle of the map it was');
  const c = await player(code, { n: 'Late' });
  assert.equal(c.last('in').who.find((p) => p.id === ib).car.k, 12, 'who comes later knows the vehicle too');
  b.ws.close();
  assert.ok(await a.until(() => a.last('left')?.id === ib));
  a.ws.close();
  c.ws.close();
});

test('names: rude ones and false ones are replaced, equal ones get a number', async () => {
  const { code } = await make('Names'), l = [];
  for (const n of ['chu.tiya', 'Admin', 'Om', 'om', '<b>x</b>', '', 'x'.repeat(50)]) l.push(await player(code, { n }));
  const n = l.map((p) => p.last('in').n);
  assert.match(n[0], /^Player \d+$/);
  assert.match(n[1], /^Player \d+$/);
  assert.equal(n[2], 'Om');
  assert.equal(n[3], 'om 2');
  assert.equal(n[4], 'bxb');
  assert.match(n[5], /^Player \d+$/);
  assert.equal(n[6].length, 16);
  l.forEach((p) => p.ws.close());
});

test('names: good ones that hold a rude word stay as they are', async () => {
  const { code, name } = await make('Badminton server'), good = ['Harshit', 'Ishita', 'Nazia', 'Kamini', 'Pornima', 'Padmini', 'Badminton Boy', 'गोविंद'], l = [];
  assert.equal(name, 'Badminton server');
  for (const n of good) l.push(await player(code, { n }));
  assert.deepEqual(l.map((p) => p.last('in').n), good);
  for (const n of ['L U N D', 'sh1t', 'KIIT official', 'Server 1']) {
    const p = await player(code, { n });
    assert.match(p.last('in').n, /^Player \d+$/, n);
    l.push(p);
  }
  l.forEach((p) => p.ws.close());
});

test('the maker: clock, lock, sending out', async () => {
  const { code, key } = await make('Rules'), h = await player(code, { n: 'Maker', key }), g = await player(code, { n: 'Guest', pid: 'guest-pid-1' });
  assert.equal(h.last('in').host, true);
  assert.equal(g.last('in').host, false);
  g.say({ t: 'host', shift: 5 });
  h.say({ t: 'host', shift: 13.5, lock: true });
  assert.ok(await g.until(() => g.last('room')?.room.shift === 13.5 && g.last('room').room.lock));
  assert.equal((await player(code, { n: 'Late' })).closed, 4004);
  h.say({ t: 'host', lock: false, out: g.last('in').id });
  assert.ok(await g.until(() => g.closed));
  assert.equal(g.closed, 4005);
  assert.equal((await player(code, { n: 'Guest', pid: 'guest-pid-1' })).closed, 4005, 'who was sent out stays out');
  h.ws.close();
});

test('the line breaks: the same page comes back once, even into a locked server; a second window is another player', async () => {
  const r = await make('Wapas'), pid = 'pid-' + crypto.randomUUID(), tab = 'tab-1';
  const host = await player(r.code, { n: 'Host', key: r.key }), a = await player(r.code, { n: 'Asha', pid, tab }), b = await player(r.code, { n: 'Asha', pid, tab: 'tab-2' });
  assert.equal(b.last('in').n, 'Asha 2');
  assert.equal(b.last('in').who.length, 2);
  host.say({ t: 'host', lock: true });
  assert.ok(await host.until(() => host.last('room')?.room.lock));
  const again = await player(r.code, { n: 'Asha', pid, tab });
  assert.equal(again.last('in').n, 'Asha');
  assert.equal(again.last('in').who.length, 2);
  assert.ok(await a.until(() => a.closed === 1000));
  assert.ok(await host.until(() => host.last('left')?.id === a.last('in').id));
  assert.equal((await player(r.code, { n: 'Late', pid, tab: 'tab-3' })).closed, 4004);
  for (const p of [host, b, again]) p.ws.close(1000);
  assert.ok(await again.until(() => again.closed && b.closed && host.closed), 'the server answers a goodbye');
  await wait(150);
  assert.equal((await (await get('/room?c=' + r.code)).json()).n, 0);
});

test('nonsense, old versions and noise', async () => {
  const { code } = await make('Bad');
  assert.equal((await player(code, { v: 0 })).closed, 4002);
  const a = await player(code), b = await player(code);
  a.say('{nonsense');
  assert.ok(await a.until(() => a.closed));
  assert.equal(a.closed, 4007);
  b.say('ping');
  assert.ok(await b.until(() => b.pong));
  b.ws.send(new Uint8Array(500));
  b.say({ t: 'car', car: { k: 9999, n: -5 } });
  await wait(100);
  assert.equal(b.closed, null);
  b.ws.close();
});

test('public servers: people are put together, the 25th gets the next one', async () => {
  const l = await Promise.all(Array.from({ length: 24 }, (_, i) => player('OPEN', { n: 'P' + i })));
  const rooms = l.map((p) => p.last('in')?.room.c), first = rooms[0];
  assert.match(first, /^CITY\d+$/);
  assert.ok(rooms.filter((c) => c === first).length >= 20, rooms.join());
  const more = [];
  for (let i = 0; i < 4; i++) more.push(await player('OPEN', { n: 'M' + i }));
  assert.ok(more.every((p) => p.last('in')), 'nobody is turned away');
  assert.ok(more.some((p) => p.last('in').room.c !== first));
  assert.equal((await (await get('/people')).json()).open, 28);
  // everybody moves for two seconds, eight times a second
  let n = 0;
  const all = [...l, ...more];
  for (let k = 0; k < 16; k++) {
    all.forEach((p, i) => p.ws.send(state(i, k)));
    n += all.length;
    await wait(125);
  }
  await wait(300);
  const here = l.filter((p) => p.last('in').room.c === first);
  assert.ok(here.every((p) => p.states.size >= here.length - 1), here.map((p) => p.states.size).join());
  console.log(`  ${n} positions in, about ${Math.round(here.reduce((s, p) => s + p.packs, 0) / here.length)} packs out to each`);
  all.forEach((p) => p.ws.close());
  let left = -1;
  for (let i = 0; i < 25 && left; i++) {
    await wait(200);
    left = (await (await get('/people')).json()).open;
  }
  await wait(600);
  assert.equal(left + (await (await get('/people')).json()).open, 0, 'the count ends at nobody and stays there');
});
