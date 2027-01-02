// RIFTBOUND relay server: rooms + message forwarding. Knows nothing about the game.
//
// Connect:  ws://HOST:PORT/?room=CODE      join an existing room
//           ws://HOST:PORT/                create a new room (you become the host)
//           &key=SECRET    proves after a lost connection that this is the same player: the old connection makes way at once.
//                          For the host (&host=1) the room waits HOST_GRACE for its return, and is made again if it is gone.
// Optional query params:
//   name=TEXT   display name, passed to peers
//   lag=MS, jitter=MS   for testing, and only if the relay was started for it (--lag, as `npm run relay` does): a one-way delay
//               added in BOTH directions for this connection (RTT to relay = 2*lag), and 0..jitter ms more at random per
//               message (message order is preserved)
//
// Client -> relay (JSON):
//   {t:'send', to?:'all'|'host'|<peerId>, d:<payload>}   from the host; default to: everyone else in the room.
//                                                        A guest speaks to the host ('host') and to nobody else.
//   {t:'ping', c:<any>}                                  relay answers {t:'pong', c}
// Relay -> client (JSON):
//   {t:'welcome', id, room, hostId, peers:[{id,name}], boot, up}   boot: when this relay started (ms), up: seconds since
//   {t:'msg', from, d}
//   {t:'peer-join', id, name}   {t:'peer-leave', id}
//   {t:'host-away'}             the host's connection broke; the room waits for it ({t:'host-back'})
//   {t:'host-left'}             the room is closed: the host left, or didn't come back
//   {t:'error', reason, up}     then the socket closes ('room-not-found' | 'room-full' | 'server-full' | 'replaced' | 'flood')
//   {t:'pong', c}
// Told to stop (SIGINT, SIGTERM: a deploy, or the host's own limits) it closes every connection with code 1012.
//
// The rooms live in this process's memory: when it stops, every player is cut off at once and the rooms are gone. The log
// says each time why a connection ended and why the relay stopped; `boot` and `up` let a player who comes back see that the
// relay is a new one. (Fly.io stops it every five minutes as long as its account has no payment card: DEPLOY.md.)
import http from 'node:http';
import { randomInt } from 'node:crypto';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT) || 8787;
const MAX_PLAYERS = 4;
const MAX_MESSAGE_BYTES = 64 * 1024;
// Messages and bytes per connection. After a hiccup of the line everything arrives at once, so the bursts are generous. Nothing
// is ever dropped silently: the game sends only changes, and one lost message would leave players frozen for each other.
const RATE_PER_SECOND = 300, BURST = 6000;
const BYTES_PER_SECOND = 2 * 1024 * 1024, BURST_BYTES = 16 * 1024 * 1024;
// What may wait for a receiver that doesn't keep up. Beyond this its connection is cut (it comes back): `EACH` in any case,
// and more than `FAIR` as soon as ALL_WAITING is used up by everybody together.
const EACH = 4 * 1024 * 1024, FAIR = 128 * 1024, ALL_WAITING = 64 * 1024 * 1024;
const HEARTBEAT = 10000;                   // connections that miss two of these are dead
const HOST_GRACE = Number(process.env.HOST_GRACE) || 60000;
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O
// Public deployment limits (environment variables):
//   ALLOWED_ORIGINS  comma-separated websites allowed to connect, e.g. "https://name.github.io,http://localhost:5173".
//                    Unset = allow any (fine locally). Set it in production so other sites can't use your relay.
//   MAX_ROOMS, MAX_CONNECTIONS  safety caps.
//   MAX_PER_ADDRESS  connections from one address (several households can share one).
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
const MAX_ROOMS = Number(process.env.MAX_ROOMS) || 200;
const MAX_CONNECTIONS = Number(process.env.MAX_CONNECTIONS) || 800;
const MAX_PER_ADDRESS = Number(process.env.MAX_PER_ADDRESS) || 40;
const MOST_NEW_ROOMS = 40, MOST_WRONG_CODES = 200, WHILE = 10 * 60000; // from one address within ten minutes
const SLOWS_DOWN = process.argv.includes('--lag');

