// Who am I in the network game: URL parameters, NET role/connection, ?manual test mode.

// A network guest (?mp=CODE) asks the host for its world seed before anything is built, so the map matches.
// The code comes from the address and is shown on the page, so characters that could form markup are dropped.
export const roomCode = (mp) => mp.toUpperCase().replace(/[<>&"'`]/g, '');
export const JOIN_ROOM = (() => {
  const mp = new URLSearchParams(location.search).get('mp');
  return mp && mp !== 'new' ? roomCode(mp) || null : null;
})();
export const NET_PARAMS = new URLSearchParams(location.search);
export const PARTY_LIMIT = 4;
export const NET = {
  role: 'solo',
  conn: null,
  status: '',
  room: null,
  myId: null,
  peers: new Map(),
  outEvents: [],
  sendAcc: 0,
  SEND_HZ: 20,
  INTERP_MS: 100,
  // Guest: what the host has told of, by number: creatures and other things, the shown movement of those that walk, and the
  // entries of the bag and the scenery (net/sync.js).
  ents: new Map(),
  interps: new Map(),
  bagEntries: [],
  siteEntries: [],
  badge: null,
  // Guest: the link to the host is interrupted ('' = fine). The own player stands still until it is back.
  lost: '',
  snapAt: 0,
  snapN: 0,
  joined: false,
  testing: false,
  // Host: players who lost their connection, by their key. They get their character back.
  away: new Map(),
  held: [],
};
// Is something near enough to a guest's hero for the host to tell of it? room: how far it reaches around its middle.
export const toldOf = (o, hero, room = 0) => Math.abs(o.x - hero.x) + room < 1500 && Math.abs(o.y - hero.y) + room < 1100;
// Test/debug hook. `?manual` stops the real-time loop so tests can step the simulation with a fixed dt.
export const manualMode = new URLSearchParams(location.search).has('manual');
// ?fly=1 on a local dev server: fly without having beaten the Ancient One.
export const freeFlight = !!import.meta.env?.DEV && new URLSearchParams(location.search).has('fly');

// Offline terrain workshop, compiled explicitly. Campaign storage stays isolated from the normal game.
export const terrainLab = import.meta.env?.MODE === 'skybreak';
export const previewOrison =
  (import.meta.env?.MODE === 'orison' || (import.meta.env?.DEV && NET_PARAMS.has('orison'))) && !NET_PARAMS.has('mp');
export const campaignKey = previewOrison
  ? 'riftbound-orison-preview-v1'
  : terrainLab
    ? 'riftbound-chasms-lab-v1'
    : 'riftbound-firstlight-v1';
