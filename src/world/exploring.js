// What you do on the other layers: going in and out of caves, mining, wind rings, talking to Aeris. (Written as an entry
// of encounters/fights.js, so hints, the E key, minimap and online sync work by themselves.)
import { descents } from './crossings.js';
import { crossingAt } from './chasms.js';
import { upper } from './spans.js';
import { DEEP } from '../core/constants.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { alivePlayers } from '../core/party.js';
import { asPlayer, player, state } from '../core/state.js';
import { inFight, fightBusyToast } from '../encounters/rules.js';
import { grantCurrency } from '../items/loot.js';
import { airborne, backOnFeet } from '../player/flight.js';
import { protect } from '../player/damage.js';
import { dismount } from '../player/mounts.js';
import { DROP_TIME, ROPE_TIME, LAND_TIME, SHAFT_DEPTH, dropDepth, shaftTime } from './air.js';
import { setSupport } from './elevation.js';
import { gainXp, progress } from '../player/progress.js';
import { didService } from '../player/service.js';
import { teleportTo } from '../player/teleport.js';
import { belowMouth, halls, mouths, shaftAtFeet, veins } from './caves.js';
import { groundY, layerOf, onGround } from './layers.js';
import { signalHint, playSignal, trackSignals } from './resonance.js';
import { aeris, windRings } from './sky.js';
import { didDeed } from '../quests/journey.js';

const REGROWS = 240;
export const exploring = { mined: {} }; // vein id -> state.time at which it has grown back
export const grown = (vein) => !(exploring.mined[vein.id] > state.time);
const near = (o, r, y = player.y) => Math.hypot(o.x - player.x, o.y - y) < r;
const mouthHere = () =>
  layerOf(player.y) === 'sky' || airborne() || player.jumpT || upper(player.surfaceId)
    ? null
    : mouths.find((m) => near(m, layerOf(player.y) === 'deep' ? 70 : 85, groundY(player.y))) ||
      (layerOf(player.y) === 'deep' && descents.find((m) => near(m.target, 92, groundY(player.y))));
const veinHere = () => veins.find((v) => near(v, 62) && grown(v));
// The wind rings around the current player: there are 1,700 and this runs in every tick up there. Two may overlap.
const ringsHere = () => windRings.filter((q) => (q.x - player.x) ** 2 + (q.y - player.y) ** 2 < 4900);

