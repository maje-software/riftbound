// Joining a room: ask the host for its world seed BEFORE the game builds the map, so the guest generates
// the same world straight away (no wrong map, no reload). Shows progress on the title screen.
import { reserveSeat, setVisitorKey } from './seat.js';
import { connectRelay } from './transport.js';

export function worldRevision() {
  return 'glasswater-sync-19';
}

// Why the relay turns somebody away, in words.
export const REFUSED = {
  'room-not-found': 'This room does not exist (any more). Check the code, or ask the host for a new one.',
  'room-full': 'This room is full (4 players).',
  'server-full': 'The multiplayer server is full right now. Try again in a minute.',
  'relay-unreachable': 'The multiplayer server could not be reached.',
};

export async function fetchHostSeed(room, params) {
  const btn = document.getElementById('start'),
    sub = document.getElementById('sub');
  const say = (text, detail) => {
    if (btn) {
      btn.textContent = text;
      btn.disabled = true;
      btn.style.opacity = '.7';
    }
    if (sub && detail) sub.textContent = detail;
  };
  say(`JOINING ROOM ${room}…`, 'CONNECTING TO THE HOST');
  const key = await reserveSeat(room);
  return new Promise((resolve) => {
    let done = false,
      conn; // a useless relay address is refused before there is one
    const fail = (why) => {
      if (done) return;
      done = true;
      conn?.close();
      const card = document.getElementById('card');
      if (card)
        card.innerHTML = `<div class="eyebrow">COULD NOT JOIN</div><h1>ROOM <span>${room}</span></h1><p>${why}</p><button onclick="location.href=location.pathname">PLAY SOLO INSTEAD</button>`;
      // Stay on this screen: the game must not start with a world that doesn't match the room.
    };
    conn = connectRelay({
      relay: params.get('relay'),
      room,
      key,
      name: (params.get('name') || 'Guest').slice(0, 16),
      onWelcome: () => conn.send({ k: 'join' }, 'host'),
      onMessage: (d) => {
        if (d && d.k === 'seed' && !done) {
          if (d.revision !== worldRevision()) {
            fail('This room uses a different game version. Both players need the same updated build.');
            return;
          }
          setVisitorKey(d.hall);
          done = true;
          conn.close();
          resolve(d.seed >>> 0);
        }
      },
      onError: (r) => fail(REFUSED[r] || REFUSED['relay-unreachable']),
      onHostLeft: () => fail('The host has left.'),
    });
    setTimeout(() => fail('The host did not answer. Ask them to check their game is still open.'), 10000);
  });
}
