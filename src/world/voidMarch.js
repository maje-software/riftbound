// The Void March surrounds the Unmaking in the open world. The host surveys the anchors at breach.
import { player, state } from '../core/state.js';
import { progress } from '../core/record.js';
import { isBreached } from './breach.js';
import { helix, gap } from './helix.js';
import { vortex } from './vortex.js';

export const anchors = ['Hunger', 'Silence', 'Memory'];
export const inMarch = () => isBreached() && vortex.ready && gap(vortex, player) < 2150;
export const claimed = (i) => !!(progress().voidSeals & (1 << i));
export const exposed = (p) => p.until > state.time;
export const nearAnchor = () =>
  !inMarch() || player.alt || player.unravelAt ? -1 : helix.voidSites.findIndex((p, i) => !claimed(i) && gap(p, player) < 130);
export function voidHint(i) {
  return exposed(helix.voidSites[i])
    ? 'E · BIND ' + anchors[i].toUpperCase()
    : 'DEFEAT THE WARDEN OF ' + anchors[i].toUpperCase();
}
export function voidMarks() {
  return isBreached()
    ? helix.voidSites.map((p, i) => [
        p.x,
        p.y,
        claimed(i) ? '#80ffdb' : '#e8a5ff',
        5,
        claimed(i) ? '✓' : '◇',
        'Void March · ' + anchors[i],
      ])
    : [];
}
export function voidJourney() {
  if (!inMarch()) return;
  const sites = helix.voidSites,
    left = sites.filter((p, i) => !claimed(i)).sort((a, b) => gap(a, player) - gap(b, player));
  const nearest = left[0];
  let guide = 'Three voices fall silent. The Unmaking still hungers.';
  if (nearest) {
    const i = sites.indexOf(nearest);
    const dir = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][
      (Math.round((Math.atan2(nearest.y - player.y, nearest.x - player.x) * 4) / Math.PI) + 8) % 8
    ];
    guide =
      anchors[i] +
      ' · ' +
      dir +
      ' · ' +
      Math.round(gap(nearest, player) / 10) +
      ' m · ' +
      (exposed(nearest) ? 'Bind the shard before its warden returns.' : 'Slay the warden. Bind its shard with E.');
  }
  return {
    goal: ['Echoes of the Engine', guide],
    zone: ['THE VOID MARCH', sites.length - left.length + ' / ' + sites.length + ' bound · The pit is fatal', true],
  };
}