function useMouth(m) {
  if (inFight()) return fightBusyToast();
  const down = onGround(player);
  teleportTo(m.x, m.y + (down ? DEEP + 40 : 60));
  gameSfx('void');
  visitMouth(m, down);
}
function visitMouth(m, down) {
  toast(down ? 'THE UNDERROADS · ' + m.name.toUpperCase() : 'BACK IN THE DAYLIGHT');
  const p = progress();
  if (down && !(p.depths ??= []).includes(m.name)) {
    p.depths.push(m.name);
    gainXp(5);
  }
}
// Only the host crosses the rock seam. The surface and its hall are already live in the
// same world. Change the floor under this player, leaving other actors and shots alone.
function descend(m) {
  if (!player.shaftUntil) {
    dismount();
    backOnFeet();
    // The rope catches a guided leap and a free jump onto the braid. The rest
    // of the chasm stays open for a fast unassisted fall.
    if (m.target && near(m.target, 24)) player.ropeRide = m.name;
    player.shaftUntil = state.time + (player.ropeRide ? ROPE_TIME : DROP_TIME);
    player.dash = player.walkBlend = state.rockHop = 0;
    state.moveTarget = null;
    burst(player.x, player.y, '#c1a482', 10);
    gameSfx('dash');
  }
  player.fallT = shaftTime(player, state.time);
  // Make the lower terrain live early enough for a gradual reveal through the rim.
  if (m && dropDepth(player.fallT) >= SHAFT_DEPTH * (player.ropeRide ? 0.05 : 0.5)) {
    Object.assign(player, belowMouth(m, player));
    setSupport(player);
    player.tp = (player.tp || 0) + 1;
    if (!player.ropeRide) visitMouth(m, true);
  }
  if (state.time >= player.shaftUntil) {
    if (player.ropeRide) visitMouth({ name: player.ropeRide }, true);
    backOnFeet();
    player.landT = LAND_TIME;
    protect(1);
    burst(player.x, player.y, '#a5eaf1', 14);
    gameSfx('touchdown');
  }
}
function mine(v) {
  exploring.mined[v.id] = state.time + REGROWS;
  const gold = grantCurrency('frostCrystal', 2) + grantCurrency('coin', 3);
  gainXp(2);
  progress().mined = (progress().mined || 0) + 1;
  didService('vein');
  didDeed('vein');
  if (halls.some((h) => h.name === 'Salt Cathedral' && Math.hypot(h.x - v.x, h.y - v.y) < h.r + 50)) didDeed('cathedral');
  gameSfx('iceSpike');
  burst(v.x, v.y - 10, '#8fe6ff', 18);
  toast(`CRYSTAL VEIN · +${gold} GOLD`);
}
function talkToAeris() {
  const p = progress(),
    rings = (p.rings || []).length;
  if (!p.metAeris) {
    p.metAeris = true;
    gainXp(12);
    grantCurrency('coin', 15);
    toast('AERIS · "THE FIRST BEAR LENT YOU HER BREATH. FLY THROUGH THE RINGS, AND THE WIND WILL KNOW YOU."');
  } else if (rings < windRings.length) toast(`AERIS · "${rings} OF ${windRings.length} RINGS KNOW YOUR NAME."`);
  else toast('AERIS · "THE WHOLE SKY KNOWS YOUR NAME NOW."');
  gameSfx('heal');
}
function updateExploring() {
  for (const id in exploring.mined) if (exploring.mined[id] <= state.time) delete exploring.mined[id];
  for (const s of alivePlayers()) {
    const m = shaftAtFeet(s.avatar);
    if (m || s.avatar.shaftUntil) asPlayer(s, () => descend(m));
    if (s.avatar.sailUntil || layerOf(s.avatar.y) === 'deep') asPlayer(s, trackSignals);
    if (layerOf(s.avatar.y) === 'sky')
      asPlayer(s, () => {
        for (const { id } of ringsHere()) {
          const done = (progress().rings ??= []);
          if (done.includes(id)) continue;
          done.push(id);
          didService('ring');
          didDeed('ring');
          gainXp(1);
          grantCurrency('coin', 1);
        }
      });
  }
}
// The own player's part, also on a guest's machine: rings speed you up.
export function feelWind() {
  if (!airborne() || layerOf(player.y) !== 'sky' || player.boost > 0.9) return;
  if (ringsHere().length) {
    player.boost = 1.3;
    gameSfx('wind');
  }
}
export const exploringFight = {
  id: 'exploring',
  busy: () => false,
  reset() {},
  update: updateExploring,
  state: exploring,
  hint() {
    const m = mouthHere();
    if (m)
      return onGround(player) ? 'JUMP IN  ·  E TO DESCEND BY ' + (m.tint ? 'LIFT' : 'ROPE') : 'E · CLIMB BACK TO THE SURFACE';
    if (onGround(player) && !airborne() && !player.jumpT) {
      const pad = crossingAt(player.x, player.y);
      if (pad?.dive) return 'SPACE  ·  GRAB THE MAGIC ROPE';
      if (pad) return 'SPACE  ·  HOP TO THE NEXT STONE     W / S  ·  CHOOSE DIRECTION';
    }
    if (layerOf(player.y) === 'sky' && near(aeris, 80)) return 'E · SPEAK WITH AERIS';
    return signalHint() || (veinHere() ? 'E · MINE THE CRYSTAL VEIN' : '');
  },
  start() {
    const m = mouthHere();
    if (m) return useMouth(m);
    if (layerOf(player.y) === 'sky' && near(aeris, 80)) return talkToAeris();
    if (signalHint()) return playSignal();
    const v = veinHere();
    if (v) mine(v);
  },
  marks() {
    const here = layerOf(player.y);
    // The realm charts already draw every island and hall. Keep only special
    // destinations so redundant dots don't obscure the contours at low zoom.
    if (here === 'sky') return [];
    if (here === 'deep') return halls.filter((h) => h.kind === 'vault').map((h) => [h.x, h.y, '#ffd36d', 3]);
    return [...mouths, ...descents].map((m) => [m.x, m.y, m.tint || '#8ef3d9', 2, '↓', m.name + ' · Underroads']);
  },
};
