// Palace interiors are continuous street-scale rooms, sharing the normal camera, avatars, dialogue and party depth.
import { war } from '../encounters/war.js';
import { seal } from './heraldry.js';
import { openView } from './effects.js';
import { pocketAt } from '../core/constants.js';
import { slots, state } from '../core/state.js';
import { courtSide } from '../world/states.js';
import { palaces } from '../world/palaces.js';
import { ctx, inView } from './canvas.js';
import { drawBloodMagic, drawSworn } from './crimson.js';
import { drawLocalDepth } from './depth.js';
import { drawCombat, drawMember, drawParty } from './actors.js';
import { drawPeople } from './quests.js';
import { palaceFloor, palaceObjects } from './palace.js';
import { disputeGround, disputeObjects } from './disputes.js';
export const civicScene = (id) => courtSide(id) || id === 'isle' || id === 'weir';
function glints(side) {
  const hall = palaces[side],
    t = state.time;
  ctx.save();
  ctx.fillStyle = side === 'sun' ? '#fff0a6' : '#acfdfd';
  for (const o of hall.features) {
    if (!inView(o.x, o.y)) continue;
    const x = o.x,
      y = o.y - 44 + Math.sin(t * 2.5) * 3;
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 7;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 2 : 6;
      ctx.lineTo(x + Math.cos((i * Math.PI) / 4) * r, y + Math.sin((i * Math.PI) / 4) * r * 1.4);
    }
    ctx.fill();
  }
  ctx.restore();
}
let seenSide = '',
  lastPledge,
  oathTime = -10;
function audience(side) {
  const t = state.time;
  if (side === seenSide && war.pledge === side && !lastPledge) oathTime = t;
  if (side !== seenSide || !war.pledge || oathTime > t) oathTime = -10;
  lastPledge = war.pledge;
  seenSide = side;
  const u = (t - oathTime) / 3.4;
  if (u < 0 || u >= 1) return;
  const tint = side === 'sun' ? '#ffe08a' : '#a9fbfa';
  const throne = palaces[side].throne;
  ctx.save();
  ctx.translate(throne.x, throne.y + 63);
  ctx.globalAlpha = Math.sin(Math.PI * u) * 0.88;
  ctx.shadowColor = tint;
  ctx.shadowBlur = 9;
  ctx.strokeStyle = tint;
  ctx.fillStyle = tint;
  for (let i = 0; i < 2; i++) {
    const r = 54 + 124 * u + 11 * i;
    ctx.lineWidth = 2 - i;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4 + u * 1.8;
    const x = Math.cos(a) * (75 + 38 * Math.sin(i)),
      y = Math.sin(a) * 41 - u * (88 + ((i * 31) % 114));
    ctx.fillRect(x, y, 2.3, 3.7);
  }
  seal(ctx, side, 0, -157 - 60 * u, 47 + 30 * u, tint);
  ctx.restore();
}
export function drawCivicScene(realm) {
  const side = courtSide(realm);
  openView(ctx);
  if (side) palaceFloor(side);
  else disputeGround(realm);
  if (side) drawSworn();
  drawLocalDepth((enqueue) => {
    if (side) {
      palaceObjects(side, enqueue);
      enqueue(palaces[side].throne.y, () => drawPeople());
      for (const s of slots) if (pocketAt(s.avatar.x, s.avatar.y) === realm) enqueue(s.avatar.y, drawMember, s);
    } else disputeObjects(realm, enqueue);
  });
  drawCombat(inView);
  if (side) {
    drawBloodMagic();
    glints(side);
    audience(side);
  } else drawParty();
  ctx.restore();
}
