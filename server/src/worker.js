// The server of KALINGA 751. People meet here in rooms and see each other walk and drive.
// A room only passes on what its players send. It keeps no positions and no messages, and a name is forgotten when its player leaves.
import { DurableObject } from 'cloudflare:workers';

const VERSION = 1; // a game with another number is asked to load the new page
const SEATS = 24; // players in one room
const STATE = 24; // bytes in which a game says where its player is, see net.js
const TICK = 90; // ms: positions are collected this long, then they go out together
const QUIET = 70e3; // ms without a sign of life after which a connection counts as lost
const CHECK = 120e3; // ms between two looks at who is still there
const KEEP = 14 * 864e5; // ms: a private room nobody used for this long is deleted
const PHRASES = 16; // there is no free chat: players pick from sentences the game brings along

const OPEN = /^CITY[1-9]\d?$/; // public rooms
const OWN = /^[A-HJKMNP-Z2-9]{6}$/; // private rooms: no I, L, O, 0 and 1, because they look alike
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PAGES = [/^https:\/\/govindtech-official\.github\.io$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

// why a connection ends; the game turns the number into a sentence
const FULL = 4001, OLD = 4002, NONE = 4003, LOCKED = 4004, REMOVED = 4005, NOISY = 4006, BAD = 4007;

// rude words. The first ones give themselves away inside any name. The others are also a part of good names (Harshit, Ishita, Nazia, Kamini, Pornima) and count only as a word of their own
const RUDE = /madarch|maderch|madrch|motherch|motherf|behench|bahench|behnch|bhench|benchod|bhosd|bhosad|chutiy|chutia|gaand|haramkh|haramza|randikh|fuck|bitch|pussy|nigg[ae]|hitler|bullshit/;
const RUDE_WORD = /^(?:shit[sy]?|shitty|nazis?|dick(?:s|head)?|cocks?|cunts?|porn(?:o|hub|star)?|rap(?:e|ist)|randi|lund|la[uvw]da|loda|harami|kamin(?:a|e|ey)|gandu?|chut|bsdk|bkl|mkc)$/;
const FALSE_NAME = /(?<![bp])admin|moderator|official/; // but not Badminton and Padmini

const int = (v, min, max, or = min) => (Number.isInteger(v) && v >= min && v <= max ? v : or);
const letters = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => LETTERS[b % LETTERS.length]).join('');

function nameOf(value, or, person = true) {
  const s = String(value ?? '').normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  const plain = s.toLowerCase().replace(/[01345]/g, (d) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's' })[d]);
  const words = plain.split(/[^\p{L}\p{M}]+/u), bare = words.join('');
  const rude = RUDE.test(bare) || [bare, ...words].some((w) => RUDE_WORD.test(w));
  return s.length < 2 || rude || FALSE_NAME.test(bare) || (person && words.includes('server')) ? or : s; // a server may be called one, a person may not
}
const lookOf = (l) => ({ s: l?.s === 'f' ? 'f' : 'm', u: int(l?.u, 0, 11), l: int(l?.l, 0, 7), h: int(l?.h, 0, 5), k: int(l?.k, 0, 11), b: int(l?.b, 0, 1) });
const carOf = (c) => (c && Number.isInteger(c.k) ? { n: int(c.n, 1, 2 ** 31), k: int(c.k, 0, 60), c: int(c.c, 0, 0xffffff), c2: int(c.c2, 0, 0xffffff), u: Math.min(1, Math.max(0, +c.u || 0)), p: int(c.p, -1, 200000, -1) } : null);

