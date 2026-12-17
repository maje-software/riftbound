// Frontier and wilderness scenery, frontier enemies, weather.
import { decorBuckets, decorCell, glassBorder, shadowBorder, southBorder, sporeBorder, world } from '../core/constants.js';
import { clamp, terrainHash } from '../core/math.js';
import { frontArtRng, terrainSeed } from '../core/seed.js';
import { state } from '../core/state.js';
import { worldBloodAmount } from './blood.js';
import { frontierEncounter, frontierHazards, frontierSites } from './frontier.js';
import { progress } from '../player/progress.js';
import { H, W, cam, ctx } from '../render/canvas.js';
import { terrainCanvas } from '../render/ground.js';
import { discovered, discoveries, wildDecor } from '../world/discoveries.js';
import { regionWeights, regions } from '../world/regions.js';
import { waypoints } from '../world/waypoints.js';

function frontierSprite(id, variant) {
  const c = terrainCanvas(180, 240),
    g = c.getContext('2d');
  g.translate(90, 210);
  const r = () => frontArtRng();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.fillStyle = '#080b1655';
  g.beginPath();
  g.ellipse(0, 4, 72, 18, 0, 0, 6.283);
  g.fill();
  if (id === 'spore') {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 23 + variant * 2,
        h = 54 + (i === 2 ? 91 : 0) + r() * 43,
        w = 18 + r() * 17;
      g.strokeStyle = '#163f40';
      g.lineWidth = 12;
      g.beginPath();
      g.moveTo(x * 0.4, 0);
      g.quadraticCurveTo(x - 12, -h * 0.5, x, -h);
      g.stroke();
      g.strokeStyle = '#478d7d';
      g.lineWidth = 3;
      g.stroke();
      const gr = g.createLinearGradient(x, -h - w, x, -h + 12);
      gr.addColorStop(0, '#abffe0');
      gr.addColorStop(0.45, '#347a83');
      gr.addColorStop(1, '#183345');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(x - w, -h + 4);
      g.bezierCurveTo(x - w * 0.7, -h - w * 1.3, x + w * 0.7, -h - w * 1.3, x + w, -h + 4);
      g.quadraticCurveTo(x, -h + 16, x - w, -h + 4);
      g.fill();
      g.strokeStyle = '#82eaca';
      g.lineWidth = 1.6;
      g.stroke();
      for (let j = -2; j <= 2; j++) {
        g.strokeStyle = '#66c6ae88';
        g.beginPath();
        g.moveTo(x + j * w * 0.3, -h + 9);
        g.lineTo(x + j * w * 0.25, -h + 24 + r() * 16);
        g.stroke();
      }
    }
  } else if (id === 'glass') {
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 20,
        h = 50 + r() * 115,
        w = 10 + r() * 12;
      g.fillStyle = i % 2 ? '#ca8f75' : '#7f6c91';
      g.strokeStyle = '#f4d7af';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x - w, 0);
      g.lineTo(x - w * 0.6, -h * 0.7);
      g.lineTo(x + w * 0.45, -h);
      g.lineTo(x + w, -h * 0.55);
      g.lineTo(x + w * 0.5, 0);
      g.closePath();
      g.fill();
      g.stroke();
      g.strokeStyle = '#f9dfc6aa';
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + w * 0.45, -h);
      g.stroke();
    }
  } else if (id === 'cinder') {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 20,
        h = 65 + r() * 95;
      g.fillStyle = '#241b23';
      g.strokeStyle = '#a34034';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x - 16, 0);
      g.lineTo(x - 10, -h * 0.6);
      g.lineTo(x + 10, -h);
      g.lineTo(x + 20, -h * 0.45);
      g.lineTo(x + 12, 0);
      g.closePath();
      g.fill();
      g.stroke();
      g.strokeStyle = '#ff8a47';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, -8);
      g.lineTo(x + 7, -h * 0.35);
      g.lineTo(x + 2, -h * 0.58);
      g.stroke();
    }
  } else {
    const lean = (variant - 2) * 9;
    g.strokeStyle = '#171e29';
    g.lineWidth = 22;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-15, -56, lean + 12, -110, lean, -184);
    g.stroke();
    g.strokeStyle = '#3c5360';
    g.lineWidth = 6;
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1,
        y = -48 - i * 17,
        x = side * (35 + r() * 40);
      g.strokeStyle = '#1a2936';
      g.lineWidth = 10 - i * 0.6;
      g.beginPath();
      g.moveTo(lean * (i / 8), y);
      g.quadraticCurveTo(x * 0.4, y - 12, x, y - 32 - r() * 20);
      g.stroke();
      g.strokeStyle = variant % 2 ? '#9269b2' : '#4f9e9d';
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = variant % 2 ? '#7550a055' : '#3c7e8955';
      g.beginPath();
      g.ellipse(x, y - 35, 23, 13, side * 0.4, 0, 6.283);
      g.fill();
      g.strokeStyle = '#688d8e88';
      g.beginPath();
      g.moveTo(x, y - 32);
      g.lineTo(x - 4, y + 8);
      g.stroke();
    }
  }
  return c;
}
const frontierSprites = {};
const landmarkSprites = {};
const frontierDecor = [];
export const deepSprites = {};
function makeDeepSprite(reg, v) {
  const c = terrainCanvas(210, 280),
    g = c.getContext('2d');
  g.translate(105, 235);
  const color = reg.color;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const rand = () => terrainHash(Math.floor((v + 1) * 97), ++seed, terrainSeed + reg.id.charCodeAt(0));
  let seed = 0;
  g.fillStyle = '#07081266';
  g.beginPath();
  g.ellipse(0, 6, 74, 19, 0, 0, 6.283);
  g.fill();
  if (reg.id === 'forest' || reg.id === 'plains' || reg.id === 'shadow' || reg.id === 'pale') {
    const pale = reg.id === 'pale',
      plains = reg.id === 'plains',
      trunk = pale ? '#77727d' : plains ? '#5c533d' : '#151424',
      lean = (v - 1.5) * 16,
      tip = -(130 + rand() * 74),
      base = 12 + rand() * 9;
    const bark = g.createLinearGradient(-18, 0, 18, 0);
    bark.addColorStop(0, '#100d17');
    bark.addColorStop(0.55, trunk);
    bark.addColorStop(1, pale ? '#b4afb9' : plains ? '#928263' : '#48404e');
    g.strokeStyle = bark;
    g.lineWidth = base;
    g.beginPath();
    g.moveTo(-7, 1);
    g.bezierCurveTo(22, -45, -28 + lean, -100, lean, tip);
    g.stroke();
    for (let j = 0; j < 7 + (v % 2); j++) {
      const side = (j + v) % 2 ? 1 : -1,
        y = -30 - j * 18 + rand() * 13,
        x = side * (24 + rand() * 65) + lean * 0.4,
        ey = y - 15 - rand() * 42;
      g.strokeStyle = trunk;
      g.lineWidth = 8 - j * 0.65;
      g.beginPath();
      g.moveTo(lean * (j / 7) * 0.7, y);
      g.bezierCurveTo(x * 0.43, y + 8, x * 0.75, ey + 8, x, ey);
      g.stroke();
      g.strokeStyle = pale ? '#b0a7b6aa' : color + '55';
      g.lineWidth = 1.2;
      g.stroke();
      for (let k = 0; k < 2 + (j % 2); k++) {
        const ex = x + side * (4 + rand() * 16),
          ey2 = ey - 7 - rand() * 24;
        g.strokeStyle = trunk;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x * 0.7, ey + 9);
        g.quadraticCurveTo(x, ey + 6, ex, ey2);
        g.stroke();
        if (!pale) {
          const grd = g.createRadialGradient(ex, ey2, 1, ex, ey2, 22);
          grd.addColorStop(0, color + '66');
          grd.addColorStop(1, color + '00');
          g.fillStyle = grd;
          g.fillRect(ex - 22, ey2 - 22, 44, 44);
          g.fillStyle = plains ? '#829a58' : color + '99';
          g.beginPath();
          g.ellipse(ex, ey2, 4 + rand() * 8, 2 + rand() * 5, rand() * 3, 0, 6.283);
          g.fill();
          if (!plains) {
            g.strokeStyle = color + '66';
            g.lineWidth = 0.9;
            g.beginPath();
            g.moveTo(ex, ey2);
            g.quadraticCurveTo(ex + 6, ey2 + 12, ex - 4, ey2 + 15 + rand() * 23);
            g.stroke();
          }
        }
      }
      if (j % 2 === 0) {
        g.strokeStyle = pale ? '#d1ccd188' : color + '55';
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(lean * 0.3, y + 10);
        g.quadraticCurveTo(x * 0.5, y, x * 0.75, ey + 2);
        g.stroke();
      }
    }
    g.strokeStyle = trunk;
    g.lineWidth = 5;
    for (let i = -2; i <= 2; i++) {
      g.beginPath();
      g.moveTo(0, -5);
      g.quadraticCurveTo(i * 12, 2, i * 24 + rand() * 10, 9);
      g.stroke();
    }
    for (let i = 0; i < 15; i++) {
      const y = -rand() * Math.abs(tip),
        x = lean * (-y / Math.abs(tip)) + (rand() - 0.5) * 8;
      g.strokeStyle = pale ? '#d0c9d360' : '#80687e55';
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 3, y - 5 - rand() * 10);
      g.stroke();
    }
  } else if (reg.id === 'spore') {
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 34,
        h = 45 + rand() * 112;
      g.fillStyle = '#153940';
      g.fillRect(x - 4, -h, 8, h);
      const grd = g.createRadialGradient(x, -h, 2, x, -h, 32);
      grd.addColorStop(0, '#dcfff0');
      grd.addColorStop(0.4, color);
      grd.addColorStop(1, '#153e43');
      g.fillStyle = grd;
      g.beginPath();
      g.ellipse(x, -h, 32, 14, 0, 0, 6.283);
      g.fill();
      g.strokeStyle = '#8de9ce77';
      g.lineWidth = 1.2;
      for (let k = -2; k <= 2; k++) {
        g.beginPath();
        g.moveTo(x + k * 10, -h + 8);
        g.lineTo(x + k * 9, -h + 26);
        g.stroke();
      }
    }
  } else {
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 24,
        h = 35 + rand() * 148,
        w = 12 + rand() * 14;
      const grd = g.createLinearGradient(x - w, 0, x + w, -h);
      grd.addColorStop(0, '#16111b');
      grd.addColorStop(0.5, color + '88');
      grd.addColorStop(1, color);
      g.fillStyle = grd;
      g.strokeStyle = color + '88';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x - w, 0);
      g.lineTo(x - w * 0.65, -h * 0.65);
      g.lineTo(x + Math.sin(v + j) * 16, -h);
      g.lineTo(x + w, -h * 0.45);
      g.lineTo(x + w, 0);
      g.closePath();
      g.fill();
      g.stroke();
      g.strokeStyle = '#e7e1f066';
      g.beginPath();
      g.moveTo(x + Math.sin(v + j) * 16, -h);
      g.lineTo(x, -h * 0.36);
      g.lineTo(x - w, 0);
      g.stroke();
    }
  }
  return c;
}
const bloodDeepSprites = {};
function* nearbyDecor() {
  for (let y = Math.floor((cam.y - 100) / decorCell); y <= Math.floor((cam.y + H + 400) / decorCell); y++)
    for (let x = Math.floor((cam.x - 210) / decorCell); x <= Math.floor((cam.x + W + 210) / decorCell); x++)
      yield* decorBuckets.get(x + ',' + y) || [];
}
function drawDeepLand() {
  const t = state.time;
  for (const o of nearbyDecor()) {
    if (o.x < cam.x - 210 || o.x > cam.x + W + 210 || o.y < cam.y - 100 || o.y > cam.y + H + 400) continue;
    const q = o.scale,
      red = worldBloodAmount();
    if (red < 1) ctx.drawImage(deepSprites[o.region][o.variant], o.x - 105 * q, o.y - 235 * q, 210 * q, 280 * q);
    if (red > 0) {
      ctx.save();
      ctx.globalAlpha = red;
      ctx.drawImage(bloodDeepSprites[o.region][o.variant], o.x - 105 * q, o.y - 235 * q, 210 * q, 280 * q);
      ctx.restore();
    }
    if (o.variant === 0) {
      ctx.fillStyle = regions.find((r) => r.id === o.region).color + 'aa';
      ctx.beginPath();
      for (let j = 0; j < 3; j++) {
        const x = o.x + Math.sin(t * 0.8 + o.phase + j * 2) * 34 * q,
          y = o.y - 55 * q - j * 19 - ((t * 12 + j * 23) % 32);
        ctx.moveTo(x + 2, y);
        ctx.arc(x, y, 1.8, 0, 6.283);
      }
      ctx.fill();
    }
  }
  for (const o of discoveries) {
    if (o.x < cam.x - 250 || o.x > cam.x + W + 250 || o.y < cam.y - 180 || o.y > cam.y + H + 260) continue;
    const found = discovered().includes(o.id);
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.fillStyle = '#10101b88';
    ctx.strokeStyle = o.color + '99';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 5, 92, 42, 0, 0, 6.283);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * 6.283) / 6;
      ctx.fillStyle = '#282333';
      ctx.fillRect(Math.cos(a) * 74 - 5, Math.sin(a) * 32 - 5, 10, 10);
    }
    ctx.drawImage(deepSprites[o.region][2], -70, -176, 140, 187);
    ctx.strokeStyle = o.color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = found ? 0.4 : 0.8;
    ctx.beginPath();
    ctx.ellipse(0, -55, 40, 18, t * 0.2, 0, 6.283);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = found ? '#c2bbcb' : o.color;
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px Georgia';
    ctx.fillText(o.name, 0, 47);
    ctx.font = '10px system-ui';
    ctx.fillText(found ? 'DISCOVERED' : o.kind.toUpperCase() + ' · E', 0, 62);
    ctx.restore();
  }
}
export function drawFrontierLand() {
  drawDeepLand();
  if (frontierEncounter.starfall) {
    for (const f of frontierEncounter.starfall.fragments) {
      if (f.got || Math.abs(f.x - cam.x - W / 2) > W / 2 + 80 || Math.abs(f.y - cam.y - H / 2) > H / 2 + 100) continue;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.strokeStyle = '#a5dfff99';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24 + Math.sin(state.time * 4) * 4, 14, 0, 0, 6.283);
      ctx.stroke();
      ctx.fillStyle = '#94c7ff22';
      ctx.fillRect(-6, -100, 12, 100);
      ctx.fillStyle = '#d2f2ff';
      const y = -20 + Math.sin(state.time * 3) * 4;
      ctx.beginPath();
      ctx.moveTo(0, y - 15);
      ctx.lineTo(12, y);
      ctx.lineTo(0, y + 15);
      ctx.lineTo(-12, y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  for (const o of frontierDecor) {
    if (o.x < cam.x - 155 || o.x > cam.x + W + 155 || o.y < cam.y - 40 || o.y > cam.y + H + 340) continue;
    const q = o.scale;
    ctx.drawImage(frontierSprites[o.id][o.variant], o.x - 90 * q, o.y - 210 * q, 180 * q, 240 * q);
  }
  for (const w of waypoints) {
    if (Math.abs(w.x - cam.x - W / 2) > W / 2 + 80 || Math.abs(w.y - cam.y - H / 2) > H / 2 + 100) continue;
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.strokeStyle = progress().waypoints.includes(w.id) ? '#76e8c9' : '#77848a';
    ctx.fillStyle = '#0c2027';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 4, 26, 13, 0, 0, 6.283);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = progress().waypoints.includes(w.id) ? '#94ffdc' : '#788b94';
    const bob = Math.sin(state.time * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(0, -46 + bob);
    ctx.lineTo(12, -25 + bob);
    ctx.lineTo(0, -12 + bob);
    ctx.lineTo(-12, -25 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.font = '10px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(w.name, 0, 29);
    ctx.restore();
  }
  for (const site of frontierSites) {
    if (Math.abs(site.x - cam.x - W / 2) > W / 2 + 450 || Math.abs(site.y - cam.y - H / 2) > H / 2 + 450) continue;
    ctx.save();
    ctx.translate(site.x, site.y);
    ctx.drawImage(landmarkSprites[site.id], -220, -480 + Math.sin(state.time * 0.7) * 5);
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
  const s = frontierSites.find((s) => s.id === e.site),
    r = e.r,
    bob = Math.sin(state.time * 3 + e.seed) * 5;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = '#08071080';
  ctx.beginPath();
  ctx.ellipse(0, 6, r * 1.3, r * 0.5, 0, 0, 6.283);
  ctx.fill();
  ctx.translate(0, -10 - bob);
  ctx.globalAlpha = e.arrival > 0 ? 0.25 + 0.65 * (1 - e.arrival / 1.6) : e.hit > 0 ? 0.6 : 1;
  ctx.strokeStyle = s.color;
  ctx.lineWidth = 2;
  if (e.site === 'spore') {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3,
        w = Math.sin(state.time * 4 + i) * 8;
      ctx.strokeStyle = '#407e66';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      ctx.quadraticCurveTo(Math.cos(a) * r, Math.sin(a) * r + w, Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.3);
      ctx.stroke();
    }
    ctx.fillStyle = '#163d37';
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -6, r * 0.88, r * 0.68, 0, 0, 6.283);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#74e1ab';
    ctx.beginPath();
    ctx.moveTo(-r * 1.2, -r * 0.38);
    ctx.quadraticCurveTo(0, -r * 2, r * 1.2, -r * 0.38);
    ctx.quadraticCurveTo(0, r * 0.2, -r * 1.2, -r * 0.38);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#101d29';
    for (const x of [-7, 7]) {
      ctx.beginPath();
      ctx.arc(x, -5, 3, 0, 6.283);
      ctx.fill();
    }
  } else if (e.site === 'glass') {
    ctx.rotate(Math.sin(state.time * 1.5 + e.seed) * 0.18);
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#b6a2c6';
      ctx.strokeStyle = '#ffd2a0';
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(side * r * 1.9, -r * 1.1);
      ctx.lineTo(side * r * 1.35, r * 0.5);
      ctx.lineTo(side * r * 0.7, r * 0.23);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#3c314e';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.1);
    ctx.lineTo(r * 0.7, 0);
    ctx.lineTo(0, r * 1.1);
    ctx.lineTo(-r * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffdc91';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, 6.283);
    ctx.fill();
  } else {
    ctx.fillStyle = '#33202c';
    ctx.strokeStyle = '#ec7047';
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -r * 0.55);
    ctx.lineTo(-r * 1.05, -r * 1.4);
    ctx.lineTo(-r * 0.3, -r * 0.75);
    ctx.lineTo(r * 0.3, -r * 0.75);
    ctx.lineTo(r * 1.05, -r * 1.4);
    ctx.lineTo(r * 0.7, -r * 0.55);
    ctx.lineTo(r * 0.9, r * 0.7);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.9, r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ff994a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.65);
    ctx.lineTo(-4, -3);
    ctx.lineTo(5, 3);
    ctx.lineTo(0, r * 0.65);
    ctx.stroke();
    ctx.fillStyle = '#ffb16a';
    for (const x of [-8, 8]) ctx.fillRect(x - 2, -r * 0.35, 5, 3);
  }
  if (e.windup > 0) {
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 10, e.site === 'cinder' ? 110 : r + 12, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - e.windup / 0.65));
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#160e1d';
  ctx.fillRect(e.x - r, e.y - r - 28, r * 2, 4);
  ctx.fillStyle = s.color;
  ctx.fillRect(e.x - r, e.y - r - 28, (r * 2 * e.hp) / e.max, 4);
}
export function drawFrontierWeather() {
  for (const h of frontierHazards) {
    ctx.save();
    ctx.globalAlpha = h.hit ? 0.3 : 0.7;
    ctx.fillStyle = h.color + '44';
    ctx.strokeStyle = h.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, 6.283);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r * clamp(h.age / 1.1, 0, 1), 0, 6.283);
    ctx.stroke();
    ctx.restore();
  }
  const red = worldBloodAmount(),
    t = state.time;
  ctx.save();
  const colors = ['#c5d9bb', '#b4d2e8', '#ef91a7', '#b69bdd', '#f8f3ed', '#7ee9bc', '#f9d5a5', '#ff8a4c'];
  for (let region = 0; region < 8; region++) {
    const center = regionWeights(cam.x + W / 2, cam.y + H / 2)[region];
    if (
      center < 0.001 &&
      regionWeights(cam.x, cam.y + H / 2)[region] < 0.001 &&
      regionWeights(cam.x + W, cam.y + H / 2)[region] < 0.001 &&
      regionWeights(cam.x + W / 2, cam.y)[region] < 0.001 &&
      regionWeights(cam.x + W / 2, cam.y + H)[region] < 0.001
    )
      continue;
    const rain = region === 1 || region === 3;
    ctx.fillStyle = red > 0.5 ? '#e34962' : colors[region];
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 1.1;
    const groups = [[], [], []];
    for (let i = 0; i < (rain ? 125 : 72); i++) {
      const x = cam.x + ((i * 167 + region * 41 + t * (rain ? 190 : region === 7 ? 48 : 13)) % (W + 60)) - 30,
        y = cam.y + ((i * 113 + region * 77 + t * (rain ? 295 : 19)) % (H + 60)) - 30,
        w = regionWeights(x, y)[region];
      const band = Math.ceil(w * 3);
      if (band > 0) groups[band - 1].push([x, y, i]);
    }
    for (let band = 1; band <= 3; band++) {
      ctx.globalAlpha = band * (rain ? 0.085 : 0.16);
      ctx.beginPath();
      for (const [x, y, i] of groups[band - 1]) {
        if (rain) {
          ctx.moveTo(x, y);
          ctx.lineTo(x - 7, y + 20);
        } else {
          const r = i % 5 === 0 ? 2.6 : 1.25;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, 6.283);
        }
      }
      if (rain) ctx.stroke();
      else ctx.fill();
    }
  }
  ctx.restore();
}

