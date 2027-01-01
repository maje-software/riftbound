// The campaign card follows a nearby lantern memory, including remapped actions and the current cast window.
import './patrol.css';
import { compass, setText as write } from './html.js';
import { hasPatrolCompanion } from '../player/patrolCombat.js';
import { localSlot, player, state, skills } from '../core/state.js';
import { patrolTask, watchTarget } from '../quests/patrol.js';
import { patrolId } from '../quests/book/patrol.js';
import { questById } from '../quests/journey.js';
import { signalCart } from '../world/emberwatch.js';
import { closeEnough } from '../combat/altitude.js';
import { prettyKey } from './bindings.js';
import { emblem } from './medallions.js';
import { skillCard } from './spellbook.js';
import { classOf } from '../player/origins.js';
import { deepFreezeRadius } from '../player/abilities/mage.js';
import { castCost } from '../player/spells.js';
import { personById } from '../quests/people.js';

const panel = document.getElementById('quest');
const title = panel.querySelector('.kicker');
const hud = document.getElementById('hud');
const move = document.createElement('div');
move.id = 'watchMove';
move.hidden = true;
move.innerHTML = '<i></i><b><span></span><span></span></b><small></small>';
const [icon, heading, detail] = move.children;
const [direction, name] = heading.children;
panel.querySelector('#qdesc').after(move);
let stamp = '';
const mobile = () => matchMedia('(max-width:700px)').matches;
const companion = (p) => p.companion ?? hasPatrolCompanion(p.job, localSlot.id);
const interact = (label) => ({ label });
const firstCastWindow = (p) => p?.step === 1 && ((p.job === 'warrior' && !p.parried) || p.job === 'mage');
function guide(p, at, q) {
  if (at.step === 4) return [q.discovery, interact('Report to Hale')];
  if (!p)
    return [
      at.step === 0 ? 'Find the red feather east of the fire.' : 'Resume at the cart with the red feather.',
      interact(at.step === 0 ? 'Inspect the lantern' : 'Relight the lantern'),
    ];
  if (p.step === 3) return ['Pick up ' + q.token + ' from the light.', interact('Recover')];
  const first = p.step === 1;
  const left = Math.max(0, p.until - state.time);
  const s = left.toFixed(1) + 's';
  switch (p.job) {
    case 'warrior':
      if (first && !p.parried && !closeEnough(player, p.actor, 98))
        return ['Move into the hammer ring before the strike.', 'Approach the raider', 'Impact · ' + s];
      if (first && !p.parried && player.parryUntil > p.until)
        return ['Stay in the ring until you hear the clash.', 'Guard raised', 'Impact · ' + s];
      if (first && p.parried && player.riposteUntil <= state.time)
        return ['Your counter was spent. Wait for the next blow.', 'Regroup'];
      if (first && p.parried) return ['Strike the raider before the opening closes.', 0, 'Riposte · ' + s];
      if (first)
        return [
          left > 2 ? 'Stand in the ring. Guard in the last 2s.' : 'Guard now, then Cleave at the hammer.',
          3,
          'Impact · ' + s,
        ];
      return p.bannerUntil > state.time
        ? ['Stay in the rally circle until the soldier arrives.', 'Hold the line']
        : ['Enter the rally circle and plant your banner.', 2];
    case 'mage':
      if (!first) return ['Aim at the frozen kiln. Wait for the impact.', 2];
      if (
        !closeEnough(player, p.actor, deepFreezeRadius(skills[1].talents) + p.actor.r / 2, 'area') &&
        !closeEnough(player, p.goal, 68, 'area')
      )
        return ['Move beside the kiln and wait for the spark.', 'Approach the kiln', 'Spark fades · ' + s];
      return [
        closeEnough(p.actor, p.goal, 68, 'area')
          ? 'Freeze now, beside the kiln!'
          : 'Wait by the kiln. Freeze as the spark enters the ring.',
        1,
        'Spark fades · ' + s,
      ];
    case 'ranger':
      if (first) return ['Follow the pawprints to the last track.', interact('Read the prints')];
      if (!companion(p)) return ['Call a wolf to follow the scent.', 2, 'Trail fades · ' + s];
      if (p.marked) return ['Keep your wolf close as it catches the courier.', 'Wolf in pursuit'];
      return ['Shoot the courier to mark it for your wolf.', 0, 'Trail fades · ' + s];
    case 'necromancer':
      if (first) return ['Gather two of your skeletons at the helmets.', 2];
      if (!companion(p)) return ['Summon the watch again to break the iron.', 2];
      return p.marked
        ? ['Stay near the lock until the dead break it.', 'Skeletons closing in']
        : ['Aim at the iron lock to direct your skeletons.', 0];
    case 'hemomancer':
      if (first && p.actor.shell > 0 && p.actor.shellEnd > state.time)
        return ['Keep close. The shield will take the pulse.', 'Fen is protected', 'Pulse · ' + s];
      return first
        ? ['Use Smart. Aim at Fen and shield her before the pulse.', 2, 'Pulse · ' + s]
        : ['Aim at Fen and keep healing her with Smart.', 1, 'Fen · ' + Math.floor(p.actor.hp) + ' / ' + (p.assist ? 68 : 80)];
    case 'shadowstalker':
      if (!first)
        return [p.alarm ? 'Intercept the runner. Cut the cord up close.' : 'Stand at the bell post and sever the cord.', 2];
      return player.stealthUntil > state.time
        ? [
            'Reach the bell before the smoke lifts.',
            interact('Steal the clapper'),
            'Hidden · ' + (player.stealthUntil - state.time).toFixed(1) + 's',
          ]
        : ['Hide before the beams cross. Take the clapper.', 1];
  }
}

