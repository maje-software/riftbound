// The cable road. Every traveller keeps their own restored stations and puzzle positions.
import { closeEnough } from '../combat/altitude.js';
import { burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { player, state } from '../core/state.js';
import { dungeonTeleport } from '../encounters/dungeon.js';
import { makeElite } from '../enemies/elites.js';
import { grantCurrency } from '../items/loot.js';
import { progress } from '../player/progress.js';
import { enemies } from '../world/map.js';
import { lifts, lineHouse, outposts, actions, patrols } from '../world/pilots.js';
import { didDeed, questById, stepOf, story } from './journey.js';

export function deployPatrols() {
  for (const p of patrols) {
    const route = [
      [p.x + p.dx, p.y + p.dy],
      [p.x - p.dx, p.y - p.dy],
      [p.x + p.dy * 0.4, p.y - p.dx * 0.4],
    ];
    enemies.push(makeElite(p.type, p.x, p.y, { quest: 'coast', coaster: true, pilotCamp: p.id, route }));
  }
}
const next = (s) => s.points[s.order[story().on[s.quest]?.pulled || 0]];
const near = (h) => closeEnough(player, h, 76);
const guarded = (c) => enemies.some((e) => e.hp > 0 && e.pilotCamp === c.id);
const flagHere = () => patrols.find((p) => near(p) && !progress().bosses.includes('pennant' + p.id));
const onLine = (i) => actions[i] && progress().bosses.includes(actions[i].id);
const home = () =>
  Number.isInteger(progress().lastLine) && onLine(progress().lastLine)
    ? progress().lastLine
    : actions.findIndex((s) => onLine(s.i));

export function pilotHint() {
  const flag = flagHere();
  if (flag) return guarded(flag) ? 'DEFEAT THE GUARD · ' + flag.name.toUpperCase() : 'E · RECOVER A SIGNAL FLAG';
  if (near(lineHouse)) {
    const i = home();
    return i < 0 ? 'E · CABLE ROAD · TALK TO YARA' : 'E · RIDE TO ' + outposts[i].name.toUpperCase();
  }
  const n = lifts.findIndex(near);
  if (n >= 0) return onLine(n) ? 'E · CABLE TO BELLHAVEN' : 'E · REPAIR THE LINE · SEE ' + actions[n].giver;
  for (const s of actions) {
    const p = s.points.find(near);
    if (!p || onLine(s.i)) continue;
    if (stepOf(questById(s.quest))?.boss !== s.id) return '';
    return (
      'E · ' +
      p.name.toUpperCase() +
      (s.points.length > 1 ? ' · ' + (story().on[s.quest].pulled || 0) + '/' + s.points.length : '')
    );
  }
  return '';
}

export function pilotAction() {
  const flag = flagHere();
  if (flag) {
    if (guarded(flag)) return toast('DEFEAT THE GUARD BEFORE TAKING THE FLAG');
    const p = progress();
    p.bosses.push('pennant' + flag.id);
    const count = patrols.filter((h) => p.bosses.includes('pennant' + h.id)).length;
    grantCurrency('coin', 8);
    burst(flag.x, flag.y, '#ffdc92', 18);
    gameSfx(count === patrols.length ? 'victory' : 'loot');
    if (count === patrols.length) (p.titles ??= []).push('of the Eight Pennants');
    uiChanged('frontRefresh');
    return toast(
      count === patrols.length
        ? 'TITLE EARNED · OF THE EIGHT PENNANTS'
        : 'SIGNAL FLAG ' + count + '/' + patrols.length + ' · +8 GOLD',
    );
  }
  const n = lifts.findIndex(near);
  if (n >= 0 || near(lineHouse)) {
    const i = n >= 0 ? n : home();
    if (i < 0 || !onLine(i)) return toast('ASK ' + (i < 0 ? 'YARA' : actions[i].giver) + ' ABOUT REOPENING THIS LINE');
    if (!state.started || state.dead) return;
    if (enemies.some((e) => e.hp > 0 && e.ai?.state === 'combat' && Math.hypot(e.x - player.x, e.y - player.y) < 595))
      return toast('LOSE YOUR PURSUERS BEFORE RIDING');
    const dest = n >= 0 ? lineHouse : lifts[i];
    progress().lastLine = i;
    burst(player.x, player.y, '#84efff', 14);
    dungeonTeleport(dest.x, dest.y);
    burst(dest.x, dest.y, '#ffdc65', 25);
    gameSfx('horn');
    return toast('CABLE ROAD · ' + dest.name.toUpperCase());
  }
  for (const s of actions) {
    const p = s.points.find(near);
    if (!p || onLine(s.i) || stepOf(questById(s.quest))?.boss !== s.id) continue;
    const a = story().on[s.quest];
    if (next(s) !== p) a.pulled = 0; // from the beginning, for which this may be the right one
    if (next(s) !== p) {
      gameSfx('impact');
      burst(p.x, p.y, '#ed7858', 8);
      return toast(s.retry);
    }
    burst(p.x, p.y - 22, '#ffed89', 18);
    gameSfx(s.id === 'wind' ? 'iceSpike' : 'loot');
    a.pulled = (a.pulled || 0) + 1;
    if (a.pulled < s.order.length) return toast(a.pulled + '/' + s.order.length + ' · NEXT · ' + next(s).name.toUpperCase());
    delete a.pulled;
    progress().lastLine = s.i;
    progress().bosses.push(s.id);
    didDeed(s.id);
    uiChanged('frontRefresh');
    gameSfx('victory');
    return toast(s.success + ' · BLUE WINCH OPEN');
  }
}
