// The residence floor is baked once, with individual furnishings depth-sorted against the party.
import { player, state } from '../core/state.js';
import { palaces } from '../world/palaces.js';
import { ctx, cam, W, H, stillCanvas } from './canvas.js';
import { brass, craft } from './palaceCraft.js';
import { buildHall } from './palaceStone.js';
import { paintFitting, motion, attendant } from './palaceLife.js';

let cache;
function image(w, h, x, y, paint, scale = 1) {
  const art = stillCanvas(Math.ceil(w * scale), Math.ceil(h * scale)),
    g = art.getContext('2d');
  g.scale(scale, scale);
  g.translate(x, y);
  g.lineJoin = g.lineCap = 'round';
  paint(craft(g));
  return { art, w, h, x, y };
}
// Floor shadows and the feet of the sconces never move relative to the room.
function backdrop(b, p, plan) {
  const { g } = b;
  buildHall(b, p, plan);
  g.save();
  g.translate(-plan.x, -plan.y);
  for (const o of plan.props) {
    const tall = o.kind === 'column' || o.kind === 'spire' || o.kind === 'banner';
    if (o.kind === 'rill') {
      g.save();
      g.translate(o.x, o.y);
      paintFitting(b, p, o);
      g.restore();
      continue;
    }
    if (tall) {
      g.save();
      g.translate(o.x, o.y);
      b.poly(b.shade(0, 0, 0, 147, p.ink + '71', p.ink + '00'), [-o.w, 0, o.w, 0, o.w + 30, 160, 30 - o.w, 160]);
      g.restore();
    }
    b.oval('#1b102024', o.x + 5, o.y + 7, o.w * 1.19 + 6, o.d + 10);
    b.oval('#1c112338', o.x, o.y + 5, o.w * 1.12, o.d + 4);
    if (o.kind === 'brazier' || o.kind === 'lamp') b.light(o.x, o.y, 121, p.sky + '92', 0.7);
  }
  g.restore();
}

