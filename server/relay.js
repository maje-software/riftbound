// RIFTBOUND relay server: rooms + message forwarding. Knows nothing about the game.
//
// Connect:  ws://HOST:PORT/?room=CODE      join an existing room
//           ws://HOST:PORT/                create a new room (you become the host)
//           &key=SECRET    proves after a lost connection that this is the same player: the old connection makes way at once.
//                          For the host (&host=1) the room waits HOST_GRACE for its return, and is made again if it is gone.
// Optional query params (testing):
//   lag=MS      one-way delay added in BOTH directions for this connection (RTT to relay = 2*lag)
//   jitter=MS   extra random 0..jitter ms per message (message order is preserved)
//   name=TEXT   display name, passed to peers
//
// Client -> relay (JSON):
//   {t:'send', to?:'all'|'host'|<peerId>, d:<payload>}   default to: everyone else in the room
//   {t:'ping', c:<any>}                                  relay answers {t:'pong', c}
// Relay -> client (JSON):
//   {t:'welcome', id, room, hostId, peers:[{id,name}]}
//   {t:'msg', from, d}
//   {t:'peer-join', id, name}   {t:'peer-leave', id}
//   {t:'host-away'}             the host's connection broke; the room waits for it ({t:'host-back'})
//   {t:'host-left'}             the room is closed: the host left, or didn't come back
//   {t:'error', reason}         then the socket closes ('room-not-found' | 'room-full' | 'replaced' | 'flood')
//   {t:'pong', c}
import http from 'node:http';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT) || 8787;
const MAX_PLAYERS = 4;
const MAX_MESSAGE_BYTES = 64 * 1024;
// Messages per connection. After a hiccup of the line everything arrives at once, so the burst is generous. Nothing is ever
// dropped silently: the game sends only changes, and one lost message would leave players frozen for each other.
const RATE_PER_SECOND = 300, BURST = 6000;
const MAX_WAITING_BYTES = 4 * 1024 * 1024; // for a receiver that doesn't keep up: then its connection is cut (it comes back)
const HEARTBEAT = 10000;                   // connections that miss two of these are dead
const HOST_GRACE = Number(process.env.HOST_GRACE) || 60000;
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O
// Public deployment limits (environment variables):
//   ALLOWED_ORIGINS  comma-separated websites allowed to connect, e.g. "https://name.github.io,http://localhost:5173".
//                    Unset = allow any (fine locally). Set it in production so other sites can't use your relay.
//   MAX_ROOMS, MAX_CONNECTIONS  safety caps.
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
const MAX_ROOMS = Number(process.env.MAX_ROOMS) || 200;
const MAX_CONNECTIONS = Number(process.env.MAX_CONNECTIONS) || 800;

const rooms = new Map(); // code -> {code, hostId, peers: Map<id, conn>}
let nextId = 1;

function makeCode() {
  for (;;) {
    let code = '';
    for (let i = 0; i < 5; i++) code += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
    if (!rooms.has(code)) return code;
  }
}

function clampInt(v, lo, hi) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo;
}

// Delayed, order-preserving delivery for the lag simulator.
function scheduler(conn) {
  let lastAt = 0;
  return fn => {
    if (!conn.lag && !conn.jitter) { fn(); return; }
    const at = Math.max(lastAt, Date.now() + conn.lag + Math.random() * conn.jitter);
    lastAt = at;
    setTimeout(fn, at - Date.now());
  };
}

function send(conn, msg) {
  const data = JSON.stringify(msg);
  conn.outbound(() => { 
    if (conn.ws.readyState !== conn.ws.OPEN) return;
    if (conn.ws.bufferedAmount > MAX_WAITING_BYTES) { conn.ws.terminate(); return; }
    conn.ws.send(data);
  });
}
// Half-dead connections (Wi-Fi gone, laptop closed) would otherwise keep their seat for many minutes.
setInterval(() => {
  for (const ws of wss.clients) {
    if ((ws.missed = (ws.missed || 0) + 1) > 2) ws.terminate();
    else ws.ping();
  }
}, HEARTBEAT).unref();

// Plain HTTP answers health checks (and lets you open the URL in a browser to see it's alive).
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end(`riftbound relay ok · ${rooms.size} rooms · ${wss.clients.size} connections
`);
});
const wss = new WebSocketServer({
  server, maxPayload: MAX_MESSAGE_BYTES,
  verifyClient: ({ origin }) => {
    if (wss.clients.size >= MAX_CONNECTIONS) return false;
    return !ALLOWED_ORIGINS.length || ALLOWED_ORIGINS.includes((origin || '').replace(/\/$/, ''));
  },
});
server.listen(PORT);

