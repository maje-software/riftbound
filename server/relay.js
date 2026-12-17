// RIFTBOUND relay server: rooms + message forwarding. Knows nothing about the game.
//
// Connect:  ws://HOST:PORT/?room=CODE      join an existing room
//           ws://HOST:PORT/                create a new room (you become the host)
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
//   {t:'host-left'}             the room is closed (v1: session ends when the host leaves)
//   {t:'error', reason}         then the socket closes ('room-not-found' | 'room-full' | 'bad-message')
//   {t:'pong', c}
import http from 'node:http';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT) || 8787;
const MAX_PLAYERS = 4;
const MAX_MESSAGE_BYTES = 64 * 1024;
const RATE_PER_SECOND = 120;   // messages per connection; excess is dropped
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
  conn.outbound(() => { if (conn.ws.readyState === conn.ws.OPEN) conn.ws.send(data); });
}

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
    tokens: RATE_PER_SECOND,
    lastRefill: Date.now(),
    room: null,
  };
  conn.inbound = scheduler(conn);
  conn.outbound = scheduler(conn);

  const wanted = (q.get('room') || '').toUpperCase();
  let room;
  if (!wanted) {
    if (rooms.size >= MAX_ROOMS) { send(conn, { t: 'error', reason: 'server-full' }); conn.outbound(() => ws.close()); return; }
    room = { code: makeCode(), hostId: conn.id, peers: new Map() };
    rooms.set(room.code, room);
  } else {
    room = rooms.get(wanted);
    if (!room) { send(conn, { t: 'error', reason: 'room-not-found' }); conn.outbound(() => ws.close()); return; }
    if (room.peers.size >= MAX_PLAYERS) { send(conn, { t: 'error', reason: 'room-full' }); conn.outbound(() => ws.close()); return; }
  }
  conn.room = room;
  const others = [...room.peers.values()].map(p => ({ id: p.id, name: p.name }));
  room.peers.set(conn.id, conn);
  send(conn, { t: 'welcome', id: conn.id, room: room.code, hostId: room.hostId, peers: others });
  for (const p of room.peers.values()) if (p !== conn) send(p, { t: 'peer-join', id: conn.id, name: conn.name });
  log(`${conn.name}#${conn.id} joined ${room.code} (${room.peers.size}/${MAX_PLAYERS})${conn.lag || conn.jitter ? ` lag=${conn.lag}±${conn.jitter}` : ''}`);

  ws.on('message', raw => conn.inbound(() => handle(conn, raw)));
  ws.on('close', () => conn.inbound(() => leave(conn)));
  ws.on('error', () => {});
});

function handle(conn, raw) {
  const room = conn.room;
  if (!room || !rooms.has(room.code)) return;
  // Token-bucket rate limit.
  const now = Date.now();
  conn.tokens = Math.min(RATE_PER_SECOND, conn.tokens + (now - conn.lastRefill) / 1000 * RATE_PER_SECOND);
  conn.lastRefill = now;
  if (conn.tokens < 1) return;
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

function leave(conn) {
  const room = conn.room;
  if (!room || !room.peers.has(conn.id)) return;
  room.peers.delete(conn.id);
  log(`${conn.name}#${conn.id} left ${room.code}`);
  if (conn.id === room.hostId) {
    for (const p of room.peers.values()) { send(p, { t: 'host-left' }); p.outbound(() => p.ws.close()); }
    rooms.delete(room.code);
    log(`room ${room.code} closed (host left)`);
    return;
  }
  for (const p of room.peers.values()) send(p, { t: 'peer-leave', id: conn.id });
  if (!room.peers.size) rooms.delete(room.code);
}

function log(s) { console.log(new Date().toISOString().slice(11, 19), s); }
log(`relay listening on ws://0.0.0.0:${PORT}${ALLOWED_ORIGINS.length ? ' · allowed origins: ' + ALLOWED_ORIGINS.join(', ') : ' · any origin'}`);