// ---- one room, public or private
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.fresh = new Map(); // player's number → newest position that was not passed on yet
    this.busy = new Map(); // player's number → how much came in this second
    this.who = new Map(); // connection → { id, n: name, l: look, car, host, pid }
    this.timer = null;
    this.last = 0;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    // the room may have slept in between: the connections stayed, what it knew about them hangs on them
    for (const ws of ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a?.id) this.who.set(ws, a);
      if (a?.code) this.code = a.code;
    }
    ctx.blockConcurrencyWhile(async () => {
      this.info = (await ctx.storage.get('info')) ?? null;
    });
  }

  // a private room is made; false when the code is taken
  async make(code, name, key) {
    if (this.info) return false;
    this.info = { code, name: nameOf(name, 'Private server', false), key, lock: false, shift: 0, out: [], used: Date.now() };
    await this.ctx.storage.put('info', this.info);
    await this.ctx.storage.setAlarm(Date.now() + KEEP);
    return this.info.name;
  }

  about() {
    return this.info && { name: this.info.name, n: this.who.size, max: SEATS, lock: this.info.lock };
  }

  // every connection is let in first: only then can the game be told why it may not stay, see hello
  async fetch(request) {
    const code = new URL(request.url).searchParams.get('c');
    const [client, server] = Object.values(new WebSocketPair());
    this.code = code;
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ code, since: Date.now() });
    return new Response(null, { status: 101, webSocket: client });
  }

  // ---- what comes in
  async webSocketMessage(ws, data) {
    const me = this.who.get(ws);
    if (!this.calm(me)) return me && this.busy.get(me.id).over > 5 && ws.close(NOISY, 'too many messages');
    if (typeof data !== 'string') {
      if (!me || data.byteLength !== STATE) return;
      const b = new Uint8Array(data);
      if (b[0] !== 1) return;
      this.fresh.set(me.id, b);
      this.timer ??= setTimeout(() => this.flush(), TICK);
      return;
    }
    let m;
    try {
      if (data.length > 1500) throw 0;
      m = JSON.parse(data);
    } catch {
      return ws.close(BAD, 'not understood');
    }
    if (!me) return m?.t === 'hi' ? this.hello(ws, m) : undefined;
    if (m.t === 'say') this.tell({ t: 'say', id: me.id, i: int(m.i, 0, PHRASES - 1), to: int(m.to, 0, 250) }, ws);
    else if (m.t === 'car') this.change(ws, me, 'car', carOf(m.car));
    else if (m.t === 'look') this.change(ws, me, 'l', lookOf(m.l));
    else if (m.t === 'host' && me.host) await this.rule(m);
  }

  // not more than a game ever sends
  calm(me) {
    if (!me) return true;
    const now = Date.now();
    let q = this.busy.get(me.id);
    if (!q) this.busy.set(me.id, (q = { t: now, n: 0, over: 0 }));
    if (now - q.t > 1000) {
      q.over = q.n > 40 ? q.over + 1 : 0;
      q.t = now;
      q.n = 0;
    }
    return ++q.n <= 40;
  }

  async hello(ws, m) {
    if (m.v !== VERSION) return ws.close(OLD, 'another version');
    if (!OPEN.test(this.code) && !this.info) return ws.close(NONE, 'no such room');
    const pid = /^[\w-]{8,40}$/.test(m.pid) ? m.pid : '';
    const host = !!this.info?.key && m.key === this.info.key;
    if (this.info && !host && pid && this.info.out.includes(pid)) return ws.close(REMOVED, 'removed');
    const tab = /^[\w-]{4,40}$/.test(m.tab) ? m.tab : '';
    const was = pid && tab && [...this.who].find(([, a]) => a.pid === pid && a.tab === tab); // the same page once more: its old line is dead
    if (this.info?.lock && !host && !was) return ws.close(LOCKED, 'locked');
    if (was) {
      await this.gone(was[0]);
      this.end(was[0], 1000, 'came back');
    }
    this.sweep();
    if (this.who.size >= SEATS) return ws.close(FULL, 'full');
    const taken = new Set([...this.who.values()].map((a) => a.id));
    let id = this.last;
    do id = (id % 250) + 1;
    while (taken.has(id));
    this.last = id;
    let n = nameOf(m.n, 'Player ' + id);
    const names = new Set([...this.who.values()].map((a) => a.n.toLowerCase()));
    for (let i = 2; names.has(n.toLowerCase()); i++) n = n.replace(/ \d+$/, '').slice(0, 13) + ' ' + i;
    const me = { id, n, l: lookOf(m.l), car: null, host, pid, tab, code: this.code };
    const others = [...this.who.values()].map(({ id, n, l, car, host }) => ({ id, n, l, car, host }));
    this.who.set(ws, me);
    ws.serializeAttachment(me);
    this.send(ws, { t: 'in', id, n, host, room: this.face(), now: Date.now(), who: others });
    this.tell({ t: 'join', id, n, l: me.l, host }, ws);
    this.tell({ t: 'ask' }, ws); // everybody says where they are, also those who stand still
    await this.counted();
  }

  change(ws, me, k, value) {
    me[k] = value;
    ws.serializeAttachment(me);
    this.tell({ t: k === 'l' ? 'look' : k, id: me.id, [k]: value }, ws);
  }

  // whoever made a private room can set its clock, close the door and send somebody out
  async rule(m) {
    const o = this.info;
    if (!o) return;
    if (typeof m.shift === 'number' && Number.isFinite(m.shift)) o.shift = ((m.shift % 24) + 24) % 24;
    if (typeof m.lock === 'boolean') o.lock = m.lock;
    if (Number.isInteger(m.out))
      for (const [ws, a] of this.who)
        if (a.id === m.out && !a.host) {
          if (a.pid) o.out = [...o.out.slice(-49), a.pid];
          ws.close(REMOVED, 'removed');
          await this.gone(ws);
        }
    await this.ctx.storage.put('info', o);
    this.tell({ t: 'room', room: this.face(), now: Date.now() });
  }

  face() {
    const o = this.info;
    return { c: this.code, n: o ? o.name : 'Public server ' + this.code.slice(4), open: !o, max: SEATS, lock: !!o?.lock, shift: o?.shift ?? 0 };
  }

  // ---- what goes out
  send(ws, m) {
    try {
      ws.send(typeof m === 'string' ? m : JSON.stringify(m));
    } catch {}
  }
  tell(m, except) {
    const s = JSON.stringify(m);
    for (const ws of this.who.keys()) if (ws !== except) this.send(ws, s);
  }
  flush() {
    this.timer = null;
    const out = new Uint8Array(1 + this.fresh.size * (1 + STATE));
    let o = 0;
    out[o++] = 2;
    for (const [id, b] of this.fresh) {
      out[o] = id;
      out.set(b, o + 1);
      o += 1 + STATE;
    }
    const only = this.fresh.size === 1 ? this.fresh.keys().next().value : 0;
    this.fresh.clear();
    for (const [ws, a] of this.who)
      if (a.id !== only)
        try {
          ws.send(out);
        } catch {}
  }

  // ---- who leaves
  async webSocketClose(ws, code) {
    await this.gone(ws);
    this.end(ws, code === 1005 || code === 1006 ? 1000 : code, 'bye');
  }
  async webSocketError(ws) {
    await this.gone(ws);
  }
  end(ws, code, why) {
    try {
      ws.close(code, why);
    } catch {} // it was closed already
  }
  async gone(ws) {
    const me = this.who.get(ws);
    if (!me) return;
    this.who.delete(ws);
    this.fresh.delete(me.id);
    this.busy.delete(me.id);
    this.tell({ t: 'left', id: me.id });
    await this.counted();
  }

  // connections that say nothing any more: every game sends a "ping" now and then, which is answered without waking the room
  sweep() {
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment(), me = this.who.get(ws);
      const seen = Math.max(a?.since ?? 0, a?.seen ?? 0, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) ?? 0), this.busy.get(me?.id)?.t ?? 0);
      if (!me && a?.since && now - a.since > 20e3) ws.close(BAD, 'no greeting');
      else if (me && seen && now - seen > QUIET) {
        ws.close(1001, 'no sign of life');
        this.gone(ws);
      }
    }
  }

  async counted() {
    const n = this.who.size;
    if (this.info) {
      this.info.used = Date.now();
      await this.ctx.storage.put('info', this.info);
    }
    await this.ctx.storage.setAlarm(Date.now() + (n ? CHECK : this.info ? KEEP : CHECK * 5));
    await this.report();
  }

  // the lobby hears one number after the other and always the latest: of two on their way at once the older one could arrive last
  async report() {
    this.news = true;
    if (this.telling) return;
    this.telling = true;
    try {
      while (this.news) {
        this.news = false;
        await this.env.LOBBY.getByName('lobby').count(this.code, this.who.size);
      }
    } catch {} // the alarm tells it again
    this.telling = false;
  }

  async alarm() {
    this.sweep();
    if (this.who.size) return this.counted();
    await this.report();
    if (!this.info) return;
    if (Date.now() - this.info.used >= KEEP - 60e3) {
      await this.ctx.storage.deleteAll();
      this.info = null;
    } else await this.ctx.storage.setAlarm(this.info.used + KEEP);
  }
}