export function lanternLead() {
  const at = patrolTask();
  if (!at || player.flightTest || player.voyage || state.dead || state.downed) return;
  const cart = signalCart();
  if (!cart || Math.hypot(player.x - cart.x, player.y - cart.y) > 800) return;
  return questById(patrolId(player.classId));
}
export function lanternTarget() {
  const at = patrolTask();
  return at.step === 4 ? personById('hale') : watchTarget(signalCart());
}
export function paintLantern(q) {
  if (!q) {
    if (!move.hidden) {
      move.hidden = true;
      hud.classList.remove('patrolActive');
      write(title, 'Campaign');
    }
    return;
  }
  const at = patrolTask();
  const p = localSlot.patrol;
  const [text, action, urgent] = guide(p, at, q);
  const spell = typeof action === 'number';
  const use = typeof action === 'object';
  const label = spell ? skillCard(classOf(), action).name : use ? action.label : action;
  const key = use ? 'e' : action === 0 ? 'mouse0' : String(action + 1);
  const code = spell || use ? (mobile() ? (use ? 'E' : action === 0 ? 'Aim' : 'Tap') : prettyKey(key)) + ' · ' : '';
  const wait = spell && state.skillCooldowns[action] > 0 ? Math.ceil(state.skillCooldowns[action]) : 0;
  let status = urgent || '';
  const cost = spell ? castCost(action) : 0;
  if (spell && wait) status += (status ? ' · ' : '') + 'Ready in ' + wait + 's';
  else if (spell && cost > player.energy) status = 'Recover to ' + Math.ceil(cost) + ' Ember';
  else if (spell && !urgent) status = cost > 0 ? Number(cost.toFixed(1)) + ' Ember' : 'Free';
  const pt = lanternTarget();
  const dx = pt.x - player.x,
    dy = pt.y - player.y;
  const distance = Math.hypot(dx, dy);
  const bearing = distance > 70 ? compass(dx, dy) : '';
  if (!urgent && use) status = Math.round(distance / 10) + ' m';
  const id = player.classId + '/' + label + '/' + player.raceId + '/' + bearing;
  if (stamp !== id) {
    stamp = id;
    icon.style.backgroundImage = spell ? emblem(action) : '';
    icon.innerHTML = spell
      ? ''
      : bearing ||
        '<svg width="1em" height="1em" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 0l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/></svg>';
    direction.innerHTML = spell && bearing ? bearing + ' ' : '';
  }
  if (move.hidden) {
    move.hidden = false;
    hud.classList.add('patrolActive');
  }
  write(title, classOf().name + ' · ' + (at.step === 4 ? 'Return' : at.step + 1 + ' / 4') + (p?.assist ? ' · Ally' : ''));
  write(name, code + label);
  write(detail, status);
  const early = firstCastWindow(p) && (wait || cost > player.energy);
  return [q.title, early ? 'Wait for your next chance inside the ring.' : text];
}
