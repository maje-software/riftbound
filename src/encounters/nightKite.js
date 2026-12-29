// A voluntary fight at Lark's last lantern. The party shares a kite, each hero earns at most one mantle.
import { burst, fightSfx, toast } from '../core/events.js';
import { eidOf } from '../core/ids.js';
import { asPlayer, player } from '../core/state.js';
import { progress } from '../core/record.js';
import { alivePlayers } from '../core/party.js';
import { clearShapes } from '../combat/shapes.js';
import { makeElite, updateElite } from '../enemies/elites.js';
import { ROSTER } from '../enemies/roster.js';
import { grantPattern } from '../items/gear.js';
import { killXp } from '../player/progress.js';
import { dawnWard, insideWard, separation } from '../world/dawnGate.js';
import { campaignHome } from '../world/homelands.js';
import { setSupport } from '../world/elevation.js';
import { enemies } from '../world/map.js';
import { encounterActive, fightBusyToast } from './rules.js';

const kite = { home: '', x: 0, y: 0 };
const title = () => ROSTER.nightKite.name;
const owns = (e) => e.type === 'nightKite';
export const nightKiteNear = (a) => !!kite.home && separation(kite, a) < 720 && insideWard(dawnWard(kite.home), a);
const joins = (s) => nightKiteNear(s.avatar);
const post = () => dawnWard(campaignHome())?.lanterns[2];
function hint() {
  const f = progress().firstFlight;
  if (
    kite.home ||
    !f ||
    f.left ||
    f.feathers !== 3 ||
    f.victory ||
    player.fallT ||
    player.alt ||
    !post() ||
    separation(player, post()) > 95
  )
    return '';
  return 'E · CHALLENGE THE NIGHT KITE · OPTIONAL BOSS';
}
function start() {
  if (!hint()) return;
  if (encounterActive()) return fightBusyToast();
  const p = post();
  Object.assign(kite, { home: campaignHome(), x: p.x, y: p.y });
  const [dx, dy] = p.steps[0];
  const e = makeElite('nightKite', p.x + dx, p.y + dy, { name: title(), boss: true, survivesWipe: false, arrival: 1.2 });
  setSupport(e);
  enemies.push(e);
  fightSfx('void');
  burst(e.x, e.y, '#c781ff', 36);
}
function release(e) {
  clearShapes((s) => s.owner === eidOf(e));
  kite.home = '';
}
function reset() {
  const i = enemies.findIndex(owns);
  if (i >= 0) {
    const e = enemies[i];
    e.hp = 0;
    release(e);
    enemies.splice(i, 1);
  }
  kite.home = '';
}
function kill(e) {
  if (!kite.home) return;
  for (const s of alivePlayers()) {
    if (!joins(s)) continue;
    asPlayer(s, () => {
      const f = progress().firstFlight;
      if (!f || f.victory || f.left || campaignHome() !== kite.home) return;
      f.victory = true;
      grantPattern(
        {
          name: 'Mantle of the Night Kite',
          equipSlot: 'cloak',
          icon: '◈',
          stats: { vitality: 7, crit: 2 },
          lore: 'Every midnight feather has a thin seam of gold.',
        },
        'Rare',
      );
      killXp(e, 34);
      toast('THE NIGHT KITE FALLS · RARE MANTLE IN YOUR BAG');
    });
  }
  fightSfx('victory');
  burst(e.x, e.y, '#ffcf70', 48);
  release(e);
}
export const nightKiteFight = {
  id: 'nightKite',
  state: kite,
  owns,
  joins,
  start,
  hint,
  kill,
  reset,
  busy: () => !!kite.home,
  update() {
    if (kite.home && !alivePlayers().some(joins)) reset();
  },
  updateMob(e, dt) {
    if (e.arrival > 0) {
      e.arrival -= dt;
      return;
    }
    updateElite(e, dt);
  },
  bar() {
    if (!nightKiteNear(player)) return null;
    const e = enemies.find(owns);
    if (!e || e.hp <= 0) return null;
    const share = e.hp / e.max;
    return { title: title(), share, angry: share < 0.35, status: Math.ceil(e.hp) + ' / ' + e.max };
  },
};
