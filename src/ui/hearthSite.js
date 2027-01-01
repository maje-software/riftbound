// Local suggestions for the optional Hearth lesson. Always resolve the actual tool order again before use.
import { segmentHitsCircle } from '../core/math.js';
import { player, slots } from '../core/state.js';
import { canWork, orderAt, preview, prospect } from '../player/build.js';
import { around } from '../world/breakables.js';
import { nearbyRocks } from '../world/collision.js';
import { dawnWard, insideWard, separation } from '../world/dawnGate.js';
import { keyAt, midX, midY, ROW, shortfall, TILE, tile } from '../world/earthworks.js';
import { cottages, signalCart, stakes } from '../world/emberwatch.js';
import { traders } from '../world/map.js';
import { price, reach } from '../world/plans.js';
import { practiceKnight } from '../world/practice.js';

// Some training props move away from player-built plots. Leave the original lesson sites and run-ups intact.
function reserved(ward, cart, knight, point) {
  const { x, y } = point;
  const near = (o, radius) => o && separation(o, point) < radius;
  if (near(ward.fire, 185) || near(cart, 88) || near(knight, 74)) return true;
  if (ward.lanterns.some((o) => near(o, 190)) || stakes.some((o) => near(o, 50))) return true;
  if (cottages.some((c) => Math.abs(c.x - x) < c.w / 2 + 35 && y > c.y - c.h - 36 && y < c.y + 48)) return true;
  // The hanging sign extends well above the wagon's protected footprint.
  if (traders.some((o) => Math.abs(o.x - x) <= 88 && y >= o.y - 140 && y <= o.y + 50)) return true;
  return slots.some(({ avatar, patrol }) => {
    if (near(avatar, 58)) return true;
    if (!patrol) return false;
    // A guest sees the patrol actor and goal but not the host's private lane.
    const end = patrol.lane?.end || patrol.goal;
    return (
      near(patrol.actor, 72) ||
      patrol.lamps?.some((o) => near(o, 60)) ||
      (cart && end && segmentHitsCircle(cart.x, cart.y, end.x, end.y, x, y, 76))
    );
  });
}

function legal(target) {
  const { op, x, y, k, rock, site } = target;
  const order = orderAt(op, x, y);
  if (order.op !== op || order.k !== k || order.rock !== rock || order.site !== site) return false;
  return !preview(order).error;
}

// Coordinates are in pickPlot's unprojected space. Depth counts total natural layers, not clicks remaining.
export function hearthSite(op, previous, visible) {
  const ward = dawnWard('ember');
  if (!ward || !insideWard(ward, player) || !canWork()) return;
  if (op !== 'pick' && op !== 'axe' && op !== 'fire') return;
  if (op === 'fire' && shortfall(price(op))) return;
  // Keep an active dig until the chosen layer. Never dig through a spent seam or reopen a refilled pit.
  if (op === 'pick' && previous?.op === op && previous.k != null && insideWard(ward, previous, -65)) {
    const c = tile(previous.k);
    if (c?.depth && c.depth === -c.level && c.depth < previous.depth && legal(previous)) return previous;
  }
  const choices = [];
  function offer(target, priority, base = target) {
    const distance = separation(player, base);
    if (distance > reach || !insideWard(ward, base, -65)) return;
    const same = previous?.op === op && previous.k === target.k && previous.site === target.site && previous.rock === target.rock;
    choices.push({ target, priority: same ? -1 : priority, distance });
  }
  const cart = signalCart();
  const knight = practiceKnight();
  if (op === 'axe') {
    around(player.x, player.y, reach, (o) => {
      if (!o.tree || !o.hp || o.retired || o.burn) return;
      offer({ op, site: o.id, x: o.x, y: o.y - 56 * o.tree.scale }, 0, o);
    });
  } else {
    if (op === 'pick') {
      nearbyRocks(player.x, player.y, reach, (o) => {
        offer({ op, rock: o.rockId, x: o.x, y: o.y, ore: 'iron' }, 2);
      });
    }
    const center = keyAt(player.x, player.y);
    const radius = Math.ceil(reach / TILE);
    const oldDig = previous?.op === 'pick' ? (previous.k ?? keyAt(previous.x, previous.y)) : undefined;
    for (let j = -radius; j <= radius; j++) {
      for (let i = -radius; i <= radius; i++) {
        const k = center + j * ROW + i;
        const c = tile(k);
        if (c?.base || c?.prop || c?.roof || c?.tunnel || c?.level || c?.depth) continue;
        const target = { op, x: midX(k), y: midY(k), k };
        if (op === 'fire') {
          if (k !== oldDig) offer(target, 0);
          continue;
        }
        const vein = prospect(k);
        if (vein) offer({ ...target, depth: vein.depth, ore: vein.type }, vein.type === 'iron' ? vein.depth - 3 : 3);
        else offer({ ...target, depth: 2 }, 4);
      }
    }
  }
  // Only check landmarks and collisions until the best usable marker has been found.
  choices.sort((a, b) => a.priority - b.priority || a.distance - b.distance);
  let fallback;
  for (const { target } of choices) {
    const shown = visible(target.x, target.y);
    if (!shown && fallback) continue;
    if (target.k != null && reserved(ward, cart, knight, target)) continue;
    if (!legal(target)) continue;
    if (shown) return target;
    fallback ??= target;
  }
  return fallback;
}
