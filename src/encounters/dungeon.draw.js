// The Verdant Covenant: scene, enemies, portal.
import { heightOf } from '../combat/altitude.js';
import { projectLandscape } from '../render/hills.js';
import { grove } from '../render/regalia.js';
import { DUNGEON_BOUNDS } from '../core/constants.js';
import { clamp, hash2, terrainHash } from '../core/math.js';
import {
  asPlayer,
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
import { dungeon, dungeonInside, dungeonParty, dungeonRooms, dungeonStart } from './dungeon.js';
import { deepSprites } from './frontier.draw.js';
import { lootItems } from '../items/loot.js';
import { drawAbilityFx, drawAfflictions, drawMinions, drawZones } from '../render/abilities.js';
import { H, W, cam, ctx } from '../render/canvas.js';
import { terrainCanvas } from '../render/ground.js';
import { drawClassShot, drawOrigin, drawPlayerOverlay, originPoly } from '../render/players.js';
import { drawSprite } from '../render/sprites.js';
import { createRng } from '../rng.js';
import { enemies } from '../world/map.js';

export function drawPortal(x, y, exit = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#061d14';
  ctx.beginPath();
  ctx.ellipse(0, 8, 47, 24, 0, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = '#7edbb0';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * 6.283) / 8 + state.time * 0.2;
    ctx.strokeStyle = '#39563b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 47, Math.sin(a) * 23);
    ctx.quadraticCurveTo(Math.cos(a) * 55, -25, Math.cos(a) * 26, -72 + Math.sin(a) * 9);
    ctx.stroke();
  }
  ctx.fillStyle = '#b8f5a2';
  ctx.globalAlpha = 0.6 + 0.2 * Math.sin(state.time * 3);
  ctx.beginPath();
  ctx.ellipse(0, -29, 22, 40, 0, 0, 6.283);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.font = 'bold 11px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText(exit ? 'RETURN PORTAL' : 'THE VERDANT COVENANT', 0, 40);
  ctx.restore();
}
let dungeonArt = null;
function getDungeonArt() {
  if (dungeonArt) return dungeonArt;
  const b = DUNGEON_BOUNDS,
    c = terrainCanvas(925, 800),
    g = c.getContext('2d');
  const rng = createRng(89431);
  g.fillStyle = '#162c24';
  g.fillRect(0, 0, c.width, c.height);
  const data = g.getImageData(0, 0, c.width, c.height);
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4,
        n = terrainHash(x, y, 71219),
        v = Math.sin(x * 0.036 + Math.sin(y * 0.025) * 3) * 5 + Math.cos(y * 0.055 + x * 0.013) * 4 + 8 * n;
      data.data[i] = 21 + v;
      data.data[i + 1] = 39 + v * 1.6;
      data.data[i + 2] = 31 + v * 0.85;
    }
  g.putImageData(data, 0, 0);
  for (let i = 0; i < 9000; i++) {
    const x = rng() * 925,
      y = rng() * 800,
      r = 2 + rng() * 8;
    g.fillStyle = ['#25463222', '#39573a44', '#53683b38', '#0a1f1b55', '#7b8b4b22'][i % 5];
    g.beginPath();
    g.ellipse(x, y, r, r * 0.65, 0, 0, 6.283);
    g.fill();
  }
  function pos(x, y) {
    return [(x - b.left) / 4, (y - b.top) / 4];
  }
  const path = [dungeonStart, ...dungeonRooms];
  const [vx, vy] = pos(dungeonRooms[1].x, dungeonRooms[1].y);
  g.lineCap = 'round';
  for (const w of [37, 27, 19]) {
    g.strokeStyle = w === 37 ? '#102f33' : w === 27 ? '#326e70' : '#5e9690';
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(20, 125);
    g.bezierCurveTo(195, 70, 260, 390, vx - 95, vy - 80);
    g.bezierCurveTo(vx + 120, vy - 160, vx + 190, vy + 70, 910, 130);
    g.stroke();
  }
  g.fillStyle = '#83b8a344';
  for (let i = 0; i < 45; i++) {
    const x = 90 + rng() * 740,
      y = 130 + Math.sin(x * 0.015) * 30;
    g.fillRect(x, y, 6, 1);
  }
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const w of [67, 49, 32]) {
    g.strokeStyle = w === 67 ? '#19392b' : w === 49 ? '#446343' : '#607454';
    g.lineWidth = w;
    g.beginPath();
    path.forEach((p, i) => {
      const [x, y] = pos(p.x, p.y);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const [x, y] = pos(dungeonRooms[i].x, dungeonRooms[i].y);
    g.fillStyle = ['#42613a', '#375c60', '#5f6c43'][i];
    g.beginPath();
    g.arc(x, y, 100, 0, 6.283);
    g.fill();
    g.strokeStyle = ['#89bb72', '#79b8d0', '#dbc17b'][i];
    g.lineWidth = 2;
    g.stroke();
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      g.beginPath();
      g.arc(x + Math.cos(a) * 89, y + Math.sin(a) * 89, 4, 0, 6.283);
      g.fillStyle = g.strokeStyle;
      g.fill();
    }
    g.strokeStyle = '#acba7b77';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(x, y, 76, 0, 6.283);
    g.stroke();
  }
  for (let i = 0; i < 180; i++) {
    const x = 15 + rng() * 895,
      y = 15 + rng() * 770;
    if (
      path.some((p) => {
        const [xx, yy] = pos(p.x, p.y);
        return Math.hypot(xx - x, yy - y) < 110;
      })
    )
      continue;
    const r = 5 + rng() * 12;
    g.fillStyle = '#071e17aa';
    g.beginPath();
    g.ellipse(x + 3, y + 3, r * 1.3, r * 0.6, 0, 0, 6.283);
    g.fill();
    g.strokeStyle = '#604632';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x - 3, y - 9, x + 2, y - r * 1.8);
    g.stroke();
    g.fillStyle = i % 3 ? '#3b7651' : '#719f62';
    g.beginPath();
    g.ellipse(x, y - r * 1.4, r, r * 1.25, 0, 0, 6.283);
    g.fill();
    g.fillStyle = '#a5d595';
    g.beginPath();
    g.arc(x - 2, y - r * 1.9, 1.3, 0, 6.283);
    g.fill();
  }
  return (dungeonArt = c);
}
function drawNatureMob(e) {
  const r = e.r,
    t = state.time + e.seed,
    room = dungeonRooms[e.wing],
    c = room.color;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.globalAlpha = e.arrival > 0 ? 0.5 : 1;
  ctx.fillStyle = '#091c17aa';
  ctx.beginPath();
  ctx.ellipse(0, 8, r * 1.2, r * 0.46, 0, 0, 6.283);
  ctx.fill();
  ctx.translate(0, -6 - Math.sin(t * 3) * 3);
  if (e.dungeonBoss) grove(e);
  if (e.dungeonBoss && e.wing === 2) {
    // Original antlered forest demigod, stag body and humanoid torso.
    ctx.scale(1.17, 1.17);
    const ph = e.hp / e.max < 0.34 ? 3 : e.hp / e.max < 0.67 ? 2 : 1,
      leaf = ph === 3 ? '#ffc475' : ph === 2 ? '#9ae8fa' : '#a7d881';
    ctx.fillStyle = '#294937';
    ctx.beginPath();
    ctx.ellipse(0, 16, 71, 32, 0, 0, 6.283);
    ctx.fill();
    const fur = ctx.createLinearGradient(0, -12, 0, 42);
    fur.addColorStop(0, '#a4a776');
    fur.addColorStop(0.4, '#586e43');
    fur.addColorStop(1, '#243b2b');
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, 16, 65, 28, 0, 0, 6.283);
    ctx.fill();
    for (let j = 0; j < 25; j++) {
      const a = j * 2.39996,
        x = Math.cos(a) * 53 * (0.4 + hash2(j, 45) * 0.6),
        y = 14 + Math.sin(a) * 21;
      ctx.strokeStyle = '#d5cf9333';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 3, y + 6);
      ctx.stroke();
    }
    for (let j = 0; j < 7; j++) {
      const a = (j * 6.283) / 7 + t * 0.42,
        x = Math.cos(a) * 85,
        y = Math.sin(a) * 25 - 16;
      ctx.fillStyle = leaf + '99';
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 2.4, a, 0, 6.283);
      ctx.fill();
    }
    for (let s of [-1, 1])
      for (let j = 0; j < 2; j++) {
        ctx.strokeStyle = '#332f24';
        ctx.lineWidth = 13;
        ctx.beginPath();
        ctx.moveTo(s * (20 + j * 26), 22);
        ctx.lineTo(s * (25 + j * 28) + Math.sin(t * 2 + j) * 4, 60);
        ctx.stroke();
      }
    originPoly(
      [
        [-27, 18],
        [-35, -32],
        [-16, -60],
        [18, -60],
        [35, -32],
        [27, 18],
      ],
      '#64774a',
      c,
      3,
    );
    ctx.fillStyle = '#b4a57b';
    ctx.beginPath();
    ctx.ellipse(0, -72, 20, 23, 0, 0, 6.283);
    ctx.fill();
    for (let s of [-1, 1]) {
      ctx.strokeStyle = '#ddc99a';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s * 12, -87);
      ctx.bezierCurveTo(s * 50, -110, s * 30, -139, s * 65, -150);
      ctx.moveTo(s * 39, -117);
      ctx.lineTo(s * 66, -120);
      ctx.moveTo(s * 27, -106);
      ctx.lineTo(s * 12, -130);
      ctx.stroke();
      ctx.strokeStyle = '#62734b';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(s * 26, -42);
      ctx.quadraticCurveTo(s * 61, -34, s * 55, 0 + Math.sin(t * 2) * 8);
      ctx.stroke();
    }
    ctx.strokeStyle = c;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -26, 14 + Math.sin(t * 3) * 3, 0, 6.283);
    ctx.stroke();
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = side * (27 + j * 10),
          y = -110 - j * 10;
        ctx.strokeStyle = '#c7b78a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + side * 10, y - 12);
        ctx.lineTo(x + side * 7, y - 23);
        ctx.stroke();
        ctx.fillStyle = leaf;
        ctx.beginPath();
        ctx.ellipse(x + side * 11, y - 13, 5, 2, -side * 0.6, 0, 6.283);
        ctx.fill();
      }
      originPoly(
        [
          [side * 22, -58],
          [side * 46, -63],
          [side * 59, -42],
          [side * 42, -27],
          [side * 22, -37],
        ],
        '#403d29',
        '#aaab6b',
        2,
      );
      for (let j = 0; j < 4; j++) {
        const x = side * (27 + j * 5);
        ctx.strokeStyle = leaf + 'bb';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, -49);
        ctx.quadraticCurveTo(x + side * 9, -26, x + Math.sin(t * 2 + j) * 6, -8 + j * 4);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -47);
    ctx.lineTo(9, -32);
    ctx.lineTo(0, -16);
    ctx.lineTo(-9, -32);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.fillRect(-10, -77, 6, 3);
    ctx.fillRect(4, -77, 6, 3);
  } else if (e.dungeonBoss && e.wing === 1) {
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + t * 0.7;
      ctx.strokeStyle = i % 2 ? '#9cf8df' : '#8cb9ff';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 45, Math.sin(a) * 55 - 30, 24, 10, a, 0, 4.7);
      ctx.stroke();
    }
    ctx.fillStyle = '#21576b';
    ctx.beginPath();
    ctx.ellipse(0, -25, 36, 51, 0, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(0, -35, 15, 0, 6.283);
    ctx.fill();
  } else {
    const size = e.dungeonBoss ? 1.8 : 1;
    ctx.scale(size, size);
    originPoly(
      [
        [-19, 10],
        [-24, -12],
        [-14, -36],
        [0, -25],
        [17, -40],
        [24, -9],
        [17, 14],
      ],
      e.variant === 1 ? '#345d59' : '#536b3c',
      c,
      2,
    );
    for (let j = 0; j < 4; j++) {
      const a = j * 1.57 + t * 0.7;
      ctx.strokeStyle = '#7e9960';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.quadraticCurveTo(Math.cos(a) * 20, -15, Math.cos(a) * 34, Math.sin(a) * 25 - 8);
      ctx.stroke();
    }
    ctx.fillStyle = c;
    ctx.fillRect(-10, -15, 5, 4);
    ctx.fillRect(5, -15, 5, 4);
  }
  ctx.restore();
  ctx.fillStyle = '#132119';
  ctx.fillRect(e.x - r, e.y - r - 15, r * 2, 5);
  ctx.fillStyle = c;
  ctx.fillRect(e.x - r, e.y - r - 15, (r * 2 * e.hp) / e.max, 5);
  if (e.dungeonBoss) {
    ctx.fillStyle = '#f0e9ca';
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px Georgia';
    ctx.fillText(room.boss, e.x, e.y - r - 22);
  }
}
let dungeonDecor;
export function drawDungeonScene() {
  const b = DUNGEON_BOUNDS;
  ctx.fillStyle = '#091913';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ctx.drawImage(getDungeonArt(), b.left, b.top, b.right - b.left, b.bottom - b.top);
  ctx.strokeStyle = '#1f392b';
  ctx.lineWidth = 20;
  ctx.strokeRect(b.left, b.top, b.right - b.left, b.bottom - b.top);
  for (const o of dungeonDecor) {
    if (Math.abs(o.x - player.x) > W * 0.6 + 200 || Math.abs(o.y - player.y) > H * 0.6 + 250) continue;
    const q = o.scale,
      img = deepSprites[o.kind]?.[o.v];
    if (img) drawSprite(img, o.x, o.y, q);
  }
  drawPortal(dungeonStart.x, dungeonStart.y, true);
  for (let i = 0; i < 3; i++) {
    const r = dungeonRooms[i];
    ctx.textAlign = 'center';
    ctx.font = 'bold 19px Georgia';
    ctx.fillStyle = i === dungeon.stage ? '#f5edbd' : '#a0b49b';
    ctx.fillText(r.name.toUpperCase(), r.x, r.y - 220);
    for (let j = 0; j < 5; j++) {
      const a = (j * 6.283) / 5 + state.time * 0.25,
        x = r.x + Math.cos(a) * 290,
        y = r.y + Math.sin(a) * 290;
      ctx.strokeStyle = r.color + '77';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, 13, 7, a, 0, 6.283);
      ctx.stroke();
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.arc(x, y - 8 - Math.sin(state.time * 2 + j) * 4, 3, 0, 6.283);
      ctx.fill();
    }
    if (i === 2 && dungeon.mode === 'complete') drawPortal(r.x, r.y, true);
  }
  for (const h of dungeon.hazards) {
    const q = clamp(h.age / 1.15, 0, 1);
    ctx.fillStyle = h.hit ? '#b8e59599' : '#63a05d55';
    ctx.strokeStyle = h.kind === 'storm' ? '#9ce5ff' : '#e5e9a1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, 6.283);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r * q, 0, 6.283);
    ctx.stroke();
    if (h.hit)
      for (let k = 0; k < 8; k++) {
        const a = k * 0.785;
        originPoly(
          [
            [h.x + Math.cos(a) * h.r * 0.6, h.y + Math.sin(a) * h.r * 0.6],
            [h.x + Math.cos(a) * h.r * 0.8, h.y + Math.sin(a) * h.r * 0.8 - 25],
            [h.x + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r],
          ],
          '#b8cf7d',
        );
      }
  }
  projectLandscape();
  for (const e of enemies)
    if (e.dungeonMob && e.hp > 0 && Math.abs(e.x - player.x) < W + 300 && Math.abs(e.y - player.y) < H + 300) {
      ctx.save();
      ctx.translate(0, -heightOf(e));
      drawNatureMob(e);
      drawAfflictions(e);
      ctx.restore();
    }
  for (const s of slots)
    if (dungeonInside(s.avatar.x, s.avatar.y))
      asPlayer(s, () => {
        ctx.save();
        ctx.translate(0,-heightOf(s.avatar));
        drawOrigin();
        drawPlayerOverlay(s);
        ctx.restore();
      });
  drawZones(dungeonInside);
  drawMinions(dungeonInside);
  drawAbilityFx(dungeonInside);
  for (const p of projectiles) if (dungeonInside(p.x, p.y)) drawClassShot(p);
  for (const p of enemyShots)
    if (dungeonInside(p.x, p.y)) {
      ctx.fillStyle = p.natureShot ? '#b1e6a1' : '#d7c9e8';
      ctx.beginPath();
      ctx.arc(p.x, p.y-heightOf(p), p.r, 0, 6.283);
      ctx.fill();
    }
  for (const it of pickups)
    if (dungeonInside(it.x, it.y) && it.pid === localSlot.id) {
      ctx.fillStyle = lootItems[it.type]?.color || '#e3cb88';
      ctx.beginPath();
      ctx.arc(it.x, it.y-heightOf(it), 6, 0, 6.283);
      ctx.fill();
    }
  for (const p of particles) {
    if (!dungeonInside(p.x, p.y)) continue;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, 6.283);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  for (const n of damageNumbers) {
    if (!dungeonInside(n.x, n.y)) continue;
    ctx.font = 'bold 15px system-ui';
    ctx.textAlign = 'center';
    ctx.fillStyle = n.color || '#ffdb98';
    ctx.globalAlpha = clamp(n.life / n.max, 0, 1);
    ctx.fillText(n.text, n.x, n.y);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#c9eeb0';
  for (let i = 0; i < 65; i++) {
    const x = (i * 163 + state.time * (8 + (i % 6))) % W,
      y = (i * 239 + Math.sin(state.time + i) * 25) % H;
    ctx.globalAlpha = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(state.time * 2 + i));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
  const r = dungeonRooms[dungeon.stage],
    mx = W - 155,
    my = H - 125;
  ctx.save();
  ctx.fillStyle = '#092018dd';
  ctx.fillRect(mx, my, 135, 105);
  ctx.strokeStyle = '#77b48e';
  ctx.strokeRect(mx, my, 135, 105);
  const mark = (x, y, c, n = 3) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(mx + ((x - b.left) / (b.right - b.left)) * 135, my + ((y - b.top) / (b.bottom - b.top)) * 105, n, 0, 6.283);
    ctx.fill();
  };
  for (let i = 0; i < 3; i++) mark(dungeonRooms[i].x, dungeonRooms[i].y, i === dungeon.stage ? '#f5d686' : '#789883', 4);
  mark(dungeonStart.x, dungeonStart.y, '#7cf0ad');
  for (const s of dungeonParty()) mark(s.avatar.x, s.avatar.y, s === localSlot ? '#fff' : s.color);
  ctx.restore();
}

// Runs once at startup, called by main.js.
export function setupDungeonDraw() {
  dungeonDecor = Array.from({ length: 190 }, (_, i) => {
    const a = i * 2.39996,
      r = 420 + hash2(i, 12) * 300,
      p = dungeonRooms[i % 3];
    return {
      x: clamp(p.x + Math.cos(a) * r, DUNGEON_BOUNDS.left + 100, DUNGEON_BOUNDS.right - 100),
      y: clamp(p.y + Math.sin(a) * r, DUNGEON_BOUNDS.top + 100, DUNGEON_BOUNDS.bottom - 100),
      v: i % 4,
      kind: i % 3 === 0 ? 'spore' : 'forest',
      scale: 0.7 + hash2(i, 51) * 0.65,
    };
  });
}
