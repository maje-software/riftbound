// draw(): the whole frame, in order. Minimap and vignette.
import { ABYSS_BORDER, NORTH_EXPANSION, ORIGINAL_WORLD_H, OVERWORLD_WIDTH, world } from '../core/constants.js';
import { terrainSmooth } from '../core/math.js';
import {
  asPlayer,
  bloodArcFx,
  damageNumbers,
  enemyShots,
  frostNovaFx,
  localSlot,
  particles,
  pickups,
  player,
  projectiles,
  slots,
  state,
  stormZones,
} from '../core/state.js';
import { drawShadowFog, drawShadowLand } from '../encounters/arena.draw.js';
import { drawBloodGround, drawBloodMechanics, drawBloodScreen } from '../encounters/blood.draw.js';
import { blood, isBlood, worldBloodAmount } from '../encounters/blood.js';
import { drawDungeonScene, drawPortal } from '../encounters/dungeon.draw.js';
import { dungeonEntrance, dungeonInside } from '../encounters/dungeon.js';
import { drawFrontierLand, drawFrontierWeather } from '../encounters/frontier.draw.js';
import { drawPaleLand, drawVoidHazards, drawVoidScreen, drawWhiteAsh } from '../encounters/null.draw.js';
import { voidEncounter } from '../encounters/null.js';
import { drawRitualGround, drawRitualScreen } from '../encounters/ritual.draw.js';
import { ritual } from '../encounters/ritual.js';
import { rarityColors } from '../items/gear.js';
import { lootItems } from '../items/loot.js';
import { CLASS_DEFS } from '../player/origins.js';
import { count } from '../player/progress.js';
import { H, W, cam, ctx } from './canvas.js';
import { drawCow, drawCreature } from './creatures.js';
import { drawStorm, lightningFlash, lightningForkSeed, setShakeValue, shake } from './effects.js';
import { drawContinuousGround, terrainCanvas } from './ground.js';
import { drawClassShot, drawPlayerOverlay, drawPlayerRing, drawSamurai, originPoly } from './players.js';
import { drawFloatingMonument, drawWeirdTree } from './trees.js';
import { chestGuardCount, chestOpened, chests } from '../world/chests.js';
import { arena, boss, cows, enemies, merchant, npcs, shards, shrine, structures, trees } from '../world/map.js';

