// A first shared project in Emberwatch. Survey and explain real work without advancing a quest or editing terrain.
import './hearthLesson.css';
import { player, state, localSlot } from '../core/state.js';
import { progress } from '../core/record.js';
import { queueAction } from '../core/actions.js';
import { missed } from '../player/firstFlight.js';
import { dawnWard, insideWard } from '../world/dawnGate.js';
import { homePoint } from '../world/waypoints.js';
import { stores, closestPiece, tile, layoutVersion, HEARTH_RANGE } from '../world/earthworks.js';
import { price, reach, plans } from '../world/plans.js';
import { naturalZ } from '../world/elevation.js';
import { ctx } from '../render/canvas.js';
import { toolSight, toolScreen as screen } from './toolSight.js';
import { prettyKey } from './bindings.js';
import { hearthSite } from './hearthSite.js';

let card, hud, title, action, details, step, level, skip;
let goal, target, pit, shown, lastCheck, revision, lastOp, owner;
const cost = price('fire');

export function setupHearth(parent, choose, leave) {
  hud = parent;
  card = document.createElement('aside');
  card.id = 'hearthLesson';
  card.hidden = true;
  card.setAttribute('aria-label', 'Optional Hearth project');
  card.innerHTML =
    '<header><b></b><small></small><button type="button" class="skip">Skip</button></header>' +
    '<p aria-live="polite"></p><footer><button type="button" class="next"></button><button type="button" class="restore">Level the pit</button></footer>';
  title = card.querySelector('b');
  details = card.querySelector('small');
  step = card.querySelector('p');
  action = card.querySelector('.next');
  level = card.querySelector('.restore');
  skip = card.querySelector('.skip');
  hud.append(card);
  function dismiss() {
    queueAction({ type: 'firstFlight', op: 'skip', lesson: 'hearth' });
    skip.blur();
  }
  skip.onclick = dismiss;
  level.onclick = () => choose('rake');
  action.onclick = () => {
    if (goal === 'camp') {
      dismiss();
      leave();
    } else choose(goal);
    action.blur();
  };
}

export function hearthAvailable() {
  const f = progress().firstFlight;
  if (!f || f.camp !== 'ember' || f.left || f.hidden || missed(f, 'hearth') || !progress().story?.done?.ember2) return false;
  const ward = dawnWard('ember');
  return ward && insideWard(ward, player) && !homePoint() && !closestPiece(player, 'flag', reach);
}

export function closeHearth() {
  if (!card || card.hidden) return;
  card.hidden = true;
  hud.classList.remove('tending');
  target = lastOp = undefined;
}

function survey(op) {
  const clear = toolSight();
  const site =
    op === 'rake'
      ? pit
      : op === 'fire'
        ? hearthSite('fire', target?.op === op ? target : pit, clear)
        : hearthSite(op, target, clear);
  shown = site && clear(site.x, site.y);
  return site;
}
function moveCloser(site) {
  const dx = site.x - player.x,
    dy = site.y - player.y;
  const [, v] = screen(site.x, site.y);
  const vertical = (v > innerHeight / 2 + 15 && dy > 0) || (v < innerHeight / 2 - 55 && dy < 0);
  const dir = !vertical && Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'west' : 'east') : dy < 0 ? 'north' : 'south';
  return 'Walk ' + dir + (site.prop === 'fire' ? ' to warm up by the Hearth.' : ' to bring ◆ into view.');
}

function explain(op, selected, fire) {
  if (fire)
    return goal === 'camp' ? 'Stay close to heal between fights. Add a banner and workbench for fast travel.' : moveCloser(fire);
  const touch = innerWidth <= 700;
  const button = prettyKey('mouse0') === 'LMB' ? 'left mouse' : prettyKey('mouse0');
  const hold = touch ? 'Hold on ◆' : 'Hold ' + button + ' on ◆';
  if (op === 'rake' && shown) return hold + ' to fill the pit. Each layer costs 1 Earth.';
  if (selected !== op) {
    if (op === 'pick') return 'Mine stone for a healing fire. Timber and stone come from shared stores.';
    if (op === 'axe') return 'Gather timber for a healing fire. One tree is enough.';
    return 'Ready to build. Pick a clear square on the grass. No floor needed.';
  }
  if (!target)
    return op === 'axe' ? 'Walk toward a tree. Hold on its trunk.' : 'Move onto open grass away from camp and buildings.';
  if (!shown) return moveCloser(target);
  if (op === 'axe') return hold + ' until the tree falls.';
  if (op === 'fire') return (touch ? 'Tap ◆' : 'Use ' + button + ' on ◆') + ' to light a fire. Any clear square works.';
  if (target.rock != null) return hold + ' to break the boulder for stone and iron. Ore trains Mining.';
  const depth = Math.max(0, -(tile(target.k)?.level || 0));
  const ore = target.ore === 'iron' ? 'Iron' : target.ore === 'crystal' ? 'Crystal' : 'Stone';
  return (
    `${hold} to dig. ${ore} · ${depth}/${target.depth} layers. ` + (target.ore ? 'Ore trains Mining.' : 'Stone starts at 2.')
  );
}

