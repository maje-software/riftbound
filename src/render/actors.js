// Everything that moves or can be picked up, on any layer: creatures, shots, loot, numbers, players, traders and chests.
import { heightOf } from '../combat/altitude.js';
import { surfaces, isDeck, isTrial } from '../world/elevation.js';
import { skybreakObjects } from './skybreak.js';
import { drawLocalDepth } from './depth.js';
import { drawSworn, drawBloodMagic } from './crimson.js';
import { wagon } from './landscape.js';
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
import { shotView } from './bolts.js';
import { project, supportAt } from '../core/projection.js';
import { fightOf } from '../encounters/fights.js';
import { rarityColors } from '../items/gear.js';
import { lootItems } from '../items/loot.js';
import { chestGuardCount, chestOpened, chests } from '../world/chests.js';
import { cows, enemies, traders } from '../world/map.js';
import { drawAbilityFx, drawAfflictions, drawMinions, drawZones } from './abilities.js';
import { H, W, cam, ctx } from './canvas.js';
import { drawCow, drawCreature } from './creatures.js';
import { encounterArt } from './encounterArt.js';
import { drawHover } from './hover.js';
import { drawInFlight } from './flight.js';
import { drawClassShot, drawPlayerOverlay, drawPlayerRing, drawSamurai } from './players.js';
import { RIDER_UP, drawMount, drawMounting } from './quests.js';