wss.on('connection', (ws, req) => {
  const q = new URL(req.url, 'http://x').searchParams;
  const conn = {
    ws,
    id: String(nextId++),
    name: (q.get('name') || '').slice(0, 24) || 'Player',
    lag: clampInt(q.get('lag'), 0, 2000),
    jitter: clampInt(q.get('jitter'), 0, 1000),
    key: (q.get('key') || '').slice(0, 64),
    tokens: BURST,
    lastRefill: Date.now(),
    room: null,
  };
  conn.inbound = scheduler(conn);
  conn.outbound = scheduler(conn);

  const wanted = (q.get('room') || '').toUpperCase();
  const refuse = reason => { send(conn, { t: 'error', reason }); conn.outbound(() => ws.close()); };
  ws.on('pong', () => { ws.missed = 0; });
  ws.on('error', () => {});
  let room = rooms.get(wanted);
  const asHost = !!conn.key && q.get('host') === '1' && (room ? room.hostKey === conn.key : /^[A-Z]{5}$/.test(wanted));
  if (!wanted || (asHost && !room)) {
    if (rooms.size >= MAX_ROOMS) return refuse('server-full');
    room = { code: wanted || makeCode(), hostId: conn.id, hostKey: conn.key, peers: new Map(), grace: null };
    rooms.set(room.code, room);
  } else {
    if (!room) return refuse('room-not-found');
    // The same player again: the old connection is dead, or about to be.
    if (conn.key) for (const p of [...room.peers.values()]) if (p.key === conn.key) replace(p);
    if (asHost) { clearTimeout(room.grace); room.grace = null; room.hostId = conn.id; }
    const hostSeat = room.grace ? 1 : 0; // kept free while the host is away
    if (!asHost && room.peers.size + hostSeat >= MAX_PLAYERS) return refuse('room-full');
  }
  conn.room = room;
  const others = [...room.peers.values()].map(p => ({ id: p.id, name: p.name }));
  room.peers.set(conn.id, conn);
  send(conn, { t: 'welcome', id: conn.id, room: room.code, hostId: room.hostId, peers: others });
  for (const p of room.peers.values()) if (p !== conn) send(p, asHost && wanted ? { t: 'host-back' } : { t: 'peer-join', id: conn.id, name: conn.name });
  log(`${conn.name}#${conn.id} joined ${room.code} (${room.peers.size}/${MAX_PLAYERS})${conn.lag || conn.jitter ? ` lag=${conn.lag}±${conn.jitter}` : ''}`);

  ws.on('message', raw => conn.inbound(() => handle(conn, raw)));
  ws.on('close', code => conn.inbound(() => leave(conn, code)));
});

function handle(conn, raw) {
  const room = conn.room;
  if (!room || !rooms.has(room.code)) return;
  // Token-bucket rate limit.
  const now = Date.now();
  conn.tokens = Math.min(BURST, conn.tokens + (now - conn.lastRefill) / 1000 * RATE_PER_SECOND);
  conn.lastRefill = now;
  if (conn.tokens < 1) { send(conn, { t: 'error', reason: 'flood' }); conn.outbound(() => conn.ws.terminate()); return; }
  conn.tokens -= 1;

  let msg;
  try { msg = JSON.parse(raw); } catch { send(conn, { t: 'error', reason: 'bad-message' }); return; }
  if (msg.t === 'ping') { send(conn, { t: 'pong', c: msg.c }); return; }
  if (msg.t !== 'send') return;
  const out = { t: 'msg', from: conn.id, d: msg.d };
  const to = msg.to ?? 'all';
  if (to === 'all') { for (const p of room.peers.values()) if (p !== conn) send(p, out); }
  else {
    const target = room.peers.get(to === 'host' ? room.hostId : String(to));
    if (target && target !== conn) send(target, out);
  }
}

function replace(old) {
  send(old, { t: 'error', reason: 'replaced' });
  old.outbound(() => old.ws.close());
  setTimeout(() => old.ws.terminate(), 3000).unref();
  old.room.peers.delete(old.id);
  if (old.id !== old.room.hostId) for (const p of old.room.peers.values()) send(p, { t: 'peer-leave', id: old.id });
}
function closeRoom(room) {
  for (const p of room.peers.values()) { send(p, { t: 'host-left' }); p.outbound(() => p.ws.close()); }
  rooms.delete(room.code);
  log(`room ${room.code} closed (host left)`);
}

function leave(conn, code) {
  const room = conn.room;
  if (!room || !room.peers.has(conn.id)) return;
  room.peers.delete(conn.id);
  log(`${conn.name}#${conn.id} left ${room.code}`);
  if (conn.id === room.hostId) {
    // 1000 and 1001: closed on purpose (the tab was closed). Anything else: the line broke, so wait.
    if (!conn.key || code === 1000 || code === 1001) return closeRoom(room);
    for (const p of room.peers.values()) send(p, { t: 'host-away' });
    room.grace = setTimeout(() => closeRoom(room), HOST_GRACE);
    return;
  }
  for (const p of room.peers.values()) send(p, { t: 'peer-leave', id: conn.id });
}

function log(s) { console.log(new Date().toISOString().slice(11, 19), s); }
log(`relay listening on ws://0.0.0.0:${PORT}${ALLOWED_ORIGINS.length ? ' · allowed origins: ' + ALLOWED_ORIGINS.join(', ') : ' · any origin'}`);
