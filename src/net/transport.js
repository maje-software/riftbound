// Connection to the relay server (server/relay.js). Knows nothing about the game.
//
// const t = connectRelay({ relay, room, name, key, keep, lag, jitter, onWelcome, onMessage, onPeerLeave, onHostLeft, onHostAway, onLost, onError, onClose })
//   room: omit to create a new room (you become the host)
//   key: a secret that proves, after a lost connection, that this is the same player (net/seat.js)
//   keep: come back by itself when the connection is lost. onLost() then tells that it is trying, onWelcome(m, true) that it worked
// t.send(data, to = 'all' | 'host' | peerId)   t.close()   t.rtt (ms, from pings)   t.busy() (more is waiting than the line can carry)
// Whatever happens to the connection is told in words to debug.packets (lineNote): why it was lost, what the relay answered,
// how long coming back took, and whether the relay itself has started anew meanwhile (its `boot` in the welcome).

import { clock } from '../debug/console.js';
import { closing, kindOf, lineNote, packetIn, packetOut, packetWhole, watchLine } from '../debug/packets.js';
import { plain } from './sync.js';

const PIECE = 63 * 1024; // leave room for the envelope inside the relay's 64 KiB byte limit
const SILENT = 8; // seconds without any answer: the line is dead, even if the browser hasn't noticed
const GIVE_UP = 90; // seconds of trying before an answer like "no such room" is believed
const ago = (at) => ((Date.now() - at) / 1000).toFixed(1) + ' s';

// A chunk is a JSON string inside a second message. Count its escaped quotes, backslashes
// and UTF-8 characters. Keep both halves of an astral code point together.
function splitPacket(body) {
  const chunks = [];
  let start = 0,
    size = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body.codePointAt(i);
    const bytes = c > 0xffff ? 4 : c > 0x7ff ? 3 : c > 127 || c === 34 || c === 92 ? 2 : 1;
    if (size + bytes > PIECE) {
      chunks.push(body.slice(start, i));
      start = i;
      size = 0;
    }
    size += bytes;
    if (c > 0xffff) i++;
  }
  chunks.push(body.slice(start));
  return chunks;
}

