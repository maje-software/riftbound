// Defenders, incoming blows and villagers ducking into cover, anchored to the same height as their streets.
import { enemies } from '../world/map.js';
import { state, player } from '../core/state.js';
import { markOf } from '../quests/talk.js';
import { roadPatrol, watch } from '../encounters/watch.js';
import { SWING as COMPANY_SWING } from '../enemies/companies.js';
import { SWING } from '../enemies/soldiers.js';
import { terrainZ } from '../world/elevation.js';
import { provinces } from '../world/provinces.js';
import { ctx } from './canvas.js';
import { paintProvincial } from './provinces.js';
import { disputeSoldier } from './disputes.js';

// The same longbow companies that fought on the fronts now move along the roads.
// Keep the pose object across frames for distance-based footfalls. Target height is relative to the shooter's ground.
const archers = new Map();
function drawPatrol(id, n, recent, now) {
  let actor = archers.get(id);
  if (!actor) {
    actor = { role: 'archer', side: n.side, friend: true, hp: 1, max: 1 };
    archers.set(id, actor);
  }
  const z = terrainZ(n.x, n.y),
    last = recent.findLast((v) => v.guard === id && now - v.at < 0.65);
  actor.x = n.x;
  actor.y = n.y;
  actor.face = last ? Math.atan2(last.y - n.y, last.x - n.x) : n.face;
  actor.swing = last ? Math.max(0, COMPANY_SWING - (now - last.at)) : 0; // drawn as a longbow of the companies
  if (actor.swing) {
    actor.tx = last.x;
    actor.ty = last.y - terrainZ(last.x, last.y) + z;
  }
  ctx.save();
  ctx.translate(0, -z);
  disputeSoldier(actor);
  ctx.restore();
}

// The living bodies of every post, gathered once a frame: post -> Map(civic id -> enemy).
const posts = new Map();
function muster() {
  for (const bodies of posts.values()) bodies.clear();
  for (const e of enemies) {
    if (!e.post || !e.civic || e.hp <= 0) continue;
    let bodies = posts.get(e.post);
    if (!bodies) posts.set(e.post, (bodies = new Map()));
    bodies.set(e.civic, e);
  }
}
export function drawWatch(inView) {
  const now = state.time;
  let gathered = false;
  for (const p of provinces) {
    if (!inView(p.x, p.y, p.r + 295)) continue;
    if (!gathered) {
      muster();
      gathered = true;
    }
    const bodies = posts.get(p.id);
    if (!bodies?.size) continue;
    const recent = watch.volleys.filter((v) => v.post === p.id && now - v.at < 1.6);
    for (const n of roadPatrol(p)) {
      const body = bodies.get(n.id);
      if (body && inView(n.x, n.y, 170)) drawPatrol(n.id, body, recent, now);
    }
    for (const n of p.citizens) drawKeeper(p, n, bodies.get(n.id), recent, now, inView);
    for (const n of p.guards) drawKeeper(p, n, bodies.get(n.id), recent, now, inView);
  }
}
function drawKeeper(p, n, body, recent, now, inView) {
  // Room for a shot that starts outside the view.
  if (!body || !inView(n.x, n.y - terrainZ(n.x, n.y), 360)) return;
  const g = n.role === 'guard';
  const last =
    body.swing > 0
      ? { x: body.tx, y: body.ty, at: now - SWING + body.swing }
      : g
        ? recent.findLast((v) => v.guard === n.id)
        : recent.at(-1);
  const t = last ? Math.max(0, now - last.at) : 2;
  const face = last ? Math.atan2(last.y - n.y, last.x - n.x) : Math.atan2(n.y - p.y, n.x - p.x);
  const recoil = g ? (last?.hit ? 10 : 4) * Math.max(0, 1 - 3 * t) : last ? Math.min(1, (1.6 - t) * 3, t * 8 + 0.32) * 24 : 0;
  const x = n.x - Math.cos(face) * recoil,
    y = n.y - Math.sin(face) * recoil;
  paintProvincial({ ...n, x, y, face, alert: !!last, blocking: !!last?.hit, swing: t < 0.45 ? t / 0.45 : 0 });
  const fy = y - terrainZ(x, y);
  ctx.save();
  const mark = !g && body.friend && markOf(n, true);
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
