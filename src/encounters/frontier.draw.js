// The three frontier expeditions: the landmark of each site, its creatures and the places where the ground breaks open.
import { clamp } from '../core/math.js';
import { state } from '../core/state.js';
import { H, W, cam, ctx } from '../render/canvas.js';
import { drawSprite, finishSprite, startSprite } from '../render/sprites.js';
import { terrainZ } from '../world/elevation.js';
import { paintExpeditionFoe } from './frontierFoes.draw.js';
import { RUPTURE, frontierHazards, frontierSites } from './frontier.js';

const landmarkSprites = {};
export function drawFrontierLand() {
  for (const site of frontierSites) {
    if (Math.abs(site.x - cam.x - W / 2) > W / 2 + 450 || Math.abs(site.y - cam.y - H / 2) > H / 2 + 450) continue;
    ctx.save();
    ctx.translate(site.x, site.y - terrainZ(site.x, site.y));
    drawSprite(landmarkSprites[site.id], 0, -165 + Math.sin(state.time * 0.7) * 5);
    ctx.strokeStyle = site.color + '55';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 410, 0, 6.283);
    ctx.stroke();
    ctx.strokeStyle = site.color;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + state.time * 0.08;
      ctx.beginPath();
      ctx.arc(0, 0, 110, a, a + 0.45);
      ctx.stroke();
      ctx.save();
      ctx.rotate(a);
      ctx.strokeRect(133, -7, 14, 14);
      ctx.restore();
    }
    ctx.fillStyle = '#0b1020';
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 30, 0, 0, 6.283);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = site.color;
    ctx.beginPath();
    ctx.moveTo(0, -75);
    ctx.lineTo(22, -18);
    ctx.lineTo(0, 10);
    ctx.lineTo(-22, -18);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 18px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText(site.name.toUpperCase(), 0, -96);
    ctx.restore();
  }
}
export function drawFrontierMob(e) {
  const s = frontierSites.find((s) => s.id === e.site);
  if (s) paintExpeditionFoe(e, s.color);
}

