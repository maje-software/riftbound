// Summoned minions (the necromancer's dead, the ranger's wolf): following, choosing a target, attacking. Run by the host.
import { canReach, groundPoint, spaceDistance } from '../combat/altitude.js';
import { burst } from '../core/events.js';
import { asPlayer, curSlot, minions, player, slotById } from '../core/state.js';
import { canHit } from './combat.js';
import { foesNear, strike } from './strike.js';
import { talentGives } from './talents.js';
import { collides, moveEntity, tryMove } from '../world/collision.js';
import { wayTo } from '../world/rivers.js';

let nextMinionId = 1;
const KINDS = {
  skeleton: { speed: 175, every: 0.85, r: 11 },
  wraith: { speed: 260, every: 0.5, r: 13 },
  wolf: { speed: 250, every: 0.7, r: 14 }, // the ranger's
};
// Scatter around the selected floor, reducing the offset when a wall, rail or river blocks it.
// Recalls use the same rule, so a wolf never drops through the deck when its owner changes maps.
function placeNear(m, x, y, dx, dy) {
  let at = groundPoint(x, y, player);
  if (collides(x, y, m.r, at.surfaceId)) at = groundPoint(player.x, player.y, player);
  Object.assign(m, at);
  for (const step of [1, 0.5, 0.25]) if (!tryMove(m, at.x + dx * step, at.y + dy * step)) break;
}
// Adds minions for the current player; the oldest crumble when there are more than `cap`.
export function summon(kind, n, life, damage, cap, x = player.x, y = player.y) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + nextMinionId;
    const m = {
      id: nextMinionId++,
      pid: curSlot.id,
      kind,
      r: KINDS[kind].r,
      life,
      damage,
      hitIn: 0.4,
      face: player.face,
      swing: 0,
      walk: 0,
    };
    placeNear(m, x, y, Math.cos(a) * 42, Math.sin(a) * 34);
    minions.push(m);
    burst(m.x, m.y, '#7be9a6', 7);
  }
  const mine = minions.filter((m) => m.pid === curSlot.id && m.kind === kind);
  for (const m of mine.slice(0, Math.max(0, mine.length - cap))) m.life = 0;
}
// What the player is fighting comes first (the last Soulbolt target), then foes near the minion.
function targetFor(m) {
  const focus = curSlot.minionFocus;
  if (focus && canHit(focus) && spaceDistance(focus, player) < 560 && canReach(m, focus)) return focus;
  return foesNear(m.x, m.y, 330, false, m, 'spell').find((t) => spaceDistance(t, player) < 460) || null;
}
export function updateMinions(dt) {
  for (const m of minions) {
    m.life -= dt;
    const slot = slotById(m.pid);
    if (!slot || slot.sim.dead) m.life = 0;
    if (m.life <= 0) continue;
    asPlayer(slot, () => {
      const kind = KINDS[m.kind],
        home = m.id * 2.39996;
      if (m.hunt > 0) m.hunt = Math.max(0, m.hunt - dt);
      m.hitIn = Math.max(0, m.hitIn - dt);
      m.swing = Math.max(0, m.swing - dt);
      if (spaceDistance(m, player) > 900) placeNear(m, player.x, player.y, Math.cos(home) * 45, Math.sin(home) * 45);
      const t = targetFor(m),
        goal = wayTo(m, t || { x: player.x + Math.cos(home) * 62, y: player.y + Math.sin(home) * 48 }),
        gx = goal.x,
        gy = goal.y,
        planar = Math.hypot(gx - m.x, gy - m.y) || 1,
        d = goal === t ? spaceDistance(m, t) : planar,
        stop = goal === t ? (t.r || 18) + m.r + 6 : 10;
      if (d > stop + 0.5) {
        const step = Math.min(planar, d - stop, kind.speed * dt * (m.hunt > 0 ? 1.5 : 1));
        moveEntity(m, ((gx - m.x) / planar) * step, ((gy - m.y) / planar) * step);
        m.walk += step * 0.12;
        m.face = Math.atan2(gy - m.y, gx - m.x);
      } else if (goal === t && t && m.hitIn <= 0 && canReach(m, t, 'melee')) {
        m.hitIn = kind.every / (m.hunt > 0 ? 1.5 : 1);
        m.swing = 0.22;
        strike(t, m.damage * (1 + talentGives('minion', slotById(m.pid)?.avatar || player) / 100), 2, 'pet');
      }
    });
  }
  for (let i = minions.length - 1; i >= 0; i--)
    if (minions[i].life <= 0) {
      burst(minions[i].x, minions[i].y, '#5d8f78', 5);
      minions.splice(i, 1);
    }
}
