// The two mountain post roads share a campaign. Each traveller keeps their own postage and found letters.
export const ashPost = { x: 21705, y: 25972 };
export const snare = { x: 21841, y: 25538 };
export const shears = { x: 21521, y: 25818 };
export const snowPost = { x: 37395, y: 11225 };
export const roost = { x: 37350, y: 10920 };
export const chimes = [
  { x: 37225, y: 10960, sign: 'Sun' },
  { x: 37420, y: 10800, sign: 'Moon' },
  { x: 37475, y: 10995, sign: 'Wing' },
];
export const paperCrane = { x: 5424, y: 10023 };
export const answer = [1, 0, 2];
export const paths = [
  [ashPost, { x: 21738, y: 25825 }, snare],
  [snowPost, { x: 37395, y: 11005 }, roost],
];
// A saved chime count is a checkpoint, never a timer. A loaded ambush has no remaining enemies.
const fresh = { ash: false, cut: false, snow: 0, cargo: '', forge: false, tower: false };
const live = { left: 0, freed: -99, called: -99, struck: -1, echo: -99, miss: false, read: -99 };
export const cranePost = { ...fresh, ...live };
export function savePost() {
  const { ash, cut, snow, cargo, forge, tower } = cranePost;
  return { ash, cut, snow, cargo, forge, tower };
}
export function validPost(p) {
  return (
    !!p &&
    ['ash', 'cut', 'forge', 'tower'].every((k) => typeof p[k] === 'boolean') &&
    Number.isInteger(p.snow) &&
    p.snow >= 0 &&
    p.snow <= answer.length &&
    ['', 'watch', 'home'].includes(p.cargo) &&
    (!p.cargo || (p.ash && p.snow === answer.length)) &&
    ((!p.forge && !p.tower) || p.cargo === 'watch')
  );
}
export function restorePost(p) {
  Object.assign(cranePost, fresh, live);
  if (validPost(p)) for (const k of Object.keys(fresh)) cranePost[k] = p[k];
}

// Both the flight and the walk to meet the post use this same 19-second round.
// On a loaded road the arrival time is gone. Restart at two different points of the round.
export function postClock(snow, t) {
  const since = snow ? cranePost.called : cranePost.freed;
  const elapsed = since < 0 ? t + (snow ? 9 : 14) : Math.max(0, t - since);
  return snow ? elapsed + 16 - 2.2 : elapsed;
}