const rooms = new Map(); // code -> {code, hostId, peers: Map<id, conn>}
let nextId = 1;
const BOOT = Date.now();
const up = () => Math.round((Date.now() - BOOT) / 1000);
const held = conn => Math.round((Date.now() - conn.since) / 1000);
// Text from outside, for the log and for others: no line breaks or other control characters, and not too long.
const clean = (text, most) => (text || '').replace(/[\p{Cc}\u2028\u2029]/gu, '').slice(0, most);

// Who is at the other end. Fly.io's proxy names them in a header (elsewhere a stranger could write it). A connection from the
// computer the relay runs on has no limits: null.
const callers = new Map(); // address -> { open, rooms, wrong }
function callerOf(req) {
  const address = String((process.env.FLY_APP_NAME && req.headers['fly-client-ip']) || req.socket.remoteAddress || '');
  if (/^(::1$|127\.|::ffff:127\.)/.test(address)) return null;
  let caller = callers.get(address);
  if (!caller) callers.set(address, (caller = { open: 0, rooms: 0, wrong: 0 }));
  return caller;
}
setInterval(() => {
  for (const [address, c] of callers) {
    if (c.open) c.rooms = c.wrong = 0;
    else callers.delete(address);
  }
}, WHILE).unref();

function makeCode() {
  for (;;) {
    let code = '';
    for (let i = 0; i < 5; i++) code += CODE_LETTERS[randomInt(CODE_LETTERS.length)];
    if (!rooms.has(code)) return code;
  }
}

function clampInt(v, lo, hi) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo;
}

// Separate timers can fire out of order even with increasing due times. Only the head of
// each simulated link gets a timer, so a burst of messages keeps its WebSocket order.
function scheduler(conn) {
  if (!conn.lag && !conn.jitter) return fn => { fn(); };
  const pending = [];
  function deliver() {
    let count = 0;
    while (count < pending.length && pending[count].at <= performance.now()) pending[count++].fn();
    pending.splice(0, count);
    if (pending.length) setTimeout(deliver, Math.ceil(pending[0].at - performance.now()));
  }
  return fn => {
    const delay = conn.lag + Math.random() * conn.jitter;
    pending.push({ at: performance.now() + delay, fn });
    if (pending.length === 1) setTimeout(deliver, Math.ceil(delay));
  };
}

function send(conn, msg) {
  const data = JSON.stringify(msg);
  conn.outbound(() => {
    if (conn.ws.readyState !== conn.ws.OPEN) return;
    if (behind(conn.ws)) {
      const waiting = (conn.ws.bufferedAmount / 1048576).toFixed(1);
      return cut(conn, `${waiting} MB waiting for it: it does not keep up`);
    }
    conn.ws.send(data);
  });
}
function behind(ws) {
  if (ws.bufferedAmount <= FAIR) return false;
  if (ws.bufferedAmount > EACH) return true;
  let all = 0;
  for (const other of wss.clients) all += other.bufferedAmount;
  return all > ALL_WAITING;
}
// The relay ends a connection itself: say why in the log.
function cut(conn, why) {
  if (conn.gone) return;
  conn.gone = true;
  log(`${conn.name}#${conn.id} cut after ${held(conn)} s: ${why}`);
  conn.ws.terminate();
}
// Half-dead connections (Wi-Fi gone, laptop closed) would otherwise keep their seat for many minutes.
setInterval(() => {
  for (const ws of wss.clients) {
    if ((ws.missed = (ws.missed || 0) + 1) > 2) { if (ws.conn) cut(ws.conn, 'no answer to two pings'); else ws.terminate(); }
    else ws.ping();
  }
}, HEARTBEAT).unref();

// Plain HTTP answers health checks (and lets you open the URL in a browser to see it's alive).
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end(`riftbound relay ok · ${rooms.size} rooms · ${wss.clients.size} connections · up ${up()} s
`);
});
const wss = new WebSocketServer({
  server, maxPayload: MAX_MESSAGE_BYTES,
  verifyClient: ({ origin, req }) => {
    if (wss.clients.size >= MAX_CONNECTIONS || callerOf(req)?.open >= MAX_PER_ADDRESS) return false;
    return !ALLOWED_ORIGINS.length || ALLOWED_ORIGINS.includes((origin || '').replace(/\/$/, ''));
  },
});
// (The errors of the HTTP server arrive here too.)
wss.on('error', e => {
  const taken = e.code === 'EADDRINUSE';
  console.error(taken ? `Port ${PORT} is taken: a relay is already running there.` : `The relay stops: ${e.message}`);
  process.exit(1);
});
server.listen(PORT);

