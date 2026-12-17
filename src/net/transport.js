// Connection to the relay server (server/relay.js). Knows nothing about the game.
//
// const t = connectRelay({ relay, room, name, lag, jitter, onWelcome, onMessage, onPeerJoin, onPeerLeave, onHostLeft, onError, onClose })
//   room: omit to create a new room (you become the host)
// t.send(data, to = 'all' | 'host' | peerId)   t.close()   t.rtt (ms, from pings)

export function connectRelay(opts) {
  // ?relay=... in the address wins; then the relay baked into a production build; else a local relay on :8787.
  const relay =
    opts.relay ||
    import.meta.env?.VITE_RELAY_URL ||
    `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.hostname || 'localhost'}:8787`;
  const q = new URLSearchParams();
  if (opts.room) q.set('room', opts.room);
  for (const k of ['name', 'lag', 'jitter']) if (opts[k] != null && opts[k] !== '') q.set(k, opts[k]);
  const ws = new WebSocket(`${relay}/?${q}`);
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
    send(d, to = 'all') {
      if (ws.readyState !== 1) return;
      const s = JSON.stringify({ t: 'send', to, d });
      t.sent++;
      t.sentBytes += s.length;
      ws.send(s);
    },
    close() {
      try {
        ws.close();
      } catch (_) {}
    },
  };
  let pingTimer = null;
  ws.onopen = () => {
    pingTimer = setInterval(() => {
      if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'ping', c: performance.now() }));
    }, 1000);
  };
  ws.onmessage = (e) => {
    t.received++;
    t.receivedBytes += e.data.length;
    const m = JSON.parse(e.data);
    switch (m.t) {
      case 'welcome':
        t.id = m.id;
        t.room = m.room;
        t.hostId = m.hostId;
        t.open = true;
        opts.onWelcome?.(m);
        break;
      case 'msg':
        opts.onMessage?.(m.d, m.from);
        break;
      case 'peer-join':
        opts.onPeerJoin?.(m.id, m.name);
        break;
      case 'peer-leave':
        opts.onPeerLeave?.(m.id);
        break;
      case 'host-left':
        opts.onHostLeft?.();
        break;
      case 'error':
        opts.onError?.(m.reason);
        break;
      case 'pong':
        t.rtt = performance.now() - m.c;
        break;
    }
  };
  ws.onclose = () => {
    clearInterval(pingTimer);
    t.open = false;
    opts.onClose?.();
  };
  ws.onerror = () => opts.onError?.('relay-unreachable');
  return t;
}