export function connectRelay(opts) {
  // ?relay=... in the address wins; then the relay baked into a production build; else a local relay on :8787.
  const relay =
    opts.relay ||
    import.meta.env?.VITE_RELAY_URL ||
    `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.hostname || 'localhost'}:8787`;
  const isHost = !opts.room;
  const maxPieces = isHost ? 64 : 128; // only the host sends a full world with a potentially large inventory
  let ws = null,
    stopped = false,
    welcomed = false, // ever been in the room
    lostAt = 0,
    tries = 0,
    silent = 0,
    heard = true,
    retryTimer = null,
    pieceId = 0,
    since = 0, // when this connection came into the room
    boot = null; // when the relay we were last on started, by its own clock
  const pieces = new Map(); // sender -> { id, of, parts, have }
  const t = {
    id: null,
    room: null,
    hostId: null,
    rtt: null,
    open: false,
    sent: 0,
    sentBytes: 0,
    received: 0,
    receivedBytes: 0,
    busy: () => !ws || ws.bufferedAmount > 64000,
    send(d, to = 'all') {
      if (!t.open || ws.readyState !== 1) return;
      const body = JSON.stringify(d);
      packetOut(d, to, body.length);
      // A UTF-16 code unit takes at most three bytes. Skip the scan on regular snapshots.
      const chunks = body.length * 3 > PIECE && splitPacket(body);
      if (!chunks || chunks.length === 1) return put(`{"t":"send","to":${JSON.stringify(to)},"d":${body}}`);
      const piece = ++pieceId;
      chunks.forEach((s, i) => put(JSON.stringify({ t: 'send', to, d: { piece, i, of: chunks.length, s } })));
    },
    close: stop,
  };
  watchLine(t, () => ws?.bufferedAmount || 0);
  function put(s) {
    t.sent++;
    t.sentBytes += s.length;
    ws.send(s);
  }
  function stop() {
    stopped = true;
    t.open = false;
    pieces.clear();
    clearInterval(pingTimer);
    clearTimeout(retryTimer);
    try {
      ws.close(1000);
    } catch (_) {}
  }
  // The connection is of no use any more: forget it and open another one. why: for the debug log.
  function lost(why) {
    const old = ws;
    ws = null;
    t.open = false;
    pieces.clear();
    if (old) {
      old.onopen = old.onmessage = old.onclose = old.onerror = null;
      try {
        old.close();
      } catch (_) {}
    }
    if (stopped) return;
    const what = since
      ? `connection lost after ${ago(since)} in the room: ${why}`
      : welcomed
        ? `try ${tries} to come back failed: ${why}`
        : `no connection: ${why}`;
    since = 0;
    if (!opts.keep || !welcomed) {
      lineNote(`${what} → not trying again`, true);
      stop();
      opts.onClose?.();
      return;
    }
    if (!lostAt) {
      lostAt = Date.now();
      opts.onLost?.();
    }
    clearTimeout(retryTimer);
    const wait = Math.min(4000, 300 * 2 ** tries++) + Math.random() * 300;
    lineNote(`${what} → try ${tries} in ${wait.toFixed(0)} ms`, true);
    retryTimer = setTimeout(open, wait);
  }
  // how: what was answered, in words, for the debug log.
  function refused(reason, how) {
    // While coming back, the old connection may still take our seat, or the relay may have just restarted.
    if (opts.keep && welcomed && reason !== 'replaced' && (!lostAt || Date.now() - lostAt < GIVE_UP * 1000)) return lost(how);
    lineNote(`${how} → not trying again`, true);
    stop();
    opts.onError?.(reason);
    opts.onClose?.();
  }
  // Puts a long message together again; undefined while pieces are missing. The numbers come from other people's machines.
  function whole(d, from) {
    if (!d || d.piece === undefined) return d;
    const { piece, i, of, s } = d;
    if (!Number.isInteger(i) || !Number.isInteger(of) || i < 0 || i >= of || of > maxPieces || typeof s !== 'string')
      return undefined;
    let p = pieces.get(from);
    if (p?.id !== piece || p.of !== of) pieces.set(from, (p = { id: piece, of, parts: [], have: 0 }));
    if (p.parts[i] === undefined) p.have++;
    p.parts[i] = s;
    if (p.have < of) return undefined;
    pieces.delete(from);
    const text = p.parts.join('');
    let message;
    try {
      message = JSON.parse(text);
    } catch {
      return; // a gap in the numbered stream triggers a full resend
    }
    packetWhole(from, text.length, message);
    return message;
  }
  function open() {
    const q = new URLSearchParams(),
      room = t.room || opts.room;
    if (room) q.set('room', room);
    if (isHost && room) q.set('host', '1');
    for (const k of ['name', 'key', 'lag', 'jitter']) if (opts[k] != null && opts[k] !== '') q.set(k, opts[k]);
    silent = 0;
    heard = true;
    try {
      ws = new WebSocket(`${relay}/?${q}`);
    } catch (_) {
      return refused('relay-unreachable', `the relay's address is of no use (${relay})`);
    }
    ws.onmessage = (e) => {
      heard = true;
      t.received++;
      t.receivedBytes += e.data.length;
      const m = JSON.parse(e.data);
      packetIn(m.t === 'msg' ? kindOf(m.d) : 'relay:' + m.t, m.from, e.data.length, m.t === 'msg' ? m.d : m);
      switch (m.t) {
        case 'welcome': {
          const again = welcomed;
          Object.assign(t, { id: m.id, room: m.room, hostId: m.hostId, open: true });
          welcomed = true;
          // An older relay doesn't say when it started.
          const relayAge = m.boot == null ? '' : ` · the relay has been up for ${m.up} s (since ${clock(new Date(m.boot))})`;
          lineNote(
            again
              ? `back in room ${m.room} as ${m.id} after ${lostAt ? ago(lostAt) : '?'}, on try ${tries}${relayAge}`
              : `in room ${m.room} as ${m.id}${relayAge}`,
          );
          if (again && boot != null && m.boot != null && m.boot !== boot)
            lineNote(
              'THE RELAY HAS STARTED ANEW since we were last on it: it lost its rooms, which is why everybody was cut off at once. ' +
                'Its own log says who stopped it (fly logs)',
              true,
            );
          boot = m.boot ?? boot;
          since = Date.now();
          lostAt = tries = 0;
          opts.onWelcome?.(m, again);
          break;
        }
        case 'msg': {
          const d = whole(m.d, m.from);
          if (d !== undefined) opts.onMessage?.(plain(d), m.from);
          break;
        }
        case 'peer-leave':
          pieces.delete(m.id);
          opts.onPeerLeave?.(m.id);
          break;
        case 'host-away':
          pieces.clear();
          opts.onHostAway?.();
          break;
        case 'host-left':
          stop();
          opts.onHostLeft?.();
          opts.onClose?.();
          break;
        case 'error':
          if (m.reason !== 'bad-message')
            refused(m.reason, `the relay answered “${m.reason}”${m.up != null ? ` (it has been up for ${m.up} s)` : ''}`);
          break;
        case 'pong':
          t.rtt = performance.now() - m.c;
          break;
      }
    };
    ws.onclose = (e) => lost(`the socket closed, ${closing(e)}`);
    ws.onerror = () => {
      if (!welcomed) opts.onError?.('relay-unreachable');
    };
  }
  // Once a second: a ping, and a look whether anything at all has arrived since the last one.
  const pingTimer = setInterval(() => {
    if (!ws) return;
    silent = heard ? 0 : silent + 1;
    heard = false;
    if (silent >= SILENT && (welcomed || ws.readyState === 1)) return lost(`nothing heard for ${SILENT} s`);
    if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'ping', c: performance.now() }));
  }, 1000);
  open();
  return t;
}
