// What you do on the other layers: going in and out of caves, mining, wind rings, talking to Aeris. (Written as an entry
// of encounters/fights.js, so hints, the E key, minimap and online sync work by themselves.)
import { upper } from './spans.js';
import { clearControls } from '../core/actions.js';
import { followPlayer } from '../core/camera.js';
import { DEEP } from '../core/constants.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { alivePlayers } from '../core/party.js';
import { asPlayer, curSlot, localSlot, player } from '../core/state.js';
import { encounterActive, fightBusyToast } from '../encounters/rules.js';
import { grantCurrency } from '../items/loot.js';
import { airborne } from '../player/flight.js';
import { gainXp, progress } from '../player/progress.js';
import { didService } from '../player/service.js';
import { halls, mouths, veins } from './caves.js';
import { groundY, layerOf, onGround } from './layers.js';
import { signalHint, playSignal, trackSignals } from './resonance.js';
import { aeris, windRings } from './sky.js';
import { didDeed } from '../quests/journey.js';

const REGROWS = 240;
export const exploring = { mined: {} }; // vein id -> seconds until it has grown back
const near = (o, r, y = player.y) => Math.hypot(o.x - player.x, o.y - y) < r;
const mouthHere = () =>
  layerOf(player.y) === 'sky' || airborne() || upper(player.surfaceId)
    ? null
    : mouths.find((m) => near(m, layerOf(player.y) === 'deep' ? 70 : 85, groundY(player.y)));
const veinHere = () => veins.find((v) => near(v, 62) && !exploring.mined[v.id]);

function useMouth(m) {
  if (encounterActive()) return fightBusyToast();
  const down = onGround(player);
  player.x = m.x;
  player.y = m.y + (down ? DEEP + 40 : 60);
  player.tp = (player.tp || 0) + 1;
  player.dash = 0;
  player.inv = Math.max(player.inv, 1.5);
  clearControls();
  if (curSlot === localSlot) followPlayer();
  gameSfx('void');
  toast(down ? 'THE UNDERROADS · ' + m.name.toUpperCase() : 'BACK IN THE DAYLIGHT');
  const p = progress();
  if (down && !(p.depths ??= []).includes(m.name)) {
    p.depths.push(m.name);
    gainXp(5);
  }
}
function mine(v) {
  exploring.mined[v.id] = REGROWS;
  grantCurrency('frostCrystal', 2);
  grantCurrency('coin', 3);
  gainXp(2);
  progress().mined = (progress().mined || 0) + 1;
  didService('vein');
  didDeed('vein');
  if (halls.some((h) => h.name === 'Salt Cathedral' && Math.hypot(h.x - v.x, h.y - v.y) < h.r + 50)) didDeed('cathedral');
  gameSfx('iceSpike');
  burst(v.x, v.y - 10, '#8fe6ff', 18);
  toast('CRYSTAL VEIN · +11 GOLD');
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
function updateExploring(dt) {
  for (const id in exploring.mined) if ((exploring.mined[id] -= dt) <= 0) delete exploring.mined[id];
  for (const s of alivePlayers()) {
    if (s.avatar.sailUntil || layerOf(s.avatar.y) === 'deep') asPlayer(s, trackSignals);
    if (layerOf(s.avatar.y) === 'sky')
      asPlayer(s, () => {
        const ring = windRings.find((q) => near(q, 70)),
          done = (progress().rings ??= []);
        if (!ring || done.includes(ring.id)) return;
        done.push(ring.id);
        didService('ring');
        didDeed('ring');
        gainXp(1);
        grantCurrency('coin', 1);
      });
  }
}
// The own player's part, also on a guest's machine: rings speed you up.
export function feelWind() {
  if (!airborne() || layerOf(player.y) !== 'sky' || player.boost > 0.9) return;
  if (windRings.some((q) => near(q, 70))) {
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
    if (m) return onGround(player) ? 'E · DESCEND INTO ' + m.name.toUpperCase() : 'E · CLIMB BACK TO THE SURFACE';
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
    return mouths.map((m) => [m.x, m.y, '#caa27a', 2]);
  },
};