export function drawCombat(inView) {
  // peaceful cattle grazing across the Sunlit Plains
  for (const cow of cows)
    if (cow.hp > 0 && inView(cow.x, cow.y, 220)) {
      ctx.save();
      ctx.translate(0, -heightOf(cow));
      drawCow(cow);
      ctx.restore();
    }
  // enemies
  // First the widest possible test (the largest reach is NULL's, 380), then the exact one for its fight.
  for (const en of enemies)
    if (
      en.hp > 0 &&
      inView(en.x, en.y, (en.r || 24) + 400) &&
      inView(en.x, en.y - heightOf(en), (en.r || 24) + (encounterArt()[fightOf(en)?.id]?.reach || 35))
    ) {
      ctx.save();
      ctx.translate(0, -heightOf(en));
      drawCreature(en);
      drawAfflictions(en);
      ctx.restore();
    }
  drawZones(inView);
  drawMinions(inView);
  for (const p of projectiles) {
    const at = shotView(p);
    if (inView(at.x, at.y, 40)) drawClassShot(p, at);
  }
  for (const shot of enemyShots) {
    if (!inView(shot.x, shot.y, 210)) continue;
    const p = { ...shot, y: shot.y - heightOf(shot) };
    if (p.glow) {
      ctx.shadowBlur = 16;
      ctx.shadowColor = p.glow;
      ctx.fillStyle = p.glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 2, 0, 6.283);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fffef4';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.6, 0, 6.283);
      ctx.fill();
      continue;
    }
    if (p.arenaShot) {
      ctx.fillStyle = '#a176ed';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.283);
      ctx.fill();
      ctx.strokeStyle = '#d6baff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (p.blood) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy - (p.vz || 0), p.vx));
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#ff3559';
      ctx.fillStyle = '#ff6a81';
      ctx.beginPath();
      ctx.moveTo(p.r + 3, 0);
      ctx.quadraticCurveTo(-1, -p.r * 1.08, -p.r * 0.84, 0);
      ctx.quadraticCurveTo(-1, p.r * 1.08, p.r + 3, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(151,0,27,.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-p.r * 0.5, 0);
      ctx.lineTo(-p.r * 1.9, 0);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.shadowBlur = 15;
      ctx.shadowColor = p.damage > 10 ? '#d8f6ff' : '#ff527c';
      ctx.fillStyle = p.damage > 10 ? '#e7fbff' : '#ff8198';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  for (const a of bloodArcFx) {
    const caster = slots.find((s) => s.id === a.pid)?.avatar ?? player;
    const arc = { ...a, y1: a.y1 - supportAt(a.x1, a.y1, caster), y2: a.y2 - supportAt(a.x2, a.y2, caster) };
    if (
      Math.max(arc.x1, arc.x2) < cam.x - 40 ||
      Math.min(arc.x1, arc.x2) > cam.x + W + 40 ||
      Math.max(arc.y1, arc.y2) < cam.y - 40 ||
      Math.min(arc.y1, arc.y2) > cam.y + H + 40
    )
      continue;
    const alpha = Math.max(0, arc.life / arc.max);
    const dx = arc.x2 - arc.x1,
      dy = arc.y2 - arc.y1,
      len = Math.hypot(dx, dy) || 1,
      nx = -dy / len,
      ny = dx / len;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(92,0,20,.85)';
    ctx.lineWidth = 6 * arc.power;
    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    for (let s = 1; s <= 4; s++) {
      const t = s / 4,
        j = Math.sin(state.time * 35 + s + arc.jitter) * 10 * arc.power;
      ctx.lineTo(arc.x1 + dx * t + nx * j, arc.y1 + dy * t + ny * j);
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
    const data = lootItems[item.type] || lootItems.xp;
    ctx.save();
    ctx.translate(item.x, item.y - heightOf(item) + Math.sin(state.time * 5 + (item.bob || 0)) * 2);
    const rr = item.type === 'bloodChainWeapon' ? 10 : 6 + Math.sin(state.time * 8 + (item.bob || 0)) * 1.2;
    ctx.shadowBlur = item.type === 'bloodChainWeapon' ? 26 : 18;
    ctx.shadowColor = data.color;
    ctx.fillStyle = data.color;
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, Math.PI * 2);
    ctx.fill();
    if (item.type === 'bloodChainWeapon') {
      ctx.strokeStyle = '#ffd2da';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, rr + 4 + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1c1b29';
    ctx.font = item.type === 'bloodChainWeapon' ? 'bold 12px system-ui' : 'bold 9px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(data.icon, 0, 0);
    ctx.restore();
  }
  for (const p of particles) {
    if (!inView(p.x, p.y, 20)) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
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

  // floating damage numbers
  for (const n of damageNumbers) {
    if (!inView(n.x, n.y, 35)) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, n.life / n.max);
    const pop = Math.sin(Math.min(1, (n.max - n.life) * 6) * Math.PI);
    ctx.font = '700 ' + Math.round(20 + pop * 7) + 'px Barlow, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowBlur = n.flash > 0 ? 8 : 0;
    ctx.shadowColor = n.flash > 0 ? '#fff2a8' : '#ffb35c';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#251b20';
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillStyle = n.flash > 0 ? '#fff8cf' : n.color || '#ffd18a';
    ctx.fillText(n.text, n.x, n.y);
    ctx.restore();
  }
  drawAbilityFx(inView);
  drawHover(inView);
}
// The player, on a mount or on foot.
function drawRider() {
  if (!player.mount) return drawSamurai();
  drawMount();
  ctx.save();
  ctx.translate(0, -RIDER_UP);
  drawSamurai();
  ctx.restore();
}
// Teammates first, the local player on top. In multiplayer every player stands on a ring of their colour.
function paintMember(s) {
  asPlayer(s, () => {
    drawInFlight(drawRider);
    if (s === localSlot) {
      drawMounting();
    }
    if (s !== localSlot || state.downed) drawPlayerOverlay(s);
  });
}
function crossingMember(s) {
  const a = s.avatar;
  ctx.save();
  const foot = project(a.x, a.y, a.z);
  ctx.translate(0, foot.y - a.y);
  if (slots.length > 1 && (!s.sim.dead || s.sim.downed)) drawPlayerRing(s);
  paintMember(s);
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
    add(order, crossingMember, s);
  }
}
export function drawCrossing() {
  if (cam.x + W > 32600 && cam.x < 36700 && cam.y + H > 18500 && cam.y < 22100) drawLocalDepth(queueCrossing);
}
export function drawParty(crossingDrawn = false) {
  for (const { avatar: a } of slots) {
    const t = state.time,
      hull = a.hullUntil > t,
      coral = a.coralUntil > t,
      pearl = a.pearlUntil > t;
    if (!hull && !coral && !pearl && !(a.gyreUntil > t)) continue;
    // A guest can briefly receive a proc before its local clock reaches the host tick.
    const f = Math.min(
      1,
      hull ? (a.hullUntil - t) / 1.3 : coral ? a.coralUntil - t : pearl ? (a.pearlUntil - t) / 0.92 : (a.gyreUntil - t) / 0.78,
    );
    ctx.save();
    ctx.translate(a.x, a.y - (a.z || 0) - 12);
    ctx.globalAlpha = f;
    ctx.strokeStyle = hull ? '#ffd47a' : coral ? '#ff9887' : '#81fbea';
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 4;
    if (coral) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 320 * (1 - f), 250 * (1 - f), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (pearl) {
      ctx.fillStyle = '#171024';
      ctx.beginPath();
      ctx.arc(0, -73, 26, 0, 6.29);
      ctx.fill();
      ctx.stroke();
      for (let j = 0; j < 3; j++) {
        ctx.rotate((1 - f) * 4 + 2.1);
        ctx.strokeStyle = ['#78ffde', '#f4b5ff', '#ffde87'][j];
        ctx.lineWidth = 4 - j;
        ctx.beginPath();
        ctx.arc(0, 0, 22 + (1 - f) * 124 + j * 9, 0, 4.9);
        ctx.stroke();
      }
    } else
      for (let j = 0; j < 6; j++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        if (hull) {
          ctx.moveTo(33, -16);
          ctx.lineTo(44, 0);
          ctx.lineTo(33, 16);
        } else {
          const r = coral ? 55 - 22 * f : 29 + 30 * f;
          ctx.arc(0, 0, r, t * 7, t * 7 + 0.79);
        }
        ctx.stroke();
      }
    ctx.restore();
  }
  drawSworn();
  const drawn = (s) => crossingDrawn && isTrial(s.avatar.x, s.avatar.y);
  for (const s of slots) if (s !== localSlot && !drawn(s)) crossingMember(s);
  if (!drawn(localSlot)) crossingMember(localSlot);
  drawBloodMagic();
}
export function drawTradersAndChests(inView) {
  for (const trader of traders) {
    if (!inView(trader.x, trader.y, 100)) continue;
    ctx.save();
    ctx.translate(trader.x, trader.y - heightOf(trader));
    if (wagon(trader)) {
      ctx.restore();
      continue;
    }
    ctx.fillStyle = '#170f18';
    ctx.beginPath();
    ctx.ellipse(0, 12, 30, 11, 0, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#392c4a';
    ctx.beginPath();
    ctx.moveTo(-18, 8);
    ctx.lineTo(-12, -25);
    ctx.lineTo(0, -42);
    ctx.lineTo(12, -25);
    ctx.lineTo(18, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ba9a61';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#0c0912';
    ctx.beginPath();
    ctx.ellipse(0, -19, 9, 11, 0, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#f4cc80';
    ctx.fillRect(-5, -21, 3, 2);
    ctx.fillRect(3, -21, 3, 2);
    ctx.fillStyle = '#eacb92';
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px system-ui';
    ctx.fillText(trader.name + ' · TRADER', 0, -50);
    ctx.restore();
  }
  for (const c of chests) {
    if (!inView(c.x, c.y, 42)) continue;
    ctx.save();
    ctx.translate(c.x, c.y - heightOf(c));
    const col = rarityColors[c.rarity];
    ctx.fillStyle = '#0b0810';
    ctx.beginPath();
    ctx.ellipse(0, 10, 20, 8, 0, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = chestOpened(c) ? '#231a24' : '#342137';
    ctx.fillRect(-15, -3, 30, 16);
    ctx.strokeStyle = chestOpened(c) ? '#5c4c5b' : col;
    ctx.lineWidth = 2;
    ctx.strokeRect(-15, -3, 30, 16);
    ctx.fillStyle = chestOpened(c) ? '#201722' : '#534062';
    ctx.beginPath();
    ctx.moveTo(-15, -3);
    ctx.lineTo(-12, chestOpened(c) ? -17 : -12);
    ctx.lineTo(12, chestOpened(c) ? -17 : -12);
    ctx.lineTo(15, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!chestOpened(c)) {
      const guards = chestGuardCount(c);
      if (guards) {
        ctx.font = 'bold 10px system-ui';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#e6c696';
        ctx.fillText('SEALED · ' + guards, 0, -30);
      }
      ctx.fillStyle = col;
      ctx.fillRect(-3, -4, 6, 7);
      ctx.globalAlpha = 0.55 + 0.3 * Math.sin(state.time * 2 + c.x);
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(4, -17);
      ctx.lineTo(0, -12);
      ctx.lineTo(-4, -17);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
