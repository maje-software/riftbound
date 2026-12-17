// PHASE 0.5 NETWORK SPIKE — throwaway. Delete this file and its 3 hook lines in game.js
// (search "netSpike") once the spike has been evaluated.
//
// Enable with URL params:
//   ?mp=new            create a room (shows the code)
//   ?mp=ABCDE          join room ABCDE
//   &name=Casper       display name
//   &lag=50&jitter=10  simulated one-way delay to the relay (in both directions), ms
//   &relay=ws://...    relay URL (default ws://<this host>:8787)
const params = new URLSearchParams(location.search);
const mode = params.get('mp');
const SEND_HZ = 20;
const INTERP_DELAY = 100; // ms we render other players in the past

const ghosts = new Map(); // id -> {name, buf: [{at, s}], color}
const COLORS = ['#7fe3ff', '#ffd477', '#b6ff8a', '#ff9ad5'];
let ws = null, myId = null, room = null, rtt = null, lastSend = 0, status = 'off';
let badge = null;

export const enabled = !!mode;

if (enabled) connect();

function connect() {
  const relay = params.get('relay') || `ws://${location.hostname || 'localhost'}:8787`;
  const q = new URLSearchParams();
  if (mode !== 'new') q.set('room', mode);
  for (const k of ['name', 'lag', 'jitter']) if (params.get(k)) q.set(k, params.get(k));
  status = 'connecting';
  ws = new WebSocket(`${relay}/?${q}`);
  ws.onmessage = e => onMessage(JSON.parse(e.data));
  ws.onclose = () => { status = status === 'host-left' ? status : 'disconnected'; ghosts.clear(); renderBadge(); };
  ws.onerror = () => { status = 'relay unreachable'; renderBadge(); };
  setInterval(() => { if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'ping', c: performance.now() })); }, 1000);
  setInterval(renderBadge, 500);
  badge = document.createElement('div');
  badge.style.cssText = 'position:fixed;left:50%;bottom:140px;transform:translateX(-50%);z-index:20;padding:7px 12px;border-radius:9px;background:#081624e8;border:1px solid #68e7e155;color:#cfe6f5;font:11px/1.5 system-ui;pointer-events:none;white-space:nowrap';
  document.body.appendChild(badge);
  renderBadge();
}

function onMessage(m) {
  const now = performance.now();
  if (m.t === 'welcome') {
    myId = m.id; room = m.room; status = 'connected';
    for (const p of m.peers) addGhost(p.id, p.name);
    if (mode === 'new') history.replaceState(null, '', `?${new URLSearchParams({ ...Object.fromEntries(params), mp: room })}`);
  } else if (m.t === 'peer-join') addGhost(m.id, m.name);
  else if (m.t === 'peer-leave') ghosts.delete(m.id);
  else if (m.t === 'host-left') { status = 'host-left'; ghosts.clear(); }
  else if (m.t === 'error') status = 'error: ' + m.reason;
  else if (m.t === 'pong') rtt = now - m.c;
  else if (m.t === 'msg' && m.d?.k === 'pos') {
    const g = ghosts.get(m.from) || addGhost(m.from, '?');
    g.buf.push({ at: now, s: m.d });
    g.peerRtt = m.d.rtt;
    if (g.buf.length > 40) g.buf.splice(0, g.buf.length - 40);
  }
  renderBadge();
}

function addGhost(id, name) {
  const g = { name, buf: [], color: COLORS[(Number(id) - 1) % COLORS.length], peerRtt: null };
  ghosts.set(id, g);
  return g;
}

// Called every frame with the local player.
export function tick(player, started) {
  if (!enabled || !ws || ws.readyState !== 1 || !started) return;
  const now = performance.now();
  if (now - lastSend < 1000 / SEND_HZ) return;
  lastSend = now;
  const p = player;
  ws.send(JSON.stringify({ t: 'send', d: {
    k: 'pos', x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, face: +p.face.toFixed(3),
    walkCycle: +p.walkCycle.toFixed(3), walkBlend: +p.walkBlend.toFixed(2), swordSwing: +p.swordSwing.toFixed(3),
    swordAim: +p.swordAim.toFixed(3), swingSide: p.swingSide, rtt: rtt && Math.round(rtt),
  } }));
}

const lerp = (a, b, f) => a + (b - a) * f;
const lerpAngle = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;

// Interpolated state for each other player, rendered INTERP_DELAY ms in the past.
export function eachGhost(fn) {
  if (!enabled) return;
  const t = performance.now() - INTERP_DELAY;
  for (const g of ghosts.values()) {
    const b = g.buf;
    if (!b.length) continue;
    while (b.length > 2 && b[1].at <= t) b.shift();
    let s;
    if (b.length === 1 || t <= b[0].at) s = b[0].s;
    else if (t >= b[b.length - 1].at) s = b[b.length - 1].s; // no newer data: hold last
    else {
      const [a, c] = [b[0], b[1]], f = (t - a.at) / (c.at - a.at || 1);
      s = { ...c.s, x: lerp(a.s.x, c.s.x, f), y: lerp(a.s.y, c.s.y, f), face: lerpAngle(a.s.face, c.s.face, f),
        walkCycle: lerp(a.s.walkCycle, c.s.walkCycle, f), walkBlend: lerp(a.s.walkBlend, c.s.walkBlend, f) };
    }
    fn(s, g);
  }
}

function renderBadge() {
  if (!badge) return;
  const sim = params.get('lag') || params.get('jitter') ? ` · sim lag ${params.get('lag') || 0}±${params.get('jitter') || 0} ms` : '';
  const peers = [...ghosts.values()];
  const peerDelay = peers.length && rtt != null
    ? ' · to others ≈ ' + peers.map(g => g.peerRtt != null ? Math.round(rtt / 2 + g.peerRtt / 2) + ' ms' : '…').join(', ')
    : '';
  badge.textContent = status === 'connected'
    ? `ROOM ${room} · ${peers.length + 1} player${peers.length ? 's' : ''} · relay ping ${rtt != null ? Math.round(rtt) + ' ms' : '…'}${peerDelay}${sim}`
    : `MULTIPLAYER TEST · ${status}`;
}

// Debug hook for the automated two-tab test.
if (enabled) window.__netSpike = { ghosts, get status() { return status; }, get room() { return room; } };
