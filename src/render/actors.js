// Everything that moves or can be picked up, on any layer: creatures, shots, loot, numbers, players, traders and chests.
import { drawPack } from './heirlooms.js';
import { drawCinderscales } from './cinderscale.js';
import { openLip } from '../world/brinks.js';
import { auraPulses } from '../enemies/auras.js';
import { curseSeal } from './curse.js';
import { drawDrops } from './fieldDrops.js';
import { practiceKnight } from '../world/practice.js';
import { drawTarget } from './practice.js';
import { ship, voyager } from './passage.js';
import { solidSection } from '../world/shafts.js';
import { threatEdges } from './threatEdges.js';
import { incomingShape, shapes } from '../combat/shapes.js';
import { drawDanger, drawShapes } from './shapes.js';
import { drawScenery } from './destruction.js';
import { indexSites } from '../world/siteIndex.js';
import { supplies } from '../world/breakables.js';
import { drawTracks, drawImpacts } from './contact.js';
import { heightOf } from '../combat/altitude.js';
import { surfaces, isDeck, isTrial, inTrialBounds } from '../world/elevation.js';
import { skybreakObjects } from './skybreak.js';
import { drawLocalDepth } from './depth.js';
import { drawSworn, drawBloodMagic } from './crimson.js';
import { glow, wagon } from './landscape.js';
// inView(x, y, pad) says what is on the screen.
import {
  asPlayer,
  bloodArcFx,
  damageNumbers,
  enemyShots,
  localSlot,
  particles,
  pickups,
  player,
  projectiles,
  slots,
  state,
} from '../core/state.js';
import { drawHostileShot, drawVolley } from './bolts.js';
import { project, supportAt } from '../core/projection.js';
import { fightOf } from '../encounters/fights.js';
import { drawCoffer } from './coffers.js';
import { lootItems, pickupGold } from '../items/loot.js';
import { drawGold } from './gold.js';
import { chestGuardCount, chestOpened, chests } from '../world/chests.js';
import { frameEnemies } from './frameEnemies.js';
import { cows, traders } from '../world/map.js';
import { drawTactics } from './tactics.js';
import { still } from './battlePaint.js';
import { drawAbilityFx, drawAfflictions, drawMinions, drawZones } from './abilities.js';
import { H, W, cam, ctx, inView as onScreen } from './canvas.js';
import { drawCow, drawCreature } from './creatures.js';
import { encounterArt } from './encounterArt.js';
import { drawInFlight } from './flight.js';
import { descending } from '../world/descent.js';
import { drawOrigin, drawPlayerOverlay, drawPlayerRing } from './players.js';
import { traderAtCart } from './wayfarers.js';
import { drawMount, drawMounting } from './riding.js';
import { FLASH, HOURGLASS } from '../player/buffs.js';

const nearbySupplies = indexSites(supplies);
const nearbyChests = indexSites(chests);
function inCamera(query, pad) {
  // The outdoor view rounds its origin down by up to 64 and adds another 64.
  const margin = pad + 128;
  return query(cam.x - margin, cam.y - margin, cam.x + W + margin, cam.y + H + margin);
}

