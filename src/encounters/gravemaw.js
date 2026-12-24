// An optional shared climbing fight. A bell hit belongs to the first boots to reach its pedestal.
import { asPlayer, curSlot, state } from '../core/state.js';
import { alivePlayers } from '../core/party.js';
import { gameSfx, toast, shakeAtLeast } from '../core/events.js';
import { shelves } from '../world/shafts.js';

export const tongue = {
  equipSlot: 'trinket',
  icon: '◈',
  name: 'Tongue of the Drowned Bell',
  stats: { vitality: 18, crit: 4, haste: 4 },
  lore: 'The smallest of the city’s bells. It trembles when the earth is still.',
};
export const cellar = 'Millstone Cellar';
const order = [6, 5, 4, 2];
const initial = () => ({
  mode: 'sleep',
  hits: 0,
  woke: 0,
  next: 0,
  target: 0,
  strike: 0,
  rung: 0,
  bell: 0,
  crash: 0,
  hitShelf: 0,
});
export const maw = initial();
const joins = (s) => s.avatar.dive?.name === cellar;
const reset = () => Object.assign(maw, initial());
export const bellLevel = () => order[maw.hits];
export const bellX = (p) => p.side * (p.end - 60);
export const warningTime = 1.28;
function ring(team, id, onVictory) {
  const now = state.time;
  maw.rung = now;
  maw.bell = id;
  if (!maw.hits) {
    maw.mode = 'hunt';
    maw.woke = now;
    for (const s of team) asPlayer(s, () => toast('SOMETHING STIRS BENEATH THE BELLS'));
  }
  maw.hits++;
  maw.target = 0;
  maw.next = now + (maw.hits === 1 ? 2.45 : 0.98);
  for (const s of team)
    asPlayer(s, () => {
      shakeAtLeast(maw.hits === 4 ? 13 : 6);
      gameSfx('impact');
    });
  if (maw.hits !== order.length) return;
  maw.mode = 'broken';
  for (const s of team) asPlayer(s, onVictory);
}
function tick(occupied, onVictory) {
  const team = alivePlayers().filter(joins);
  if (!team.length) {
    if (maw.mode !== 'sleep') reset();
    return;
  }
  if (maw.mode === 'broken' || (maw.mode === 'sleep' && occupied())) return;
  const now = state.time;
  const level = bellLevel();
  for (const { avatar: a } of team) {
    if (a.dive.stand !== level) continue;
    const p = shelves(a.dive)[level];
    if (Math.abs(a.x - a.dive.x - bellX(p)) < 28) return ring(team, level, onVictory);
  }
  if (maw.mode !== 'hunt') return;
  // This is a forced fall on the host's own platform simulation. Jumping
  // clear or ringing a bell before the claws close cancels the hit.
  if (maw.target && now >= maw.strike) {
    maw.crash = now;
    maw.hitShelf = maw.target;
    for (const s of team) {
      const a = s.avatar,
        d = a.dive;
      if (d.stand !== maw.target) continue;
      d.stand = 0;
      d.v = 280;
      d.vx = -Math.sign(a.x - d.x) * 180;
      d.wait = 0;
      d.buffer = false;
      asPlayer(s, () => {
        shakeAtLeast(10);
        gameSfx('impact');
        toast('THE LEDGE SHAKES · STEER TO CATCH YOURSELF');
      });
    }
    maw.target = 0;
    maw.next = now + 1.65;
  }
  if (!maw.target && now >= maw.next) {
    const s = team.find((s) => s.avatar.dive.stand);
    if (!s) return;
    maw.target = s.avatar.dive.stand;
    maw.strike = now + warningTime;
  }
}
// The exploration system supplies shared encounter rules and awards for the current player.
export function cellarEncounter(occupied, onVictory) {
  return {
    id: 'gravemaw',
    state: maw,
    joins,
    reset,
    update: () => tick(occupied, onVictory),
    busy: () => maw.mode === 'hunt',
    loud: () => false,
    bar() {
      if (maw.mode !== 'hunt' || !joins(curSlot)) return null;
      const p = shelves(curSlot.avatar.dive)[bellLevel()];
      const d = curSlot.avatar.dive;
      const vertical = Math.abs(d.depth - p.z) < 52 ? '' : d.depth > p.z ? 'UP ' : 'DOWN ';
      const side = vertical + (p.side > 0 ? 'RIGHT' : 'LEFT');
      return {
        title: 'GRAVEMAW · THE BELL-EATER',
        status:
          maw.target === curSlot.avatar.dive.stand && maw.target
            ? 'CLAW STRIKE · JUMP NOW'
            : 'TOUCH THE GOLDEN BELL · ' + side + ' · ' + (order.length - maw.hits) + ' REMAIN',
        share: (order.length - maw.hits) / (order.length - 1),
        angry: maw.hits >= 3,
      };
    },
  };
}
