// The seat of a guest in a room: a secret key, so that whoever loses the connection, reloads the page or opens the link
// again gets their own character back. Several windows of one browser are different players.
const STORE = 'riftbound.seats',
  MINE = 'riftbound.seat',
  ALIVE = 5000, // a window writes every second; older than this: it is gone
  KEPT = 12 * 3600e3;
const read = (store, name) => {
  try {
    return JSON.parse(store.getItem(name)) || {};
  } catch (_) {
    return {};
  }
};
const write = (store, name, v) => {
  try {
    store.setItem(name, JSON.stringify(v));
  } catch (_) {}
};
export const newKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
// A browser may discard a tab without pagehide or throttle its heartbeat. A Web Lock is held
// by the document itself and released by the browser even after a crash. Use a separate
// public lock name so room credentials never appear in the browser's lock registry.
function tryLease(id) {
  if (!navigator.locks?.request) return null;
  return new Promise((resolve) => {
    navigator.locks
      .request('riftbound.window.' + id, { ifAvailable: true }, (lock) => {
        if (!lock) {
          resolve(false); // Another live tab owns it, regardless of how old its heartbeat looks.
          return;
        }
        return new Promise((release) => resolve(release));
      })
      .catch(() => resolve(null));
  });
}

let key = null;
export const seatKey = () => key;

// The guest asks for the seed first. Its subsequent relay connection and hello reuse this key.
export async function reserveSeat(room) {
  if (key) return key;
  const seats = read(localStorage, STORE);
  const last = read(sessionStorage, MINE).key;
  const candidates = Object.keys(seats)
    .filter((k) => seats[k]?.room === room && Date.now() - seats[k].at < KEPT)
    .sort((a, b) => Number(b === last) - Number(a === last) || seats[b].at - seats[a].at);
  let release, lease;
  for (const k of candidates) {
    const s = seats[k];
    const free = s.gone || Date.now() - s.at > ALIVE;
    // Browsers without locks and seats left by earlier builds use the original heartbeat.
    if (!s.lease && !free) continue;
    lease = s.lease || newKey();
    release = await tryLease(lease);
    if (release === false || (!release && !free)) continue;
    key = k;
    break;
  }
  if (!key) {
    key = newKey();
    lease = newKey();
    release = await tryLease(lease);
  }
  const mark = (gone) => {
    const all = read(localStorage, STORE);
    for (const k in all) if (Date.now() - all[k].at > KEPT) delete all[k];
    all[key] = { room, at: Date.now(), gone, lease: release ? lease : null };
    write(localStorage, STORE, all);
  };
  write(sessionStorage, MINE, { key });
  mark(false);
  const timer = setInterval(() => mark(false), 1000);
  addEventListener(
    'pagehide',
    () => {
      clearInterval(timer);
      mark(true);
      if (release) release();
    },
    { once: true },
  );
  // A restored page must claim a seat again. Another tab may now be playing its character.
  addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
  return key;
}

// The host identifier is public. Give each host a separate return key independent of room codes and live seats.
let hall;
function persistent(name) {
  try {
    const key = localStorage.getItem(name);
    if (/^[a-f0-9]{24}$/.test(key)) return key;
    const next = newKey();
    localStorage.setItem(name, next);
    return next;
  } catch {
    return null;
  }
}
export function hostHall() {
  return (hall ||= persistent('riftbound.hall'));
}
export let visitorKey;
export function setVisitorKey(host) {
  visitorKey = typeof host === 'string' && /^[a-f0-9]{24}$/.test(host) ? persistent('riftbound.guest.' + host) : null;
}
