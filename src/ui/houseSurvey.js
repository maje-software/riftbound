// Show one optional house footprint. Only a real, freshly validated player order can place it.
import { player, state } from '../core/state.js';
import { layoutVersion, midX, midY, shortfall, tile } from '../world/earthworks.js';
import { naturalZ } from '../world/elevation.js';
import { blueprints, price } from '../world/plans.js';
import { ctx } from '../render/canvas.js';
import { surfacePath } from '../render/homestead.js';
import { houseSite } from './houseSite.js';
import { toolSight } from './toolSight.js';

let site, sample, built;

export function resetSurvey() {
  site = sample = built = undefined;
}

export function rememberHome(order) {
  built = order.k;
}

export function surveyHome(op) {
  if (!blueprints[op]) return '';
  if (built != null && tile(built)?.base) {
    site = undefined;
    return 'Home built. Visit the resident or add a Town bell nearby.';
  }
  if (shortfall(price(op))) {
    site = sample = undefined;
    return 'Choose a trade before building. A home covers 4 × 4 squares.';
  }
  const moved = sample && Math.hypot(player.x - sample.x, player.y - sample.y) > 12;
  const age = state.time - sample?.time;
  if (!sample || sample.op !== op || age < 0 || sample.version !== layoutVersion || age > (moved ? 0.24 : 1)) {
    sample = { x: player.x, y: player.y, op, time: state.time, version: layoutVersion };
    site = houseSite(op, toolSight());
  }
  if (!site) return 'Find open grass. Stand just south of a clear 4 × 4 plot.';
  if (site.walk) return 'Try one square ' + site.walk + ' to reach the whole plot.';
  return 'Build at ◆ for a furnished home. Other clear plots work too.';
}

export function drawHouseSite(op) {
  if (!site || site.walk || sample?.op !== op || sample.version !== layoutVersion) return;
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#f8cf6aaf';
  ctx.fillStyle = '#efb94620';
  for (const { offset } of blueprints[op]) {
    const k = site.k + offset;
    surfacePath(midX(k), midY(k), 0, 1);
    ctx.fill();
    ctx.stroke();
  }
  ctx.translate(site.x, site.y - naturalZ(site.x, site.y));
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffd26d';
  ctx.strokeStyle = '#23162d';
  ctx.lineWidth = 3;
  ctx.fillRect(-9, -9, 18, 18);
  ctx.strokeRect(-9, -9, 18, 18);
  ctx.fillStyle = '#321934';
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();
}