let vignetteCache = null;
export function draw() {
  if (dungeonInside(player.x, player.y)) {
    drawDungeonScene();
    return;
  }
  if (W > world.w || H > world.h || shake > 0) {
    ctx.fillStyle = '#07111d';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    setShakeValue(Math.max(0, shake - 0.6));
  }
  ctx.translate(-cam.x, -cam.y);
  drawContinuousGround();
  if (Math.abs(dungeonEntrance.x - cam.x - W / 2) < W / 2 + 120 && Math.abs(dungeonEntrance.y - cam.y - H / 2) < H / 2 + 120)
    drawPortal(dungeonEntrance.x, dungeonEntrance.y);
  drawShadowLand();
  drawPaleLand();
  drawFrontierLand();
  drawRitualGround();
  drawBloodGround();
  // NEW NORTHERN BIOME: the Crimson-Frost Abyss, a scorched red-and-blue demon realm.
  const hellTop = Math.max(0, cam.y - 40),
    hellBottom = Math.min(ABYSS_BORDER, cam.y + H + 40);
  if (hellBottom > hellTop) {
    for (let i = 0; i < 26; i++) {
      const x = 160 + ((i * 487) % 6100),
        y = 80 + ((i * 173) % 1040);
      if (x < cam.x - 100 || x > cam.x + W + 100 || y < hellTop - 80 || y > hellBottom + 80) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((i % 5) * 0.37);
      ctx.strokeStyle = worldBloodAmount() > 0.5 ? '#f52c49' : i % 2 ? '#ff3e59' : '#48b9ff';
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 5 + (i % 3) * 2;
      ctx.shadowBlur = 18;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.beginPath();
      ctx.moveTo(-54, 0);
      ctx.lineTo(-18, -12);
      ctx.lineTo(8, 10);
      ctx.lineTo(48, -6);
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 42; i++) {
      const x = 95 + ((i * 311) % 6200),
        y = 55 + ((i * 251) % 1090);
      if (x < cam.x - 70 || x > cam.x + W + 70 || y < hellTop - 70 || y > hellBottom + 70) continue;
      const r = 12 + ((i * 7) % 18);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = worldBloodAmount() > 0.5 ? '#6f1428' : i % 3 === 0 ? '#3b9fc5' : '#261d35';
      ctx.strokeStyle = worldBloodAmount() > 0.5 ? '#ef4964' : i % 3 === 0 ? '#83e3ff' : '#a83b50';
      ctx.lineWidth = 2;
      ctx.shadowBlur = 12;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, r * 0.65);
      ctx.lineTo(-r * 0.28, -r * 0.7);
      ctx.lineTo(0, -r * 1.35);
      ctx.lineTo(r * 0.38, -r * 0.55);
      ctx.lineTo(r * 0.8, r * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 25px Georgia';
    ctx.fillStyle = '#ff8292';
    ctx.shadowBlur = 18;
    ctx.shadowColor = '#ff244c';
    ctx.fillText('THE CRIMSON-FROST ABYSS', 3150, 72);
    ctx.font = 'bold 12px Georgia';
    ctx.fillStyle = '#8fdfff';
    ctx.fillText('WHERE EMBERS FREEZE AND DEMONS STIR', 3150, 96);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(0, NORTH_EXPANSION);
  let viewL = Math.max(0, Math.floor(cam.x / 64) * 64 - 64),
    viewT = Math.max(0, Math.floor((cam.y - NORTH_EXPANSION) / 64) * 64 - 64);
  let viewR = Math.min(world.w, cam.x + W + 64),
    viewB = Math.min(ORIGINAL_WORLD_H, cam.y + H - NORTH_EXPANSION + 64);
  let inView = (x, y, pad = 80) => x + pad >= viewL && x - pad <= viewR && y + pad >= viewT && y - pad <= viewB;
  // Seamless terrain is drawn once above, including naturally blended wet soil.
  const smoothBlend = terrainSmooth;
  ctx.fillStyle = '#b9c0c8';
  ctx.font = 'bold 19px Georgia';
  ctx.textAlign = 'center';
  if (inView(720, 95, 140)) ctx.fillText('STORM-WORN PLAINS', 720, 95);

  ctx.save();
  ctx.font = 'bold 18px Georgia';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0c77f';
  if (inView(2450, 120, 150)) ctx.fillText('EMBERFALL', 2450, 120);
  if (inView(2940, 1360, 150)) ctx.fillText('THE ASHEN KEEP', 2940, 1360);
  ctx.fillStyle = '#b7cad8';
  if (inView(2110, 3140, 150)) ctx.fillText('THE DROWNED HOLLOW', 2110, 3140);
  ctx.restore();

  ctx.restore();
  viewL = Math.max(0, Math.floor(cam.x / 64) * 64 - 64);
  viewT = Math.max(0, Math.floor(cam.y / 64) * 64 - 64);
  viewR = Math.min(world.w, cam.x + W + 64);
  viewB = Math.min(world.h, cam.y + H + 64);
  inView = (x, y, pad = 80) => x + pad >= viewL && x - pad <= viewR && y + pad >= viewT && y - pad <= viewB;
  // Shifted city structures, forest and rocks are rendered in their new world positions.
  // Emberfall city and the Ashen Keep landmark silhouettes
  for (const b of structures) {
    if (!inView(b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) + 240)) continue;
    if (b.type === 'wall' || b.type === 'gate') {
      ctx.fillStyle = '#514d50';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = '#91817a';
      ctx.fillRect(b.x, b.y, b.w, 5);
      if (b.type === 'gate') {
        ctx.fillStyle = '#211e2b';
        ctx.fillRect(b.x + 105, b.y - 5, b.w - 210, b.h + 10);
        ctx.strokeStyle = '#c19a67';
        ctx.lineWidth = 4;
        ctx.strokeRect(b.x + 105, b.y - 5, b.w - 210, b.h + 10);
        ctx.fillStyle = '#d9b77d';
        ctx.fillRect(b.x + 105, b.y - 5, 8, b.h + 10);
        ctx.fillRect(b.x + b.w - 113, b.y - 5, 8, b.h + 10);
      } else {
        ctx.fillStyle = '#b9a18b';
        for (let k = 8; k < b.w - 4; k += 24) ctx.fillRect(b.x + k, b.y - 7, 12, 8);
      }
    } else {
      drawFloatingMonument(b);
    }
  }
  // Shadows precede the tall trees, whose original trunk collision radii stay intact.
  const visibleTrees = trees.filter(
    (t) =>
      t.x + 100 * t.scale >= cam.x - 10 &&
      t.x - 100 * t.scale <= cam.x + W + 10 &&
      t.y + 30 * t.scale >= cam.y - 10 &&
      t.y - 235 * t.scale <= cam.y + H + 10,
  );
  for (const t of visibleTrees) drawWeirdTree(t);
  drawExpansionObjects(inView);
  // Keep residents
  for (const n of npcs) {
    if (!inView(n.x, n.y, 55)) continue;
    ctx.fillStyle = '#172c3b';
    ctx.beginPath();
    ctx.arc(n.x, n.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9b88a';
    ctx.beginPath();
    ctx.arc(n.x, n.y - 7, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0d69b';
    ctx.font = '10px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(n.name, n.x, n.y - 22);
  }
  // shard pedestals
  shards.forEach((s, i) => {
    if (!inView(s.x, s.y, 55)) return;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = '#5e5544';
    ctx.beginPath();
    ctx.ellipse(0, 9, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!s.got) {
      ctx.shadowBlur = 22;
      ctx.shadowColor = '#69f4ed';
      ctx.fillStyle = '#8cfff0';
      ctx.beginPath();
      ctx.moveTo(0, -25);
      ctx.lineTo(13, -3);
      ctx.lineTo(0, 17);
      ctx.lineTo(-13, -3);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#d5fff8';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2d756b';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
  // shrine
  if (inView(shrine.x, shrine.y, 85)) {
    ctx.save();
    ctx.translate(shrine.x, shrine.y);
    ctx.fillStyle = '#555447';
    ctx.beginPath();
    ctx.ellipse(0, 14, 55, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c2a66b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 37, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = shrine.active ? 28 : 12;
    ctx.shadowColor = '#74e9df';
    ctx.strokeStyle = count() === 3 ? '#7dfff0' : '#718f85';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 25, -Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e7d59b';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BEACON', 0, 57);
    ctx.restore();
  }
  // peaceful cattle grazing across the Sunlit Plains
  for (const cow of cows) if (cow.hp > 0 && inView(cow.x, cow.y, 45)) drawCow(cow);
  // enemies
  for (const en of enemies)
    if (
      en.hp > 0 &&
      inView(en.x, en.y, (en.r || 24) + (isBlood(en) || en.kind === 'voidEntity' ? 380 : en.kind === 'horrorGod' ? 170 : 35))
    ) {
      drawCreature(en, false);
    }
  if (boss.alive && inView(boss.x, boss.y, (boss.r || 40) + 40)) drawCreature(boss, true);
  for (const storm of stormZones) if (inView(storm.x, storm.y, storm.radius + 30)) drawStorm(storm);
  for (const p of projectiles) {
    if (inView(p.x, p.y, 40)) drawClassShot(p);
  }
  for (const p of enemyShots) {
    if (!inView(p.x, p.y, 24)) continue;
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
      ctx.rotate(Math.atan2(p.vy, p.vx));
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
  for (const arc of bloodArcFx) {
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
    if (!inView(item.x, item.y, 26)) continue;
    const data = lootItems[item.type] || lootItems.xp;
    ctx.save();
    ctx.translate(item.x, item.y + Math.sin(state.time * 5 + (item.bob || 0)) * 2);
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
    ctx.save();
    ctx.strokeStyle = '#b5fff0';
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(state.moveTarget.x, state.moveTarget.y, 10 + Math.sin(state.time * 8) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(state.moveTarget.x - 5, state.moveTarget.y);
    ctx.lineTo(state.moveTarget.x + 5, state.moveTarget.y);
    ctx.moveTo(state.moveTarget.x, state.moveTarget.y - 5);
    ctx.lineTo(state.moveTarget.x, state.moveTarget.y + 5);
    ctx.stroke();
    ctx.restore();
  }

  // floating damage numbers
  for (const n of damageNumbers) {
    if (!inView(n.x, n.y, 35)) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, n.life / n.max);
    ctx.font = '900 19px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowBlur = n.flash > 0 ? 18 : 7;
    ctx.shadowColor = n.flash > 0 ? '#fff2a8' : '#ffb35c';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#251b20';
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillStyle = n.flash > 0 ? '#fff8cf' : '#ffd18a';
    ctx.fillText(n.text, n.x, n.y);
    ctx.restore();
  }
  // Frost Nova: expanding triple rune, rotating ice sigils and rising crystal shards
  for (const f of frostNovaFx) {
    if (!inView(f.x, f.y, f.radius + 40)) continue;
    const t = f.age / f.duration,
      fade = Math.max(0, 1 - t),
      reach = f.radius * (0.22 + 0.9 * t),
      spin = t * 5.2;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.globalAlpha = fade;
    if (f.style && f.style !== 'mage') {
      const c = CLASS_DEFS[f.style].color;
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = c;
        ctx.lineWidth = 3 - i * 0.5;
        ctx.beginPath();
        ctx.arc(0, 0, reach * (0.45 + i * 0.25), spin + i, spin + i + 5.4);
        ctx.stroke();
      }
      for (let i = 0; i < 10; i++) {
        const a = i * 0.628 + spin,
          x = Math.cos(a) * reach * 0.8,
          y = Math.sin(a) * reach * 0.8;
        originPoly(
          [
            [x - 5, y],
            [x, y - 9 * (1 - t)],
            [x + 5, y],
          ],
          c,
          null,
        );
      }
      ctx.restore();
      continue;
    }
    for (let ring = 0; ring < 3; ring++) {
      const rr = reach * (0.62 + ring * 0.19),
        rot = spin * (ring % 2 ? -0.7 : 1) + ring * 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, rr, rot, rot + Math.PI * (1.15 + ring * 0.18));
      ctx.strokeStyle = ring === 1 ? '#e7fcff' : '#65dfff';
      ctx.lineWidth = ring === 1 ? 4 : 2.5;
      ctx.shadowBlur = 22;
      ctx.shadowColor = '#69dfff';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, rr, rot + Math.PI, rot + Math.PI * 1.72);
      ctx.strokeStyle = '#b9f5ff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6 - spin * 0.45,
        rr = reach * (0.48 + 0.08 * Math.sin(t * 9 + k));
      const x = Math.cos(a) * rr,
        y = Math.sin(a) * rr,
        size = 5 + 9 * (1 - t);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -size * 1.7);
      ctx.lineTo(size * 0.62, 0);
      ctx.lineTo(0, size * 1.7);
      ctx.lineTo(-size * 0.62, 0);
      ctx.closePath();
      ctx.fillStyle = k % 2 ? '#8ce8ff' : '#f0fdff';
      ctx.shadowBlur = 16;
      ctx.shadowColor = '#8ce8ff';
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(3, reach * 0.12 * (1 - t)), 0, Math.PI * 2);
    ctx.fillStyle = '#f4ffff';
    ctx.shadowBlur = 28;
    ctx.shadowColor = '#9ceeff';
    ctx.fill();
    ctx.restore();
  }
  // Regional weather is blended in drawFrontierWeather, without hard clipping.
  if (blood.state === 'defeated' && blood.after > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, blood.after / 3);
    ctx.strokeStyle = '#e24d7577';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(blood.deathX, blood.deathY, (6 - blood.after) * 70 + i * 32, 0, 6.283);
      ctx.stroke();
    }
    ctx.restore();
  }
  drawBloodMechanics();
  drawShadowFog();
  drawWhiteAsh();
  drawFrontierWeather();
  drawVoidHazards();
  // Red demon samurai, with independent gun aim and death animation.
  // Teammates first, the local player on top. In multiplayer every player stands on a ring of their colour.
  if (slots.length > 1) for (const s of slots) if (!s.sim.dead || s.sim.downed) drawPlayerRing(s);
  for (const s of slots)
    if (s !== localSlot)
      asPlayer(s, () => {
        drawSamurai();
        drawPlayerOverlay(s);
      });
  drawSamurai();
  if (state.downed) drawPlayerOverlay(localSlot);
  // world boundary
  ctx.strokeStyle = '#17212c';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, OVERWORLD_WIDTH - 8, world.h - 8);
  ctx.restore();
  if (lightningFlash > 0) {
    ctx.save();
    ctx.globalAlpha = lightningFlash * 0.16;
    ctx.fillStyle = '#dbe8f9';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = lightningFlash * 0.34;
    ctx.strokeStyle = '#f0f6ff';
    ctx.lineWidth = 2.2;
    const boltX = W * 0.12 + (Math.sin(lightningForkSeed) + 1) * 0.34 * W,
      topY = 18;
    ctx.beginPath();
    ctx.moveTo(boltX, topY);
    for (let n = 0; n < 8; n++) {
      const px = boltX + Math.sin(lightningForkSeed + n * 1.83) * 34 + n * 4,
        py = topY + 28 + n * 26;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }
  drawRitualScreen();
  drawBloodScreen();
  drawVoidScreen();
  if (blood.state === 'summoning') return;
  // minimap
  const mw = 130,
    mh = 94,
    mx = W - mw - 20,
    my = H - mh - 18;
  ctx.fillStyle = worldBloodAmount() > 0 ? '#310b18dd' : '#07131dcc';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = worldBloodAmount() > 0 ? '#c94b6088' : '#92c6bd88';
  ctx.strokeRect(mx, my, mw, mh);
  const dot = (x, y, c, r = 3) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(mx + (x / OVERWORLD_WIDTH) * mw, my + (y / world.h) * mh, r, 0, Math.PI * 2);
    ctx.fill();
  };
  dot(dungeonEntrance.x, dungeonEntrance.y, '#9cf4a9', 4);
  dot(voidEncounter.x, voidEncounter.y, '#d8d2e6', 4);
  if (voidEncounter.state === 'fighting') dot(voidEncounter.entity.x, voidEncounter.entity.y, '#9e70ea', 5);
  dot(arena.x, arena.y, '#aa80ff', 4);
  dot(merchant.x, merchant.y, '#e5b962', 3);
  for (const s of slots)
    if (s !== localSlot && !s.sim.dead) if (!dungeonInside(s.avatar.x, s.avatar.y)) dot(s.avatar.x, s.avatar.y, s.color, 3);
  dot(player.x, player.y, '#ffffff', 3);
  dot(shrine.x, shrine.y, '#ffe18a', 3);
  shards.filter((s) => !s.got).forEach((s) => dot(s.x, s.y, '#6ffff0', 3));
  if (boss.alive) dot(boss.x, boss.y, '#ff577d', 4);
  if (blood.state === 'fighting' && blood.entity && blood.entity.hp > 0) dot(blood.entity.x, blood.entity.y, '#ff193e', 5);
  if (ritual.entity && ritual.entity.hp > 0) dot(ritual.entity.x, ritual.entity.y, '#ff69da', 5);
  for (const e of enemies) if (e.kind === 'dogmonkey' && e.hp > 0) dot(e.x, e.y, '#ff426b', 2);
  // Cached gradient (rebuild only after viewport resize).
  if (!vignetteCache || vignetteCache.w !== W || vignetteCache.h !== H) {
    const c = terrainCanvas(384, Math.max(1, Math.round((384 * H) / W))),
      g = c.getContext('2d'),
      w = c.width,
      h = c.height,
      gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.72);
    gr.addColorStop(0, '#0000');
    gr.addColorStop(1, '#02080c99');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    vignetteCache = { w: W, h: H, c };
  }
  ctx.drawImage(vignetteCache.c, 0, 0, W, H);
}
function drawExpansionObjects(inView) {
  if (inView(merchant.x, merchant.y, 100)) {
    ctx.save();
    ctx.translate(merchant.x, merchant.y);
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
    ctx.fillText('VESPER · TRADER', 0, -50);
    ctx.restore();
  }
  for (const c of chests) {
    if (!inView(c.x, c.y, 42)) continue;
    ctx.save();
    ctx.translate(c.x, c.y);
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