function text(node, value) {
  if (node.textContent !== value) node.textContent = value;
}
export function updateHearth(selected, section) {
  if (owner !== localSlot) {
    owner = localSlot;
    pit = target = lastOp = undefined;
  }
  if (!hearthAvailable() || (section !== 'Terrain' && section !== 'Shelter') || selected === 'flag') {
    closeHearth();
    return false;
  }
  if (card.hidden) {
    card.hidden = false;
    hud.classList.add('tending');
  }
  const fire = closestPiece(player, 'fire', reach + 20);
  const dug = pit && tile(pit.k);
  if (pit && (!(dug?.level < 0) || dug.prop || dug.base || Math.hypot(player.x - pit.x, player.y - pit.y) > reach))
    pit = undefined;
  const warm = fire && Math.hypot(player.x - fire.x, player.y - fire.y) < HEARTH_RANGE;
  const finishing = dug && selected === 'pick' && pit && dug.depth < pit.depth && dug.level === -dug.depth;
  goal = fire
    ? warm
      ? 'camp'
      : 'warm'
    : stores.wood < cost.wood
      ? 'axe'
      : stores.stone < cost.stone || finishing
        ? 'pick'
        : 'fire';
  const restore = pit && !fire && stores.soil > 0 && goal === 'fire';
  const op = restore && selected === 'rake' ? 'rake' : goal;
  text(title, fire ? (warm ? 'By the fire' : 'Find warmth') : 'First Hearth');
  text(
    details,
    fire
      ? 'Shared fire'
      : Math.min(stores.wood, cost.wood) +
          '/' +
          cost.wood +
          ' timber · ' +
          Math.min(stores.stone, cost.stone) +
          '/' +
          cost.stone +
          ' stone',
  );
  text(
    action,
    warm
      ? 'Back to combat'
      : goal === 'fire'
        ? restore
          ? 'Hearth'
          : 'Shelter → Hearth'
        : 'Terrain → ' + (plans[goal]?.[0] || ''),
  );
  action.hidden = goal === selected || goal === 'warm';
  level.hidden = !restore || op === 'rake';
  skip.hidden = !!warm;
  if (fire) {
    target = fire;
    shown = true;
  } else if (lastOp !== op || revision !== layoutVersion || state.time < lastCheck || state.time >= lastCheck + 0.3) {
    target = survey(op);
    revision = layoutVersion;
    lastCheck = state.time;
  }
  lastOp = op;
  text(step, explain(op, selected, fire));
  return true;
}

// A held input in the lesson should stop on the ore. A fresh press can always dig deeper.
export function finishStroke(a, work, held) {
  if (!card || card.hidden || work.error) return false;
  if (a.op === 'fire') return true;
  if (a.op === 'rake' && a.k === pit?.k && work.delta?.level === 0) return true;
  if (a.op !== 'pick' || a.k == null) return false;
  if (a.k === target?.k && target.op === 'pick') held.seam ??= target;
  if (!held.seam) return false;
  pit = held.seam;
  return work.delta?.level <= -pit.depth;
}

// Pointing at the just-completed cell should not report a failure or urge another dig.
export function hearthFeedback(a) {
  if (!card || card.hidden || a.k == null) return;
  const cell = tile(a.k);
  if (a.op === 'fire' && cell?.prop === 'fire') return 'Hearth · Stand nearby to heal';
  if (a.k === pit?.k && a.op === 'pick' && cell?.depth >= pit.depth) return 'Dug · Level to fill the pit';
}
// Return only the actual visible tool aim, independent of the excavated surface.
export function hearthMark(selected) {
  if (!card || card.hidden || !target || !shown || (lastOp !== selected && goal !== 'warm')) return;
  return { x: target.x, y: target.y - naturalZ(target.x, target.y) };
}
export function drawHearthMark(selected) {
  const point = hearthMark(selected);
  if (!point) return;
  const { x, y } = point;
  const gold = '#ffda79';
  ctx.save();
  ctx.translate(x, y);
  if (goal === 'warm') {
    ctx.beginPath();
    ctx.ellipse(0, 7, 32, 16, 0, 0, 2 * Math.PI);
    ctx.lineWidth = 2;
    ctx.strokeStyle = gold;
    ctx.stroke();
    ctx.restore();
    return;
  }
  const r = 22;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      ctx.moveTo(sx * (r - 10), sy * r);
      ctx.lineTo(sx * r, sy * r);
      ctx.lineTo(sx * r, sy * (r - 10));
    }
  ctx.moveTo(0, -10);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 10);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.strokeStyle = '#291322';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#fff4c3';
  ctx.fill();
  ctx.restore();
}
