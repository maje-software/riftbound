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
let key = null;
export function seatKey(room) {
  if (key) return key;
  const seats = read(localStorage, STORE),
    free = (s) => s?.room === room && (s.gone || Date.now() - s.at > ALIVE) && Date.now() - s.at < KEPT,
    last = read(sessionStorage, MINE).key;
  key =
    last && free(seats[last])
      ? last
      : Object.keys(seats)
          .filter((k) => free(seats[k]))
          .sort((a, b) => seats[b].at - seats[a].at)[0] || newKey();
  const mark = (gone) => {
    const all = read(localStorage, STORE);
    for (const k in all) if (Date.now() - all[k].at > KEPT) delete all[k];
    all[key] = { room, at: Date.now(), gone };
    write(localStorage, STORE, all);
  };
  write(sessionStorage, MINE, { key });
  mark(false);
  setInterval(() => mark(false), 1000);
  addEventListener('pagehide', () => mark(true));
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
  } catch { return null; }
}
export function hostHall() {
  return hall ||= persistent('riftbound.hall');
}
export let visitorKey;
export function setVisitorKey(host) {
  visitorKey = typeof host === 'string' && /^[a-f0-9]{24}$/.test(host) ? persistent('riftbound.guest.' + host) : null;
}
