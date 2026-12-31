// Local-only locator for busy fights. The crest rides the same pose and elevation transform as the hero.
import { player, state, curSlot, localSlot, enemyShots, projectiles } from '../core/state.js';
import { helix, aboard } from '../world/helix.js';
import { shapes } from '../combat/shapes.js';
import { ctx as g, zoom } from './canvas.js';
import { frameEnemies } from './frameEnemies.js';
import { light } from './gradients.js';

const wings = new Path2D('M-15 -7L-5 -4L0 1L5 -4L15 -7L9 2L0 9L-9 2Z');
const gem = new Path2D('M0 -12L5 -6L0 0L-5 -6Z');
const foot = new Path2D('M-23 13L-37 6L-40 11L-34 17ZM23 13L37 6L40 11L34 17Z');

function crowded() {
  if (helix.mode === 'battle' && aboard(player)) return true;
  const x = player.x,
    y = player.y;
  for (const s of shapes) {
    if (s.age >= 0 && Math.abs(x - s.x) < 660 && Math.abs(y - s.y) < 660) return true;
  }
  let nearby = 0;
  for (const e of frameEnemies()) {
    if (e.hp <= 0 || e.friend || e.practice || (!e.aggro && !e.boss)) continue;
    if (Math.abs(e.x - x) > 580 || Math.abs(e.y - y) > 580) continue;
    if (e.boss || ++nearby >= 3) return true;
  }
  for (const list of [enemyShots, projectiles]) {
    if (list.length + nearby < 3) continue;
    for (const p of list) if (Math.abs(x - p.x) < 360 && Math.abs(y - p.y) < 360 && ++nearby >= 3) return true;
  }
  return false;
}

let last = -Infinity,
  owner;
export function combatFocus() {
  if (curSlot !== localSlot || player.hp <= 0 || state.dead || state.downed || player.dive || player.fallT || player.rising)
    return 0;
  const t = state.time;
  if (owner !== player || t < last) last = -Infinity;
  owner = player;
  if (crowded()) last = t;
  return Math.max(0, Math.min(1, (0.75 - (t - last)) / 0.3));
}

function inlay(path, c) {
  g.lineJoin = 'round';
  g.lineWidth = 4.5;
  g.strokeStyle = '#090c21';
  g.stroke(path);
  g.fillStyle = c;
  g.fill(path);
  g.strokeStyle = '#ffffdb';
  g.lineWidth = 1.2;
  g.stroke(path);
}

export function separation(strength) {
  g.save();
  g.globalAlpha *= strength;
  light(g, 0, -13, 66, '#090922be', 1, 0.35);
  light(g, 0, -14, 48, '#30ffce70', 1, 0.35);
  if (!player.mount && !player.alt) inlay(foot, '#47f9df');
  g.restore();
}

export function crest(strength) {
  g.save();
  g.globalAlpha *= strength;
  const scale = Math.max(1, Math.min(1.55, 0.91 / zoom));
  g.translate(0, -58 - scale * 11 + 2 * Math.sin(state.time * 4));
  g.scale(scale, scale);
  light(g, 0, 0, 26, '#33ffea85');
  inlay(wings, '#21e6d1');
  inlay(gem, '#ffc552');
  g.fillStyle = '#fffbe1';
  g.fillRect(-1, -8, 2, 5);
  g.restore();
}