// A palace holds a large floor texture. Drop it once the traveller has been outside for a while.
function expire() {
  if (!cache.used) {
    cache = undefined;
    return;
  }
  cache.used = false;
  setTimeout(expire, 8000);
}
// Fixed art bounds keep the depth queue small. The light cast by a flame is wider than its bowl.
const overhead = {
  column: 267,
  spire: 309,
  banner: 248,
  throne: 258,
  orange: 173,
  shelf: 195,
  armour: 113,
  chest: 80,
  lotus: 117,
  settee: 74,
  pew: 74,
  fountain: 145,
  chart: 110,
  feast: 110,
  mail: 110,
};
function fitting(o) {
  const shared = ['banner', 'orange', 'lotus', 'feast'].includes(o.kind) ? o.variant : 0;
  const key = o.kind + '_' + o.w + '_' + o.d + '_' + shared;
  const w = o.w + 55,
    top = o.d + (overhead[o.kind] || 165),
    bottom = o.d + 41;
  const reach = o.kind === 'brazier' ? 134 : w;
  return {
    o,
    w,
    key,
    top,
    bottom,
    left: o.x - reach,
    right: o.x + reach,
    north: o.y - Math.max(top, o.kind === 'brazier' ? 221 : 0),
    south: o.y + bottom,
  };
}
function current(side) {
  if (!cache || cache.side !== side) {
    const needExpiry = !cache;
    const plan = palaces[side],
      p = brass(side);
    const width = plan.width + 351,
      top = plan.height + 450,
      bottom = plan.height + 472;
    cache = {
      side,
      plan,
      p,
      furniture: plan.props.filter((o) => o.kind !== 'rill').map(fitting),
      sprites: new Map(),
      hall: image(width * 2, top + bottom, width, top, (b) => backdrop(b, p, plan)),
    };
    if (needExpiry) setTimeout(expire, 8000);
  }
  cache.used = true;
  return cache;
}
function blit(sprite, x, y) {
  ctx.drawImage(sprite.art, x - sprite.x, y - sprite.y, sprite.w, sprite.h);
}
const present = (o, r) => o.x + r >= cam.x && o.x - r <= cam.x + W && o.y + r >= cam.y && o.y - r <= cam.y + H;
export function palaceFloor(side) {
  const { plan, p, hall } = current(side);
  ctx.save();
  ctx.fillStyle = p.coal;
  ctx.fillRect(cam.x - 12, cam.y - 12, W + 24, H + 24);
  blit(hall, plan.x, plan.y);
  const b = craft(ctx);
  const t = state.time;
  // In the eastern gallery a few night moths follow the air over the runnels.
  if (!p.sun) {
    for (const o of plan.props)
      if (o.kind === 'rill' && present(o, 212)) {
        ctx.save();
        ctx.translate(o.x, o.y);
        motion(b, p, o, t);
        ctx.restore();
      }
    for (let i = 0; i < 6; i++) {
      const wing = Math.cos(t * 8.7 + i),
        x = plan.x + (i % 2 ? 258 : -258) + 37 * Math.sin(i * 1.39 + t * 0.54);
      const y = plan.y + Math.sin(i * 4.73 + t * 0.28) * 512 + 13 * Math.cos(i * 3.1 + t);
      b.oval(p.ink + '4e', x + 3, y + 20, 6, 2);
      b.oval(p.glint, x, y, 1.5, 4);
      for (const s of [-1, 1]) {
        const r = 2.7 + 1.9 * wing;
        b.oval(p.trim, x + s * (r + 1), y - 1, r, 4, p.white, 0.9, -s * 0.7);
        b.oval(p.white, x + s * 2, y + 2, r * 0.5, 3);
      }
    }
  }
  for (let i = 0; i < 74; i++) {
    const x = plan.x + ((i * 397) % 1789) - 894 + 15 * Math.sin(t * 0.54 + i * 1.27);
    const y = plan.y - plan.height + 34 + ((i * 49) % 625) - 17 * Math.cos(i + t * 0.93);
    const r = 1.9 * (0.52 + 0.48 * Math.sin(2 * t + i * 5));
    if (r > 0.25) b.oval(p.white, x, y, r, r);
  }
  ctx.restore();
}
function furnishing({ o, key, w, top, bottom }, c, brush) {
  const { p, sprites } = c;
  let sprite = sprites.get(key);
  if (!sprite) {
    sprite = image(w * 2, top + bottom, w, top, (b) => paintFitting(b, p, o), 1.5);
    sprites.set(key, sprite);
  }
  ctx.save();
  ctx.translate(o.x, o.y);
  // Cut away only a blocking foreground object. Keep its foot and shadow legible.
  const dx = Math.abs(player.x - o.x),
    dy = o.y - player.y;
  if (dy > o.d && dy < sprite.y && dx < o.w + 28) {
    const overlap = Math.min(1, (o.w + 28 - dx) / 35, (sprite.y - dy) / 49, (dy - o.d) / 24);
    ctx.globalAlpha *= 1 - 0.73 * overlap;
  }
  blit(sprite, 0, 0);
  motion(brush, p, o, state.time);
  ctx.restore();
}
export function palaceObjects(side, enqueue) {
  const c = current(side);
  const brush = craft(ctx);
  for (const item of c.furniture) {
    if (item.right < cam.x || item.left > cam.x + W || item.north > cam.y + H || item.south < cam.y) continue;
    enqueue(item.o.y + item.o.d * 0.51, () => furnishing(item, c, brush));
  }
  for (const n of c.plan.court) {
    if (!present(n, 83)) continue;
    enqueue(n.y, () => {
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.lineJoin = ctx.lineCap = 'round';
      attendant(brush, c.p, n, state.time, player.x - n.x, player.y - n.y, Math.sign(c.plan.x - n.x) || 1);
      ctx.restore();
    });
  }
}
