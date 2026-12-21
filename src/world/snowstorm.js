// The Pale Exile's snowstorms: when the next one comes, how long it blows and how hard it blows right now. Looks and sound
// only (render/weather.js, audio/gale.js). A clock of the host's, like the hour: guests read its strength from each snapshot.
import { hash2 } from '../core/math.js';
import { worldSeed } from '../core/seed.js';

// All in seconds of play. A storm comes every quarter to half an hour and blows for about three minutes, a tenth of the
// time: most visits to the Exile see none ("not too often", on request). To see one now: debug.snowstorm in the console.
const CALM = [900, 1800], // between two storms
  FIRST = [300, 1500], // before the first one of a campaign that has none saved
  BLOW = [150, 230], // from its first gust to its last
  RISE = 28,
  FALL = 36,
  HELD = 1e7; // one that was asked for (debug.snowstorm) blows until it is sent away
let wait = -1, // until the next one begins; -1: not drawn yet
  left = 0, // of the one that blows now
  span = 0, // how long that one is in all
  count = 0, // how many this campaign has seen: each draws numbers of its own
  strength = 0;
// The same campaign draws the same storms (a test with a fixed seed never meets one by chance), another one others.
const draw = ([a, b], k) => a + (b - a) * hash2(count * 3 + k, (Math.abs(worldSeed || 0) % 65521) + 17);
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// 0 in ordinary weather, 1 at the height of a storm.
export const snowstorm = () => strength;
export function tickSnowstorm(dt) {
  if (wait < 0) wait = draw(FIRST, 0);
  if (left > 0) {
    left -= dt;
    if (left <= 0) {
      left = 0;
      count++;
      wait = draw(CALM, 0);
    }
  } else if ((wait -= dt) <= 0) {
    wait = 0;
    span = left = draw(BLOW, 1);
  }
  strength = left > 0 ? Math.min(smooth((span - left) / RISE), smooth(left / FALL)) : 0;
}
// A storm at once, or the end of the one that blows (for the host or a solo player; a guest's comes from its host).
export function forceSnowstorm(on) {
  const blown = left > 0 ? span - left : 0;
  if (on) {
    left = HELD;
    span = HELD + blown;
  } else if (left > FALL) {
    left = FALL;
    span = Math.max(blown, RISE) + FALL;
  }
}
// For the campaign: where its clock stands. A held storm is saved as an ordinary one. Nothing before the clock is first
// drawn (a campaign saved before its first tick): written as a wait of 0, a storm began the moment that save was loaded.
export function writeSnowstorm() {
  if (wait < 0) return undefined;
  const rest = Math.min(left, BLOW[1]);
  return [Math.round(wait), Math.round(rest), Math.round(Math.max(rest, Math.min(span, BLOW[1]))), count];
}
// A campaign that brings no clock of its own (an older save, or junk) starts one afresh. So does [0, 0, 0, 0], which
// the first version wrote before the first tick.
export function readSnowstorm(data) {
  [wait, left, span, count, strength] = [-1, 0, 0, 0, 0];
  if (!Array.isArray(data) || data.length !== 4 || !data.every((v) => Number.isInteger(v) && v >= 0)) return;
  const [w, l, s, n] = data;
  if (w > CALM[1] || s > BLOW[1] || l > s || n > 1e9 || !(w || l || n)) return;
  [wait, left, span, count] = [w, l, s, n];
}
// For the wire: only how hard it blows, in hundredths (nothing in ordinary weather).
export const sendSnowstorm = () => Math.round(strength * 100) || undefined;
export function hearSnowstorm(value) {
  strength = Number.isFinite(value) ? Math.max(0, Math.min(1, value / 100)) : 0;
}