// A drop's orb in its own light. Blurred light costs too much to make for every drop in every frame, so it is painted once.
function drawOrb(color, r, big) {
  const size = big ? 10 : 6;
  ctx.save();
  ctx.scale(r / size, r / size);
  still('drop ' + color + size, 120, 120, 60, () => {
    ctx.shadowBlur = 1.5 * (big ? 26 : 18); // still() has one and a half pixels to a unit
    ctx.shadowColor = ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

// Grazing animals can walk behind a house. An animal that fights back must remain visible with other enemies.
export function grazingAnimals(add) {
  for (const cow of cows)
    if (
      cow.hp > 0 &&
      cow.ai?.state === 'neutral' &&
      cow.x + 220 >= cam.x &&
      cow.x - 220 <= cam.x + W &&
      cow.y + 220 >= cam.y &&
      cow.y - 440 <= cam.y + H
    )
      add(cow.y, drawCow, cow, heightOf(cow));
}

export function drawCombat(inView, { stains = true, grazersDrawn = false } = {}) {
  for (const o of inCamera(nearbySupplies, 290)) {
    if (!inView(o.x, o.y, 290)) continue;
    ctx.save();
    ctx.translate(0, -heightOf(o));
    drawScenery(o);
    ctx.restore();
  }
  drawTracks(inView, stains);
  drawShapes(inView, true, true); // Boss traps in every instance, including those with custom floor painters.
  for (const q of auraPulses) if (q.at > state.time && inView(q.x, q.y, 320)) curseSeal(q);
  // peaceful cattle grazing across the Sunlit Plains
  for (const cow of cows)
    if (cow.hp > 0 && !(grazersDrawn && cow.ai?.state === 'neutral') && inView(cow.x, cow.y, 220)) {
      ctx.save();
      ctx.translate(0, -heightOf(cow));
      drawCow(cow);
      ctx.restore();
    }
  const knight = practiceKnight();
  if (knight && inView(knight.x, knight.y - knight.z, 90)) {
    let hit = 0;
    for (const n of damageNumbers) if (n.drill) hit = Math.max(hit, 0.16 - (n.max - n.life));
    ctx.save();
    ctx.translate(0, -knight.z);
    drawTarget({ ...knight, hit });
    ctx.restore();
  }
  // enemies
  // First the widest possible test (including airborne bosses), then the exact one for its fight.
  for (const en of frameEnemies())
    if (en.hp > 0 && inView(en.x, en.y, (en.r || 24) + (en.kind === 'helixMech' && en.model === 6 ? 720 : en.kind === 'riftTitan' || en.kind === 'hearthwyrm' || en.kind === 'orryx' ? 540 : 400))) {
      const z = heightOf(en);
      const reach = en.volleyAim
        ? 430
        : en.blow?.signature
          ? en.blow.reach
          : en.duty === 'flank' && en.order
            ? 330
            : encounterArt()[fightOf(en)?.id]?.reach || 92;
      if (!inView(en.x, en.y - z, (en.r || 24) + reach)) continue;
      ctx.save();
      ctx.translate(0, -z);
      if (en.practice) drawTarget(en);
      else drawCreature(en);
      drawAfflictions(en);
      if (en.duty) drawTactics(en);
      ctx.restore();
    }
  drawZones(inView);
  drawMinions(inView);
  drawVolley(projectiles, inView);
  for (const arc of bloodArcFx) {
    const { x1, x2 } = arc;
    if (Math.max(x1, x2) < cam.x - 40 || Math.min(x1, x2) > cam.x + W + 40) continue;
    const caster = slots.find((s) => s.id === arc.pid)?.avatar ?? player,
      y1 = arc.y1 - supportAt(x1, arc.y1, caster),
      y2 = arc.y2 - supportAt(x2, arc.y2, caster);
    if (Math.max(y1, y2) < cam.y - 40 || Math.min(y1, y2) > cam.y + H + 40) continue;
    const alpha = Math.max(0, arc.life / arc.max);
    const dx = x2 - x1,
      dy = y2 - y1,
      len = Math.hypot(dx, dy) || 1,
      nx = -dy / len,
      ny = dx / len;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(92,0,20,.85)';
    ctx.lineWidth = 6 * arc.power;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let s = 1; s <= 4; s++) {
      const t = s / 4,
        j = Math.sin(state.time * 35 + s + arc.jitter) * 10 * arc.power;
      ctx.lineTo(x1 + dx * t + nx * j, y1 + dy * t + ny * j);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,63,98,.95)';
    ctx.lineWidth = 2.6 * arc.power;
    ctx.stroke();
    ctx.restore();
  }
  // glowing rewards, combat particles, and click destination marker
  for (const item of pickups) {
    if (item.pid !== undefined && item.pid !== localSlot.id) continue;
    if (!inView(item.x, item.y, 200)) continue;
    const amount = pickupGold(item);
    if (amount) {
      drawGold(ctx, item.x, item.y - heightOf(item), item.bob || 0, amount);
      continue;
    }
    const data = lootItems[item.type] || lootItems.ember;
    ctx.save();
    ctx.translate(item.x, item.y - heightOf(item) + Math.sin(state.time * 5 + (item.bob || 0)) * 2);
    const rr = item.type === 'bloodChainWeapon' ? 10 : 6 + Math.sin(state.time * 8 + (item.bob || 0)) * 1.2;
    drawOrb(data.color, rr, item.type === 'bloodChainWeapon');
    if (item.type === 'bloodChainWeapon') {
      ctx.strokeStyle = '#ffd2da';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, rr + 4 + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#1c1b29';
    ctx.font = item.type === 'bloodChainWeapon' ? 'bold 12px system-ui' : 'bold 9px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(data.icon, 0, 0);
    ctx.restore();
  }
  drawDrops(inView);
  for (const p of particles) {
    if (!inView(p.x, p.y, 20)) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    const r = p.r * Math.min(1, p.life * 4);
    ctx.ellipse(p.x, p.y, r * 1.5, r * 0.53, p.spin || 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (state.moveTarget) {
    const { x, y } = state.moveTarget;
    const at = project(x, y, supportAt(x, y, player));
    ctx.save();
    ctx.strokeStyle = '#b5fff0';
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(at.x, at.y, 10 + Math.sin(state.time * 8) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(at.x - 5, at.y);
    ctx.lineTo(at.x + 5, at.y);
    ctx.moveTo(at.x, at.y - 5);
    ctx.lineTo(at.x, at.y + 5);
    ctx.stroke();
    ctx.restore();
  }

  drawImpacts(inView);
  drawAbilityFx(inView);
  // A hostile head must stay visible through an impact, ground spell, loot glow or burst of gore.
  for (const shot of enemyShots) {
    const lift = heightOf(shot);
    if (inView(shot.x, shot.y - lift, Math.max(24, shot.r * (shot.fletching ? 9 : 6)))) drawHostileShot(shot, lift);
  }
  // floating damage numbers
  for (const n of damageNumbers) {
    if (n.drill && n.drill !== localSlot.id) continue; // Everyone sees the knight buckle. Only the striker sees “Hit!”.
    if (!inView(n.x, n.y, 55)) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, Math.max(0, (2.7 * n.life) / n.max));
    const pop = Math.sin(Math.min(1, (n.max - n.life) * 6) * Math.PI);
    const size = Math.round(((n.crit ? 24 : 17) + pop * (n.crit ? 10 : 5)) * (n.size || 1));
    ctx.font = (n.crit ? '900 ' : '700 ') + size + 'px Barlow, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (n.flash > 0) glow(n.x, n.y, 20, '#fff2a8', 0.6);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#251b20';
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillStyle = n.flash > 0 ? '#fff8cf' : n.color || '#ffd18a';
    ctx.fillText(n.text, n.x, n.y);
    ctx.restore();
  }
}
// The player, on a mount or on foot.
function drawRider() {
  if (!player.mount) return drawOrigin();
  const seat = drawMount();
  ctx.save();
  ctx.translate(seat.x, seat.y);
  drawOrigin(seat);
  ctx.restore();
}
// Teammates first, the local player on top. In multiplayer every player stands on a ring of their colour.
function paintMember(s, nameOffset) {
  asPlayer(s, () => {
    drawInFlight(drawRider);
    if (s === localSlot) drawMounting();
    if (s !== localSlot || state.downed) drawPlayerOverlay(s, nameOffset);
  });
}
export function drawMember(s, surface = false, nameOffset) {
  const a = s.avatar;
  if (a.voyage) return voyager(a);
  const m = a.moored;
  if (m && Math.abs(a.x - m.x) < W + 300 && Math.abs(a.y - m.y) < H + 300) {
    ctx.save();
    ctx.translate(m.at.x, m.at.y);
    ship(state.time, m.heading, 0, 0, m.style);
    ctx.restore();
  }
  // Only the ordinary world uses this camera. Leave the moored ship visible
  // even if its captain has walked away. Keep airborne and falling silhouettes.
  if (
    surface === true &&
    s !== localSlot &&
    !a.alt &&
    !a.jumpT &&
    !a.fallT &&
    !a.dive &&
    !a.shaftUntil &&
    !a.unravelAt &&
    !descending(a) &&
    !onScreen(a.x, a.y - (a.z || 0), 480)
  )
    return;
  // A teammate deep in a shaft is hidden by the rock from either floor.
  if (a.dive && a.dive.name !== localSlot.avatar.dive?.name && solidSection(a.dive)) return;
  ctx.save();
  const foot = project(a.x, a.y, a.z);
  if (!s.sim.dead && !a.alt && !a.fallT && !a.dive && !a.unravelAt && !a.shaftUntil) drawCinderscales(a, foot, state.time);
  ctx.translate(0, foot.y - a.y);
  if (slots.length > 1 && (!s.sim.dead || s.sim.downed)) drawPlayerRing(s);
  const drop = descending(a);
  if (drop) {
    ctx.fillStyle = '#130e244a';
    ctx.beginPath();
    ctx.ellipse(a.x, a.y + 8, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -drop);
  }
  if (a.packUntil > state.time && !s.sim.dead && !a.alt && !a.dive) {
    ctx.save();
    ctx.translate(a.x, a.y);
    drawPack(ctx, state.time, 6 - (a.packUntil - state.time));
    ctx.restore();
  }
  paintMember(s, nameOffset);
  ctx.restore();
}
const deck = surfaces.find((s) => isDeck(s.id));
// Always sort by ground depth. On the span reserve an interval after the deck but before its parapet.
// The lower road still uses ordinary Y, even while walking through the deck's footprint.
function queueCrossing(add) {
  skybreakObjects(add);
  for (const s of slots) {
    const a = s.avatar;
    if (!isTrial(a.x, a.y)) continue;
    const order = isDeck(a.surfaceId) && a.z > 0 ? deck.y + deck.h + 0.1 + (0.8 * (a.y - deck.y)) / deck.h : a.y;
    add(order, drawMember, s);
  }
}
export function drawCrossing() {
  if (inTrialBounds(cam.x + W / 2, cam.y + H / 2, Math.max(W, H) / 2 + 240)) drawLocalDepth(queueCrossing);
}
// A two-tone rim appears only on the drop side of the hero. Check the real
// outline, so a bridge or pillar never gets the danger mark.
function rimWarning() {
  const { x, y } = player;
  if (state.dead || player.fallT || !openLip(x, y, 78)) return;
  ctx.save();
  ctx.translate(x, y - (player.z || 0));
  ctx.beginPath();
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9;
    if (!openLip(x + Math.cos(a) * 78, y + Math.sin(a) * 78)) continue;
    ctx.moveTo(33 * Math.cos(a - 0.139), 33 * Math.sin(a - 0.139));
    ctx.arc(0, 0, 33, a - 0.139, a + 0.139);
  }
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#3b051c';
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ff874f';
  ctx.stroke();
  ctx.restore();
}
// A line in a soft edge of its own colour. A blurred shadow under it costs many times as much.
function litStroke() {
  const { globalAlpha: alpha, lineWidth: width } = ctx;
  ctx.globalAlpha = alpha * 0.28;
  ctx.lineWidth = width + 9;
  ctx.stroke();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.stroke();
}
// Six short arcs that turn around the wearer.
function arcs(r) {
  const turn = state.time * 7;
  for (let j = 0; j < 6; j++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.arc(0, 0, r, turn, turn + 0.79);
    litStroke();
  }
}
// How a worn piece flashes when it answers a blow, around the middle of its wearer. f: the share of its time that is left.
const WORN = {
  hull() {
    ctx.strokeStyle = '#ffd47a';
    for (let j = 0; j < 6; j++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(33, -16);
      ctx.lineTo(44, 0);
      ctx.lineTo(33, 16);
      litStroke();
    }
  },
  coral(f) {
    ctx.strokeStyle = '#ff9887';
    ctx.beginPath();
    ctx.ellipse(0, 0, 320 * (1 - f), 250 * (1 - f), 0, 0, Math.PI * 2);
    litStroke();
    arcs(55 - 22 * f);
  },
  pearl(f) {
    ctx.fillStyle = '#171024';
    ctx.strokeStyle = '#81fbea';
    ctx.beginPath();
    ctx.arc(0, -73, 26, 0, 6.29);
    ctx.fill();
    litStroke();
    for (let j = 0; j < 3; j++) {
      ctx.rotate((1 - f) * 4 + 2.1);
      ctx.strokeStyle = ['#78ffde', '#f4b5ff', '#ffde87'][j];
      ctx.lineWidth = 4 - j;
      ctx.beginPath();
      ctx.arc(0, 0, 22 + (1 - f) * 124 + j * 9, 0, 4.9);
      litStroke();
    }
  },
  gyre(f) {
    ctx.strokeStyle = '#81fbea';
    arcs(29 + 30 * f);
  },
  hour(f) {
    ctx.globalAlpha = Math.sin(Math.PI * f);
    ctx.translate(0, -24);
    ctx.rotate(-Math.PI * 2 * (1 - f));
    ctx.strokeStyle = '#ffde88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    litStroke();
    ctx.fillStyle = '#fff3c8';
    for (let j = 0; j < 13; j++) {
      ctx.rotate((Math.PI * 2) / 13);
      ctx.fillRect(-1, -42, 2, j ? 6 : 17);
    }
  },
};
function wornFlashes(a) {
  for (const kind in WORN) {
    const until = a[kind + 'Until'] || 0,
      f = kind === 'hour' ? (a.hourReady || 0) - HOURGLASS + 1 - state.time : (until - state.time) / FLASH[kind];
    if (!(f > 0)) continue;
    ctx.save();
    ctx.translate(a.x, a.y - (a.z || 0) - 12);
    ctx.lineWidth = 4;
    ctx.globalAlpha = Math.min(1, f); // a guest can hear of it before its clock has reached the host's
    WORN[kind](ctx.globalAlpha);
    ctx.restore();
  }
}
// Everybody, with all that belongs to them. A scene that sorts its heroes among other things draws them one by one instead:
// drawSworn() first, drawMember() for each in its turn, drawBloodMagic() last.
export function drawParty(crossingDrawn = false, labels) {
  rimWarning();
  for (const { avatar } of slots) wornFlashes(avatar);
  drawSworn();
  const drawn = (s) => crossingDrawn && isTrial(s.avatar.x, s.avatar.y);
  for (const s of slots) if (s !== localSlot && !drawn(s)) drawMember(s, crossingDrawn, labels?.party.get(s));
  const warning = shapes.length ? incomingShape() : null;
  threatEdges(warning);
  if (!drawn(localSlot)) drawMember(localSlot);
  drawBloodMagic();
  drawDanger(warning);
}
export function drawTradersAndChests(inView, labels) {
  for (const trader of traders) {
    if (!inView(trader.x, trader.y, 350)) continue;
    ctx.save();
    const y = trader.y - heightOf(trader);
    ctx.translate(trader.x, y);
    const ready = wagon(trader, labels, y);
    ctx.save();
    if (ready) ctx.translate(27, 6);
    traderAtCart(trader.x, trader.y, trader.name);
    ctx.restore();
    if (!ready) {
      ctx.fillStyle = '#eacb92';
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px system-ui';
      ctx.fillText(trader.name + ' · TRADER', 0, -50);
    }
    ctx.restore();
  }
  for (const c of inCamera(nearbyChests, 400)) {
    if (!inView(c.x, c.y, 400)) continue;
    const y = c.y - heightOf(c);
    if (!inView(c.x, y, 80)) continue;
    ctx.save();
    ctx.translate(c.x, y);
    const opened = chestOpened(c);
    drawCoffer(ctx, c, opened, opened ? 0 : chestGuardCount(c), state.time);
    ctx.restore();
  }
}