wss.on('connection', (ws, req) => {
  ws.on('error', () => {});
  const caller = callerOf(req);
  if (caller) { caller.open++; ws.on('close', () => caller.open--); }
  let q;
  // An address that is none ("//") must not stop the relay for everybody.
  try { q = new URL(req.url, 'http://x').searchParams; } catch { log('a connection with an unreadable address was turned away'); ws.close(); return; }
  const conn = {
    ws,
    id: String(nextId++),
    name: clean(q.get('name'), 24) || 'Player',
    lag: SLOWS_DOWN ? clampInt(q.get('lag'), 0, 2000) : 0,
    jitter: SLOWS_DOWN ? clampInt(q.get('jitter'), 0, 1000) : 0,
    key: (q.get('key') || '').slice(0, 64),
    messages: BURST, // what is left of its budgets
    bytes: BURST_BYTES,
    lastRefill: Date.now(),
    since: Date.now(),
    room: null,
  };
  ws.conn = conn;
  conn.inbound = scheduler(conn);
  conn.outbound = scheduler(conn);

  const wanted = clean(q.get('room'), 8).toUpperCase();
  const refuse = reason => {
    log(`${conn.name}#${conn.id} refused: ${reason}${wanted ? ` (${wanted})` : ''}`);
    send(conn, { t: 'error', reason, up: up() });
    conn.outbound(() => ws.close());
  };
  ws.on('pong', () => { ws.missed = 0; });
  let room = rooms.get(wanted), how = '';
  // Whoever has the key of a room's host is its host. A room that is gone is made again for somebody who says so.
  const asHost = !!conn.key && (room ? room.hostKey === conn.key : q.get('host') === '1' && /^[A-Z]{5}$/.test(wanted));
  if (!wanted || (asHost && !room)) {
    if (rooms.size >= MAX_ROOMS || (caller && ++caller.rooms > MOST_NEW_ROOMS)) return refuse('server-full');
    room = { code: wanted || makeCode(), hostId: conn.id, hostKey: conn.key, peers: new Map(), grace: null };
    rooms.set(room.code, room);
    if (wanted) how = ' · the room was gone and is made again for its host';
  } else {
    // After that many wrong codes the right one doesn't help either, or strangers could go on guessing.
    if (!asHost && caller?.wrong >= MOST_WRONG_CODES) return refuse('server-full');
    if (!room) { if (caller) caller.wrong++; return refuse('room-not-found'); }
    // The same player again: the old connection is dead, or about to be.
    if (conn.key) for (const p of [...room.peers.values()]) if (p.key === conn.key) replace(p);
    if (asHost) { clearTimeout(room.grace); room.grace = null; room.hostId = conn.id; how = ' · the host is back'; }
    const hostSeat = room.grace ? 1 : 0; // kept free while the host is away
    if (!asHost && room.peers.size + hostSeat >= MAX_PLAYERS) return refuse('room-full');
  }
  conn.room = room;
  const others = [...room.peers.values()].map(p => ({ id: p.id, name: p.name }));
  room.peers.set(conn.id, conn);
  send(conn, { t: 'welcome', id: conn.id, room: room.code, hostId: room.hostId, peers: others, boot: BOOT, up: up() });
  for (const p of room.peers.values()) if (p !== conn) send(p, asHost && wanted ? { t: 'host-back' } : { t: 'peer-join', id: conn.id, name: conn.name });
  log(`${conn.name}#${conn.id} joined ${room.code} (${room.peers.size}/${MAX_PLAYERS})${conn.lag || conn.jitter ? ` lag=${conn.lag}±${conn.jitter}` : ''}${how}`);

  ws.on('message', raw => { if (withinBudget(conn, raw.length)) conn.inbound(() => receive(conn, raw)); });
  ws.on('close', code => conn.inbound(() => leave(conn, code)));
});