// ---- which rooms hold how many people. The codes of private rooms are never given out
export class Lobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.asked = new Map();
    ctx.blockConcurrencyWhile(async () => {
      this.rooms = (await ctx.storage.get('rooms')) ?? {};
    });
  }
  tidy() {
    for (const c in this.rooms) if (Date.now() - this.rooms[c].t > CHECK * 3) delete this.rooms[c];
  }
  async count(code, n) {
    this.tidy();
    if (n) this.rooms[code] = { n, t: Date.now() };
    else delete this.rooms[code];
    await this.ctx.storage.put('rooms', this.rooms);
  }
  // the fullest public room with a place left, so that people meet; a new one when all are full
  place(skip = []) {
    this.tidy();
    let best = null;
    for (const [c, { n }] of Object.entries(this.rooms)) if (OPEN.test(c) && n < SEATS && !skip.includes(c) && (!best || n > this.rooms[best].n)) best = c;
    for (let i = 1; !best && i < 100; i++) if (!this.rooms['CITY' + i] && !skip.includes('CITY' + i)) best = 'CITY' + i;
    return best;
  }
  people() {
    this.tidy();
    let open = 0, all = 0;
    for (const [c, { n }] of Object.entries(this.rooms)) {
      all += n;
      if (OPEN.test(c)) open += n;
    }
    return { open, all };
  }
  // a limit for new private rooms from one address in ten minutes: a whole campus can share one address. It is only held in memory
  mayMake(from) {
    const now = Date.now();
    for (const [k, l] of this.asked) if (now - l.at(-1) > 600e3) this.asked.delete(k);
    const l = (this.asked.get(from) ?? []).filter((t) => now - t < 600e3);
    if (l.length >= 60 || this.asked.size > 500) return false;
    this.asked.set(from, [...l, now]);
    return true;
  }
}

