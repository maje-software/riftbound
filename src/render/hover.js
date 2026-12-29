// The plate under the mouse: name, level and health of whatever creature you point at (every enemy, boss, cow and beast alike).
import { markOf } from '../quests/talk.js';
import { personById } from '../quests/people.js';
import { TORCH_REACH, pickedSite, fuse, damp } from '../world/breakables.js';
import { prettyKey } from '../ui/bindings.js';
import { heightOf, canReach, spaceDistance } from '../combat/altitude.js';
import { player, state } from '../core/state.js';
import { clamp, count } from '../core/math.js';
import { isHeavy } from '../player/strike.js';
import { levelOf } from '../enemies/levels.js';
import { frameEnemies } from './frameEnemies.js';
import { cows } from '../world/map.js';
import { pointer, drawnAim, drawReticle } from './pointer.js';
import { canvas, ctx } from './canvas.js';
import { creatureName } from './wildlings.js';

// Nearest living creature whose body is under the mouse (a little generous, so small ones are easy to point at).
export function hovered() {
  if (!drawnAim.known) return null;
  let best = null,
    bestD = Infinity;
  const consider = (e) => {
    if (!(e.hp > 0) || e.hidden || Math.abs(drawnAim.x - e.x) > (e.r || 18) * 1.5 + 10) return;
    const r = e.r || 18,
      d = Math.hypot(drawnAim.x - e.x, drawnAim.planeY - (e.y - heightOf(e) - r * 0.4));
    if (d < r * 1.5 + 10 && d < bestD) [best, bestD] = [e, d];
  };
  for (const e of frameEnemies(drawnAim.x, drawnAim.x)) consider(e);
  for (const c of cows) consider(c);
  return best;
}

// A single final pass for every zone, outside ground warping, camera shake and the vignette.
export function drawHover(building = false) {
  if (!drawnAim.known) return;
  if (building) return drawReticle(null);
  const e = hovered();
  ctx.save();
  const s = canvas.width / innerWidth; // one scale for both directions: setZoom() in render/canvas.js
  ctx.setTransform(s, 0, 0, s, 0, 0);
  if (e) drawPlate(e);
  else {
    focus = null;
    drawSiteLabel();
  }
  drawReticle(e);
  ctx.restore();
}
function anchor(w, h) {
  const right = pointer.x + 18;
  const below = pointer.y + 14;
  return [
    Math.round(Math.max(5, right + w + 6 > innerWidth ? pointer.x - w - 18 : right)),
    Math.round(Math.max(5, below + h + 6 > innerHeight ? pointer.y - h - 14 : below)),
  ];
}
let focus, since;
function drawPlate(e) {
  if (focus !== e) {
    focus = e;
    since = performance.now();
  }
  const boss = !e.rare && e.kind !== 'elite' && isHeavy(e),
    friend = e.friend || cows.includes(e),
    name = e.practice ? 'Practice knight' : cows.includes(e) ? e.name || 'Cow' : creatureName(e),
    rank = e.rare ? 'Rare' : e.kind === 'elite' ? 'Elite' : boss ? 'Boss' : '',
    level = cows.includes(e) ? 0 : levelOf(e),
    tag = [rank, level && 'Lv ' + level].filter(Boolean).join('  ·  '),
    hp = Math.max(0, Math.ceil(e.hp)),
    max = Math.max(1, Math.round(e.max || e.hp)),
    text = e.practice ? Math.round(e.received) + ' damage dealt' : count(hp) + ' / ' + count(max);
  ctx.save();
  ctx.font = '700 13px Barlow, sans-serif';
  const blocked = !canReach(player, e);
  const terrain = blocked ? 'Terrain blocks line of sight' : (spaceDistance(player, e) / 10).toFixed(1) + ' m away';
  const w = Math.max(
      126,
      ctx.measureText(terrain).width + 16,
      ctx.measureText(name).width + (tag ? ctx.measureText(tag).width + 16 : 0) + 20,
    ),
    [x, y] = anchor(w, 57);
  ctx.fillStyle = 'rgba(12,10,18,.86)';
  ctx.strokeStyle = boss ? '#d9a441' : friend ? '#6fae7d' : '#a8574f';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 57, 5);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = 'top';
  ctx.fillStyle = boss ? '#ffd98a' : '#fff0d6';
  ctx.fillText(name, x + 9, y + 6);
  if (tag) {
    ctx.textAlign = 'right';
    ctx.fillStyle = boss ? '#e7b04e' : e.rare ? '#ffdf83' : '#c9b8ff';
    ctx.fillText(tag, x + w - 9, y + 6);
    ctx.textAlign = 'left';
  }
  const giver = friend && e.civic && personById(e.civic);
  ctx.save();
  if (giver && markOf(giver, true)) ctx.globalAlpha *= 1 - 0.75 * clamp((performance.now() - since - 350) / 450, 0, 1);
  ctx.fillStyle = '#2a1d24';
  ctx.fillRect(x + 9, y + 23, w - 18, 11);
  ctx.fillStyle = friend ? '#3f9f5a' : '#b8302b';
  ctx.fillRect(x + 9, y + 23, (w - 18) * clamp(hp / max, 0, 1), 11);
  ctx.font = '700 10px Barlow, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#120c10';
  ctx.strokeText(text, x + w / 2, y + 23.5);
  ctx.fillStyle = '#fff';
  ctx.fillText(text, x + w / 2, y + 23.5);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = blocked ? '#ffaf83' : '#badeda';
  ctx.font = '600 12px Barlow, sans-serif';
  ctx.fillText(terrain, x + w / 2, y + 38);
  ctx.restore();
}

function drawSiteLabel() {
  const o = pickedSite(drawnAim);
  if (!o) return;
  const name = o.powder ? 'Powder keg' : { tree: 'Tree', crate: 'Supply crate', urn: 'Clay urn', cask: 'Oak cask' }[o.kind];
  let verb;
  if (damp(o)) verb = 'Damp  ·  Safe to break';
  else if (o.burn && o.powder)
    verb = 'Blast in ' + Math.max(0, fuse(o) - state.time + o.burn).toFixed(1) + ' s  ·  Douse with frost';
  else if (o.burn) verb = 'Burning';
  else if (!canReach(player, o)) verb = 'Behind cover';
  else if (o.powder) verb = 'Strike to blast and stun nearby foes';
  else if (o.kind === 'urn') verb = 'Attack to smash';
  else if (spaceDistance(o, player) <= TORCH_REACH) verb = 'Attack  ·  ' + prettyKey('i') + ' ignite';
  else verb = 'Attack  ·  Move closer to ignite';
  ctx.save();
  ctx.font = 'bold 12px Barlow, sans-serif';
  ctx.textAlign = 'center';
  const w = Math.max(115, Math.ceil(ctx.measureText(verb).width) + 22);
  const [x, y] = anchor(w, 43);
  ctx.translate(x + w / 2, y + 26);
  ctx.fillStyle = '#110f18e6';
  ctx.strokeStyle = o.burn ? '#ff8b47' : '#bd9461';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -26, w, 43, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = o.burn ? '#ffae5c' : '#ffdf9e';
  ctx.fillText(name, 0, -11);
  ctx.fillStyle = '#fff6db';
  ctx.fillText(verb, 0, 5);
  for (let k = 0; k < o.max; k++) {
    const s = (w - 18) / o.max;
    ctx.fillStyle = k < o.hp ? '#ffba5c' : '#59463a';
    ctx.fillRect(9 - w / 2 + k * s, 10, s - 2, 3);
  }
  ctx.restore();
}
