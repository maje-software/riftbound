// draw(): the whole frame, in order. Minimap and vignette.
import { ABYSS_BORDER, NORTH_EXPANSION, OVERWORLD_WIDTH, far, world } from '../core/constants.js';
import { terrainSmooth } from '../core/math.js';
import { player } from '../core/state.js';
import { blood, worldBloodAmount } from '../encounters/blood.js';
import { drawDungeonScene } from '../encounters/dungeon.draw.js';
import { dungeonEntrance, dungeonInside } from '../encounters/dungeon.js';
import { drawGate } from '../encounters/gate.draw.js';
import { count } from '../player/progress.js';
import { drawCombat, drawParty, drawTradersAndChests } from './actors.js';
import { H, W, cam, ctx } from './canvas.js';
import { drawDeepScene } from './caves.js';
import { drawCity } from './city.js';
import { drawPerson } from './people.js';
import { drawMawScene } from '../encounters/maw.draw.js';
import { pocketAt } from '../core/constants.js';
import { setShakeValue, shake } from './effects.js';
import { encounterArt } from './encounterArt.js';
import { drawContinuousGround } from './ground.js';
import { drawVignette } from './minimap.js';
import { drawMountain } from './mountain.js';
import { drawCaveMouths, drawLedges } from './outlands.js';
import { drawRivers } from './rivers.js';
import { drawCloudVeil, drawSkyScene } from './sky.js';
import { drawFloatingMonument, drawWeirdTree } from './trees.js';
import { drawTravellers } from './war.js';
import { drawLightning, drawWeather } from './weather.js';
import { landClear } from '../world/city.js';
import { layerOf } from '../world/layers.js';
import { npcs, shards, shrine, structures, trees } from '../world/map.js';

export function draw() {
  if (dungeonInside(player.x, player.y)) {
    drawDungeonScene();
    return;
  }
  if (pocketAt(player.x, player.y) === 'maw') {
    drawMawScene();
    drawVignette();
    return;
  }
  const layer = layerOf(player.y);
  if (layer !== 'ground') {
    if (layer === 'sky') drawSkyScene();
    else drawDeepScene();
    drawVignette();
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
  drawRivers();
  drawCity();
  if (Math.abs(dungeonEntrance.x - cam.x - W / 2) < W / 2 + 400 && Math.abs(dungeonEntrance.y - cam.y - H / 2) < H / 2 + 480)
    drawGate(dungeonEntrance.x, dungeonEntrance.y);
  const art = Object.values(encounterArt());
  for (const a of art) a.ground?.();
  drawMountain();
  drawTravellers();
  drawCaveMouths();
  drawLedges();
  // NEW NORTHERN BIOME: the Crimson-Frost Abyss, a scorched red-and-blue demon realm.
  const hellTop = Math.max(0, cam.y - 40),
    hellBottom = Math.min(ABYSS_BORDER, cam.y + H + 40);
  if (hellBottom > hellTop) {
    for (let i = 0; i < 78; i++) {
      const x = 160 + ((i * 487) % far(6100)),
        y = 80 + ((i * 173) % far(1040));
      if (x < cam.x - 100 || x > cam.x + W + 100 || y < hellTop - 80 || y > hellBottom + 80 || !landClear(x, y, 50)) continue;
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
    for (let i = 0; i < 126; i++) {
      const x = 95 + ((i * 311) % far(6200)),
        y = 55 + ((i * 251) % far(1090));
      if (x < cam.x - 70 || x > cam.x + W + 70 || y < hellTop - 70 || y > hellBottom + 70 || !landClear(x, y, 25)) continue;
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
    ctx.fillText('THE CRIMSON-FROST ABYSS', far(3150), 72);
    ctx.font = 'bold 12px Georgia';
    ctx.fillStyle = '#8fdfff';
    ctx.fillText('WHERE EMBERS FREEZE AND DEMONS STIR', far(3150), 96);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(0, NORTH_EXPANSION);
  let viewL = Math.max(0, Math.floor(cam.x / 64) * 64 - 64),
    viewT = Math.max(0, Math.floor((cam.y - NORTH_EXPANSION) / 64) * 64 - 64);
  let viewR = Math.min(world.w, cam.x + W + 64),
    viewB = Math.min(world.h, cam.y + H - NORTH_EXPANSION + 64);
  let inView = (x, y, pad = 80) => x + pad >= viewL && x - pad <= viewR && y + pad >= viewT && y - pad <= viewB;
  // Seamless terrain is drawn once above, including naturally blended wet soil.
  const smoothBlend = terrainSmooth;
  ctx.fillStyle = '#b9c0c8';
  ctx.font = 'bold 19px Georgia';
  ctx.textAlign = 'center';
  if (inView(far(720), far(1295) - 1200, 140)) ctx.fillText('STORM-WORN PLAINS', far(720), far(1295) - 1200);

  ctx.save();
  ctx.font = 'bold 18px Georgia';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0c77f';
  if (inView(far(3950), far(1810) - 1690, 150)) ctx.fillText('EMBERFALL', far(3950), far(1810) - 1690);
  if (inView(far(4440), far(3095) - 1735, 150)) ctx.fillText('THE ASHEN KEEP', far(4440), far(3095) - 1735);
  ctx.fillStyle = '#b7cad8';
  if (inView(far(3610), far(4340) - 1200, 150)) ctx.fillText('THE DROWNED HOLLOW', far(3610), far(4340) - 1200);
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
      t.x + 175 * t.scale >= cam.x - 10 &&
      t.x - 175 * t.scale <= cam.x + W + 10 &&
      t.y + 30 * t.scale >= cam.y - 10 &&
      t.y - 335 * t.scale <= cam.y + H + 10,
  );
  for (const t of visibleTrees) drawWeirdTree(t);
  drawTradersAndChests(inView);
  // The people of the Keep and of Hearthmere
  for (const n of npcs) if (inView(n.x, n.y, 55)) drawPerson(n);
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
  drawCombat(inView);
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
  for (const a of art) a.above?.();
  drawParty();
  // world boundary
  ctx.strokeStyle = '#17212c';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, OVERWORLD_WIDTH - 8, world.h - 8);
  ctx.restore();
  drawWeather();
  drawLightning();
  drawCloudVeil();
  for (const a of art) a.screen?.();
  drawVignette();
}
