// debug.packets: what goes over the relay. Once a second, messages and bytes per kind each way, the ping and the send queue;
// rare messages (join, seed, resync, full snapshots…) are logged one by one as they happen.
// net/transport.js reports every message (packetOut / packetIn); other net code adds lines with dlog('packets', …).
import { channel, debugOn, dlog, dwarn } from './console.js';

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

// The kind of a game message: its `k` field ('snap', 'state', 'hello'…).
export const kindOf = (d) => (d && typeof d === 'object' ? (d.piece !== undefined ? 'piece' : d.k || '?') : typeof d);

// to: 'all' | 'host' | a peer id. d: the message (before it is turned into text). bytes: its length on the wire.
export function packetOut(d, to, bytes) {
  if (!debugOn.packets) return;
  const kind = kindOf(d);
  count(out, kind, bytes);
  if (kind === 'snap' && d.full) dlog('packets', `→ ${to}: FULL snapshot #${d.n} ${kb(bytes)}`);
  else if (!STEADY.has(kind)) dlog('packets', `→ ${to}: ${kind} ${kb(bytes)}`, d);
}
// kind: a game message's kind, or 'relay:<type>' for the relay's own messages.
export function packetIn(kind, from, bytes, d) {
  if (!debugOn.packets) return;
  count(inn, kind, bytes);
  if (kind === 'snap' && d?.full) dlog('packets', `← ${from}: FULL snapshot #${d.n} ${kb(bytes)}`);
  else if (!STEADY.has(kind)) dlog('packets', `← ${from ?? 'relay'}: ${kind} ${kb(bytes)}`, d ?? '');
}
// The transport hands over its connection, so the report can show the ping and the queue.
export function watchLine(conn, queued) {
  line = { conn, queued };
}

function report() {
  if (!line?.conn?.open && !total(out) && !total(inn)) return;
  const c = line?.conn,
    queued = line?.queued() || 0,
    role = c ? (c.hostId === c.id ? 'host' : 'guest') : '?';
  const head = `${role} ${c?.id ?? ''} room ${c?.room ?? '-'} · ping ${c?.rtt != null ? c.rtt.toFixed(0) + ' ms' : '?'} · queued ${kb(queued)}`;
  const text = `${head}\n   out ${kb(total(out))}/s: ${describe(out)}\n   in  ${kb(total(inn))}/s: ${describe(inn)}`;
  (queued > 64000 ? dwarn : dlog)('packets', text);
  out = fresh();
  inn = fresh();
}

// Runs once at startup, called by main.js.
export function setupPacketDebug() {
  channel('packets', 'Network messages: per-second totals by kind each way, ping, queue; rare messages one by one', {
    on() {
      out = fresh();
      inn = fresh();
      timer = setInterval(report, 1000);
    },
    off() {
      clearInterval(timer);
      timer = null;
    },
  });
}