// Runs once at startup, called by main.js.
export function setupFrontierDraw() {
  for (const id of ['spore', 'glass', 'cinder', 'forest'])
    frontierSprites[id] = Array.from({ length: 5 }, (_, i) => frontierSprite(id, i));
  for (const site of frontierSites) {
    const c = terrainCanvas(440, 360),
      g = c.getContext('2d');
    g.translate(220, 315);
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
      g.fillRect(-205, -310, 410, 330);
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
    landmarkSprites[site.id] = c;
  }
  for (const site of frontierSites) {
    const range =
      site.id === 'cinder'
        ? [100, shadowBorder - 100, southBorder + 100, world.h - 100]
        : site.id === 'spore'
          ? [sporeBorder + 100, glassBorder - 100, 100, world.h - 100]
          : [glassBorder + 100, world.w - 100, 100, world.h - 100];
    for (let i = 0; i < 145; i++) {
      const x = range[0] + frontArtRng() * (range[1] - range[0]),
        y = range[2] + frontArtRng() * (range[3] - range[2]);
      if (Math.hypot(x - site.x, y - site.y) < 470) continue;
      frontierDecor.push({ x, y, id: site.id, variant: i % 5, scale: 0.7 + frontArtRng() * 0.85 });
    }
  }
  frontierDecor.sort((a, b) => a.y - b.y);
  for (const reg of regions) deepSprites[reg.id] = Array.from({ length: 4 }, (_, i) => makeDeepSprite(reg, i));
  for (const reg of regions)
    bloodDeepSprites[reg.id] = deepSprites[reg.id].map((src) => {
      const c = terrainCanvas(src.width, src.height),
        g = c.getContext('2d');
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = '#a90038a6';
      g.fillRect(0, 0, c.width, c.height);
      return c;
    });
  for (const o of wildDecor) {
    const key = Math.floor(o.x / decorCell) + ',' + Math.floor(o.y / decorCell);
    if (!decorBuckets.has(key)) decorBuckets.set(key, []);
    decorBuckets.get(key).push(o);
  }
}
