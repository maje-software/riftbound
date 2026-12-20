// Defenders, incoming blows and villagers ducking into cover, anchored to the same height as their streets.
import { state, player } from '../core/state.js';
import { markOf } from '../quests/talk.js';
import { watch } from '../encounters/watch.js';
import { terrainZ } from '../world/elevation.js';
import { provinces } from '../world/provinces.js';
import { ctx } from './canvas.js';
import { paintProvincial } from './provinces.js';
export function drawWatch(inView) {
  const now = state.time;
  for (const p of provinces) {
    if (!inView(p.x, p.y, p.r + 180)) continue;
    const recent = watch.volleys.filter((v) => v.post === p.id && now - v.at < 1.6);
    for (const n of [...p.citizens, ...p.guards]) {
      const g = n.role === 'guard';
      const last = g ? recent.findLast((v) => v.guard === n.id) : recent.at(-1);
      const t = last ? Math.max(0, now - last.at) : 2;
      const face = last ? Math.atan2(last.y - n.y, last.x - n.x) : Math.atan2(n.y - p.y, n.x - p.x);
      const recoil = g ? (last?.hit ? 10 : 4) * Math.max(0, 1 - 3 * t) : last ? Math.min(1, (1.6 - t) * 3, t * 8 + 0.32) * 24 : 0;
      const x = n.x - Math.cos(face) * recoil,
        y = n.y - Math.sin(face) * recoil;
      paintProvincial({ ...n, x, y, face, alert: !!last, blocking: !!last?.hit, swing: t < 0.45 ? t / 0.45 : 0 });
      const fy = y - terrainZ(x, y);
      ctx.save();
      const mark = !g && markOf({ ...n, side: null });
      if (mark) {
        ctx.textAlign = 'center';
        ctx.font = 'bold 21px Georgia';
        ctx.strokeStyle = '#43220b';
        ctx.lineWidth = 3;
        ctx.fillStyle = '#ffdf65';
        ctx.strokeText(mark, x, fy - 87);
        ctx.fillText(mark, x, fy - 87);
      }
      if (Math.hypot(player.x - x, player.y - y) < 205 || last || mark) {
        ctx.textAlign = 'center';
        ctx.font = 'bold 12px Georgia';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#160f15';
        ctx.fillStyle = last ? '#ffcc76' : g ? '#f5d794' : '#f9edd3';
        const label = last ? (g ? (last.hit ? 'Block!' : 'Loose!') : 'Take cover!') : n.name;
        ctx.strokeText(label, x, fy - 68);
        ctx.fillText(label, x, fy - 68);
      }
      if (g && last && t < 0.4) {
        const u = last.hit ? 1 - t / 0.4 : t / 0.4;
        const point = (q) => [x + (last.x - x) * q, fy - 26 + (last.y - terrainZ(last.x, last.y) - fy) * q - 46 * q * (1 - q)];
        ctx.beginPath();
        ctx.moveTo(...point(Math.max(0, u - 0.12)));
        ctx.lineTo(...point(u));
        ctx.strokeStyle = last.hit ? '#ff744a' : '#ffe8a1';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