// Two token buckets, charged when a message arrives, so that none can pile up in the lag simulator first.
function withinBudget(conn, bytes) {
  if (conn.flooding || conn.gone) return false;
  const now = Date.now(), passed = (now - conn.lastRefill) / 1000;
  conn.lastRefill = now;
  conn.messages = Math.min(BURST, conn.messages + passed * RATE_PER_SECOND) - 1;
  conn.bytes = Math.min(BURST_BYTES, conn.bytes + passed * BYTES_PER_SECOND) - bytes;
  if (conn.messages >= 0 && conn.bytes >= 0) return true;
  conn.flooding = true;
  send(conn, { t: 'error', reason: 'flood', up: up() });
  const over = conn.messages < 0 ? `${RATE_PER_SECOND} messages` : `${BYTES_PER_SECOND / 1048576} MB`;
  conn.outbound(() => cut(conn, `flood: over ${over} a second for too long`));
  return false;
}
// A message that breaks something costs its sender the connection, not everybody (thousands of nested lists do: they can be
// read, but not written again).
function receive(conn, raw) {
  try { handle(conn, raw); } catch (e) { cut(conn, `its message could not be handled: ${e.message}`); }
}
function handle(conn, raw) {
  const room = conn.room;
  if (!room || rooms.get(room.code) !== room || conn.gone) return;
  let msg;
  try { msg = JSON.parse(raw); } catch { send(conn, { t: 'error', reason: 'bad-message' }); return; }
  if (!msg || typeof msg !== 'object') return; // "null" is JSON too, and reading its type stopped the relay
  if (msg.t === 'ping') { send(conn, { t: 'pong', c: msg.c }); return; }
  if (msg.t !== 'send') return;
  const out = { t: 'msg', from: conn.id, d: msg.d };
  const to = msg.to === 'host' ? room.hostId : msg.to ?? 'all';
  // The clients take the host's word for the world, so no guest may pass for it.
  if (conn.id !== room.hostId && to !== room.hostId) return;
  if (to === 'all') { for (const p of room.peers.values()) if (p !== conn) send(p, out); return; }
  const target = typeof to === 'string' || typeof to === 'number' ? room.peers.get(String(to)) : null;
  if (target && target !== conn) send(target, out);
}

function replace(old) {
  log(`${old.name}#${old.id} makes way after ${held(old)} s: the same player has come again`);
  send(old, { t: 'error', reason: 'replaced', up: up() });
  old.outbound(() => old.ws.close());
  setTimeout(() => old.ws.terminate(), 3000).unref();
  old.room.peers.delete(old.id);
  if (old.id !== old.room.hostId) for (const p of old.room.peers.values()) send(p, { t: 'peer-leave', id: old.id });
}
function closeRoom(room, why) {
  if (rooms.get(room.code) !== room) return; // closed before. Its host may have opened a new one under the same code since
  for (const p of room.peers.values()) { send(p, { t: 'host-left' }); p.outbound(() => p.ws.close()); }
  rooms.delete(room.code);
  log(`room ${room.code} closed (${why})`);
}

function leave(conn, code) {
  const room = conn.room;
  if (!room || !room.peers.has(conn.id)) return;
  room.peers.delete(conn.id);
  log(`${conn.name}#${conn.id} left ${room.code} after ${held(conn)} s (close code ${code})`);
  if (conn.id === room.hostId) {
    // 1000 and 1001: closed on purpose (the tab was closed). Anything else: the line broke, so wait.
    if (!conn.key || code === 1000 || code === 1001) return closeRoom(room, 'the host left');
    for (const p of room.peers.values()) send(p, { t: 'host-away' });
    room.grace = setTimeout(() => closeRoom(room, 'the host did not come back'), HOST_GRACE);
    log(`room ${room.code} waits ${HOST_GRACE / 1000} s for its host`);
    return;
  }
  for (const p of room.peers.values()) send(p, { t: 'peer-leave', id: conn.id });
  if (!room.peers.size && !room.grace) closeRoom(room, 'nobody is left in it');
}

// Told to stop: say so in the log, and tell every player that it is the relay that goes and not their line.
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  log(`stopping on ${signal} after ${up()} s · ${rooms.size} rooms · ${wss.clients.size} connections`);
  for (const ws of wss.clients) ws.close(1012, 'relay stopping');
  setTimeout(() => process.exit(0), 300); // long enough for the goodbyes to leave
});

function log(s) { console.log(new Date().toISOString().slice(11, 19), s); }
log(`relay listening on ws://0.0.0.0:${PORT}${ALLOWED_ORIGINS.length ? ' · allowed origins: ' + ALLOWED_ORIGINS.join(', ') : ' · any origin'}`);