// Where the ground is about to break open; bright for as long as it burns.
export function drawFrontierHazards() {
  for (const h of frontierHazards) {
    const open = h.age >= RUPTURE.warns;
    ctx.save();
    ctx.translate(0, -terrainZ(h.x, h.y));
    ctx.globalAlpha = open ? 0.95 : 0.7;
    ctx.fillStyle = h.color + (open ? 'a0' : '44');
    ctx.strokeStyle = h.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, 6.283);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r * clamp(h.age / RUPTURE.warns, 0, 1), 0, 6.283);
    ctx.stroke();
    ctx.restore();
  }
}
// Runs once at startup, called by main.js.
export function setupFrontierDraw() {
  for (const site of frontierSites) {
    const g = startSprite();
    g.lineJoin = 'round';
    const color = site.color;
    g.fillStyle = '#07081270';
    g.beginPath();
    g.ellipse(0, 9, 185, 38, 0, 0, 6.283);
    g.fill();
    const gr = g.createLinearGradient(0, -290, 0, 0);
    gr.addColorStop(0, color);
    gr.addColorStop(0.2, '#38434c');
    gr.addColorStop(1, '#111522');
    g.fillStyle = gr;
    g.strokeStyle = color;
    g.lineWidth = 2;
    if (site.id === 'spore') {
      const glow = g.createRadialGradient(0, -158, 20, 0, -158, 196);
      glow.addColorStop(0, '#71e7b844');
      glow.addColorStop(1, '#71e7b800');
      g.fillStyle = glow;
      g.fillRect(-205, -360, 410, 410);
      for (let i = -3; i <= 3; i++) {
        const x = i * 47,
          h = 170 - Math.abs(i) * 26;
        g.strokeStyle = '#183f43';
        g.lineWidth = 22;
        g.beginPath();
        g.moveTo(x, 1);
        g.bezierCurveTo(x * 1.17, -40, x * 0.65, -h * 0.7, x, -h);
        g.stroke();
        g.strokeStyle = '#79cbb77c';
        g.lineWidth = 2;
        g.stroke();
        for (let j = 0; j < 3; j++) {
          g.strokeStyle = '#285b52';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(x, -j * 24 - 8);
          g.quadraticCurveTo(x + (j % 2 ? -15 : 15), -j * 30 - 18, x + (j % 2 ? -24 : 24), -j * 26 - 28);
          g.stroke();
        }
      }
      const cap = g.createRadialGradient(-42, -218, 7, 0, -125, 172);
      cap.addColorStop(0, '#a9f6d6');
      cap.addColorStop(0.33, '#389e8b');
      cap.addColorStop(0.75, '#1c5b62');
      cap.addColorStop(1, '#153540');
      g.fillStyle = cap;
      g.strokeStyle = '#64e8b5';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-175, -100);
      g.bezierCurveTo(-150, -197, -85, -272, -12, -275);
      g.bezierCurveTo(74, -291, 153, -192, 175, -100);
      for (let i = 6; i >= -6; i--) {
        const x = i * 25;
        g.quadraticCurveTo(x + 12, -78 + Math.abs(i) * 1.7, x, -105 + Math.abs(i) * 0.8);
      }
      g.closePath();
      g.fill();
      g.stroke();
      for (let i = 0; i < 88; i++) {
        const a = i * 2.39996,
          r = Math.sqrt(i / 88),
          x = Math.cos(a) * r * 145,
          y = -160 + Math.sin(a) * r * 65;
        if (y < -105) {
          g.fillStyle = i % 3 ? '#b9ffcf88' : '#d7ffeac9';
          g.beginPath();
          g.ellipse(x, y, 1.4 + (i % 4) * 0.7, 0.8 + (i % 3) * 0.55, a, 0, 6.283);
          g.fill();
        }
      }
      for (let i = -8; i <= 8; i++) {
        const x = i * 19,
          y = -99 + Math.abs(i);
        g.strokeStyle = '#8af1c377';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x - 8, y + 18, x + 7, y + 44, x - 2, y + 50 + ((i * i) % 21));
        g.stroke();
        g.fillStyle = '#b8fbd5';
        g.beginPath();
        g.arc(x - 2, y + 50 + ((i * i) % 21), 1.8, 0, 6.283);
        g.fill();
      }
    } else if (site.id === 'glass') {
      for (let i = -3; i <= 3; i++) {
        const x = i * 47,
          h = 260 - Math.abs(i) * 47;
        g.fillStyle = i % 2 ? '#6b647a' : '#b38276';
        g.beginPath();
        g.moveTo(x - 25, 0);
        g.lineTo(x - 30, -h * 0.65);
        g.lineTo(x + 9, -h);
        g.lineTo(x + 29, -h * 0.55);
        g.lineTo(x + 19, 0);
        g.closePath();
        g.fill();
        g.stroke();
        g.strokeStyle = '#ffdec4';
        g.beginPath();
        g.moveTo(x - 2, 0);
        g.lineTo(x + 9, -h);
        g.stroke();
        g.strokeStyle = color;
      }
      g.fillStyle = '#211a2a';
      g.beginPath();
      g.ellipse(0, -150, 40, 72, 0.15, 0, 6.283);
      g.fill();
      g.stroke();
    } else {
      for (let i = 0; i < 6; i++) {
        const w = 182 - i * 25,
          y = -i * 29;
        g.fillStyle = i % 2 ? '#37232b' : '#281d26';
        g.fillRect(-w, y - 31, w * 2, 30);
        g.strokeRect(-w, y - 31, w * 2, 30);
      }
      g.fillStyle = '#150b16';
      g.beginPath();
      g.moveTo(-65, -176);
      g.lineTo(-47, -258);
      g.lineTo(0, -213);
      g.lineTo(47, -258);
      g.lineTo(65, -176);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = '#ff8b4e';
      g.beginPath();
      g.moveTo(0, -208);
      g.lineTo(23, -174);
      g.lineTo(0, -139);
      g.lineTo(-23, -174);
      g.closePath();
      g.fill();
    }
    landmarkSprites[site.id] = finishSprite();
  }
}
