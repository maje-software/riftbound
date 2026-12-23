// Finished pictures, with one limit for all of them together: a session that sees the whole world would otherwise end at about a
// gigabyte. Those that nobody has drawn for the longest time go first, and are painted again when somebody comes back.
const ROOM = 160e6, // bytes
  IDLE = 1200; // frames without being asked for before a picture may go: twenty seconds
const shelves = [];
let held = 0,
  frame = 0;
// scene.js calls this before it draws.
export const turnPage = () => frame++;
export const page = () => frame;

const bytes = (p) => (p.width ? 4 * p.width * p.height : Object.values(p).reduce((sum, c) => sum + (c?.width ? bytes(c) : 0), 0));

// A shelf of pictures of one kind. keep(key, make) returns the one with this key, which make() paints if it is not there: a
// canvas, or an object with canvases in it. find(key) returns it only if it is there. Ask for it whenever it is drawn, and hold
// on to none of them: what is held elsewhere stays in memory, and what is not asked for looks forgotten.
export function shelf() {
  const kept = new Map(); // key -> { picture, size, used: the frame in which it was last asked for }
  shelves.push(kept);
  const find = (key) => {
    const entry = kept.get(key);
    if (entry) entry.used = frame;
    return entry?.picture;
  };
  return {
    find,
    keep(key, make) {
      const there = find(key);
      if (there) return there;
      const picture = make(),
        size = bytes(picture);
      kept.set(key, { picture, size, used: frame });
      held += size;
      if (held > ROOM) clearUp();
      return picture;
    },
  };
}
function clearUp() {
  const idle = shelves
    .flatMap((kept) => [...kept].map(([key, entry]) => ({ kept, key, entry })))
    .filter((o) => frame - o.entry.used > IDLE)
    .sort((a, b) => a.entry.used - b.entry.used);
  for (const { kept, key, entry } of idle) {
    if (held < 0.75 * ROOM) break; // room for a while, so that it does not begin again with the next picture
    kept.delete(key);
    held -= entry.size;
  }
}