// ---- the door
export default {
  async fetch(request, env) {
    const url = new URL(request.url), from = request.headers.get('Origin') ?? '', known = PAGES.some((p) => p.test(from));
    const head = { 'Cache-Control': 'no-store', Vary: 'Origin', ...(known && { 'Access-Control-Allow-Origin': from, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type' }) };
    const json = (o, status = 200) => Response.json(o, { status, headers: head });
    const lobby = () => env.LOBBY.getByName('lobby', { locationHint: 'apac' }), room = (c) => env.ROOM.getByName(c, { locationHint: 'apac' });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    if (url.pathname === '/') return new Response('KALINGA 751, the game server.\nPlay here: https://govindtech-official.github.io/kalinga-751/\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    if (!known) return json({ error: 'This server only answers the game.' }, 403);
    if (url.pathname === '/people' && request.method === 'GET') return json(await lobby().people());
    if (url.pathname === '/make' && request.method === 'POST') {
      if (!(await lobby().mayMake(request.headers.get('CF-Connecting-IP') ?? 'local'))) return json({ error: 'Too many new servers. Try again in ten minutes.' }, 429);
      const text = await request.text();
      let name = '';
      try {
        if (text.length < 300) name = JSON.parse(text).name;
      } catch {}
      for (let i = 0; i < 5; i++) {
        const code = letters(6), key = letters(24);
        if (OPEN.test(code) || !OWN.test(code)) continue;
        const made = await room(code).make(code, name, key);
        if (made) return json({ code, key, name: made });
      }
      return json({ error: 'No server could be made. Try again.' }, 503);
    }
    const code = (url.searchParams.get('c') ?? '').toUpperCase();
    if (url.pathname === '/room' && request.method === 'GET') {
      const about = OWN.test(code) && !OPEN.test(code) ? await room(code).about() : null;
      return about ? json({ code, ...about }) : json({ error: 'No server has this code.' }, 404);
    }
    if (url.pathname === '/play') {
      if (request.headers.get('Upgrade') !== 'websocket') return json({ error: 'A WebSocket is expected here.' }, 426);
      const to = code === 'OPEN' ? await lobby().place() : OPEN.test(code) || OWN.test(code) ? code : null;
      if (!to) return json({ error: 'No server has this code.' }, 404);
      url.searchParams.set('c', to);
      return room(to).fetch(new Request(url, request));
    }
    return json({ error: 'Nothing is here.' }, 404);
  },
};
