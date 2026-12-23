// debug.packets: what goes over the relay. Once a second, messages and bytes per kind each way, the ping and the send queue;
// rare messages (join, seed, resync, full snapshots…) are logged one by one as they happen, and so is what happens to the
// connection itself: lost and why, refused, back and after how long, a relay that has started anew (lineNote).
// net/transport.js reports every message (packetOut / packetIn); other net code adds lines with dlog('packets', …).
import { channel, clock, debugOn, dlog, dwarn } from './console.js';

// Many of these each second: counted, not logged one by one.
const STEADY = new Set(['snap', 'state', 'act', 'relay:pong', 'piece']);
let line = null, // { conn, queued: () => bytes waiting in the browser }
  timer = null,
  out = null,
  inn = null;
const fresh = () => Object.create(null); // kind -> { n, bytes, max }

function count(table, kind, bytes) {
  const k = (table[kind] ??= { n: 0, bytes: 0, max: 0 });
  k.n++;
  k.bytes += bytes;
  if (bytes > k.max) k.max = bytes;
}
const kb = (b) => (b >= 1024 ? (b / 1024).toFixed(1) + ' KB' : b + ' B');
const describe = (table) =>
  Object.entries(table)
    .sort((a, b) => b[1].bytes - a[1].bytes)
    .map(([k, v]) => `${k} ${v.n}× ${kb(v.bytes)} (avg ${kb(Math.round(v.bytes / v.n))}, max ${kb(v.max)})`)
    .join(' · ') || 'nothing';
const total = (table) => Object.values(table).reduce((a, v) => a + v.bytes, 0);

// A rare message as text, so that it survives being copied out of the console (an object arrives there as "Object": the
// reason of a relay's refusal was lost that way). The keys that prove who a player is stay out of the log.
const LONG = 240;
const SECRET = new Set(['key', 'visitor']);
function words(d) {
  if (d == null || d === '') return '';
  let s;
  try {
    s = JSON.stringify(d, (k, v) => (SECRET.has(k) && v ? '…' : v));
  } catch (_) {
    return '';
  }
  return ' ' + (s.length > LONG ? s.slice(0, LONG) + '…' : s);
}

// What happened to the connection, in words: lost, refused, back. These are rare, so the last of them are kept while the
// channel is off too, and printed when it is switched on after something went wrong.
const past = [];
export function lineNote(what, warn = false) {
  past.push(`${clock()} ${what}`);
  if (past.length > 40) past.shift();
  if (debugOn.packets) (warn ? dwarn : dlog)('packets', what);
}
// What a WebSocket's close code means.
const CLOSE = {
  1000: 'closed on purpose',
  1001: 'the other side went away',
  1005: 'closed without a reason',
  1006: 'no goodbye: the line broke, or the relay or something on the way to it stopped',
  1009: 'a message was too large',
  1011: 'the relay hit an error',
  1012: 'the relay is stopping or restarting',
  1013: 'the relay is too busy',
};
export const closing = (e) => `code ${e.code}${e.reason ? ` “${e.reason}”` : ''} (${CLOSE[e.code] || 'no usual meaning'})`;

// The kind of a game message: its `k` field ('snap', 'state', 'hello'…).
export const kindOf = (d) => (d && typeof d === 'object' ? (d.piece !== undefined ? 'piece' : d.k || '?') : typeof d);

// to: 'all' | 'host' | a peer id. d: the message (before it is turned into text). bytes: its length on the wire.
export function packetOut(d, to, bytes) {
  if (!debugOn.packets) return;
  const kind = kindOf(d);
  count(out, kind, bytes);
  if (kind === 'snap' && d.full) dlog('packets', `→ ${to}: FULL snapshot #${d.n} ${kb(bytes)}`);
  else if (!STEADY.has(kind)) dlog('packets', `→ ${to}: ${kind} ${kb(bytes)}${words(d)}`);
}
// kind: a game message's kind, or 'relay:<type>' for the relay's own messages.
export function packetIn(kind, from, bytes, d) {
  if (!debugOn.packets) return;
  count(inn, kind, bytes);
  arrived(kind, from, kb(bytes), d);
}
// A message put together from pieces, of `length` characters. Its bytes were counted as they came in, piece by piece.
export function packetWhole(from, length, d) {
  if (debugOn.packets) arrived(kindOf(d), from, kb(length) + ' in pieces', d);
}
function arrived(kind, from, size, d) {
  if (kind === 'snap' && d?.full) dlog('packets', `← ${from}: FULL snapshot #${d.n} ${size}`);
  else if (!STEADY.has(kind)) dlog('packets', `← ${from ?? 'relay'}: ${kind} ${size}${words(d)}`);
}
// The transport hands over its connection, so the report can show the ping and the queue.
export function watchLine(conn, queued) {
  line = { conn, queued };
}

function report() {
  if (!line?.conn?.open && !total(out) && !total(inn)) return;
  const c = line?.conn,
    queued = line?.queued() || 0,
    who = !c ? '?' : c.id == null ? 'not yet in a room' : `${c.hostId === c.id ? 'host' : 'guest'} ${c.id} room ${c.room}`;
  const head =
    `${who} · ping ${c?.rtt != null ? c.rtt.toFixed(0) + ' ms' : '?'} · queued ${kb(queued)}` +
    (c && !c.open ? ' · NOT CONNECTED' : '');
  const text = `${head}\n   out ${kb(total(out))}/s: ${describe(out)}\n   in  ${kb(total(inn))}/s: ${describe(inn)}`;
  (queued > 64000 ? dwarn : dlog)('packets', text);
  out = fresh();
  inn = fresh();
}

// Runs once at startup, called by main.js.
export function setupPacketDebug() {
  channel(
    'packets',
    'Network: per-second totals by kind each way, ping, queue; rare messages and the connection’s fate one by one',
    {
      on() {
        out = fresh();
        inn = fresh();
        timer = setInterval(report, 1000);
        if (past.length) dlog('packets', `the connection before this was switched on:\n   ${past.join('\n   ')}`);
      },
      off() {
        clearInterval(timer);
        timer = null;
      },
    },
  );
}
