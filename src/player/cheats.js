// Debug keys for testing fights: L takes 8% of a target's max health (to push a boss through its phases), K makes you
// immune to damage. Both run where the player's actions run (the host for guests), so they work online too.
import { addDamageNumber, toast, uiChanged } from '../core/events.js';
import { player, state } from '../core/state.js';
import { canHit, defeatEnemy } from './combat.js';
import { enemies } from '../world/map.js';

const STRIKE_SHARE = 0.08,
  STRIKE_COOLDOWN = 0.3;

// The target: the creature at (x, y) (where the mouse is), else the biggest foe within 900 of you.
function targetAt(x, y) {
  const alive = enemies.filter((e) => e.hp > 0 && canHit(e));
  const under = alive
    .filter((e) => Math.hypot(e.x - x, e.y - y) < (e.r || 18) * 1.5 + 30)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  if (under) return under;
  return alive.filter((e) => Math.hypot(e.x - player.x, e.y - player.y) < 900).sort((a, b) => b.max - a.max)[0];
}
// Exactly 8% of max health: no crits, talents or damage-taken multipliers, so a test always knows what it did.
export function debugStrike(x, y) {
  if (state.dead || !Number.isFinite(x) || !Number.isFinite(y)) return;
  if ((player.debugStrikeAt || -99) + STRIKE_COOLDOWN > state.time) return;
  const t = targetAt(x, y);
  if (!t) return toast('DEBUG · NO TARGET');
  player.debugStrikeAt = state.time;
  const dealt = Math.min(t.hp, (t.max || t.hp) * STRIKE_SHARE);
  t.hp -= dealt;
  t.hit = 0.16;
  if (t.ai && t.ai.state !== 'combat') t.ai.state = 'combat';
  addDamageNumber({
    x: t.x,
    y: t.y - (t.r || 18) - 5,
    text: `${Math.round(dealt)} (${Math.round(STRIKE_SHARE * 100)}%)`,
    life: 0.8,
    max: 0.8,
    vy: -42,
    flash: 0.12,
    color: '#ff9cf0',
  });
  if (t.hp <= 0) defeatEnemy(t);
}
export function toggleGodMode() {
  player.godMode = !player.godMode;
  toast(player.godMode ? 'DEBUG · IMMUNE TO DAMAGE · K' : 'DEBUG · DAMAGE BACK ON');
  uiChanged('bag');
}
