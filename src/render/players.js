// Player models, teammate overlays, rings.
import { descending } from '../world/descent.js';
import { combatFocus, separation, crest } from './combatFocus.js';
import { mantle } from './mantle.js';
import { liftOf } from '../world/air.js';
import { wingSigil } from '../player/appearance.js';
import { DEATH_DURATION, DOWNED_DURATION, REVIVE_RANGE, REVIVE_TIME } from '../core/constants.js';
import { clamp } from '../core/math.js';
import { curSlot, localSlot, player, slots, state } from '../core/state.js';
import { bladePose } from '../player/combat.js';
import { classOf } from '../player/origins.js';
import { ctx, cam, W, inView } from './canvas.js';
import { TownLabels } from './nameplates.js';
import { spellWake } from './afterglow.js';
import { castPose } from './performance.js';
import { paintHero } from './hero.js';
import { glow, shade } from './landscape.js';
import { frontSettings } from '../save/settings.js';

// The hero of the current slot. One without a class (a test ally) looks like a warrior.
export function drawOrigin(ride) {
  const a = player,
    d = classOf(),
    t = state.time;
  const death = state.downed ? 0.55 : state.deathSequence ? clamp(state.deathAge / DEATH_DURATION, 0, 1) : 0;
  const fall = clamp((death - 0.08) / 0.35, 0, 1);
  ctx.save();
  ctx.translate(a.x, a.y - (a.cable ? liftOf(a) : 0));
  if (!a.alt && !a.mount && !a.fallT && !descending(a) && !a.jumpT) {
    shade(0, 14, 28, 10);
    if (!death && curSlot === localSlot) {
      ctx.beginPath();
      ctx.ellipse(0, 12, 29, 11, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#c1ff9ccc';
      ctx.stroke();
    }
    if (a.dash > 0) {
      for (let i = 1; i <= 6; i++) {
        glow(-i * a.dashX * 10, -i * a.dashY * 10 - 6, 28 - i, d.color, 0.62 - i * 0.08);
      }
    }
  }
  if (a.bannerUntil > t) {
    ctx.strokeStyle = '#ffb36b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 10, 25, 11, 0, 0, 6.283);
    ctx.stroke();
  }
  if (a.emberRegenBuff > 0) {
    ctx.strokeStyle = '#8effad';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 8, 22 + Math.sin(t * 5) * 2, 9, 0, 0, 6.283);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(0, (ride ? 0 : -state.rockHop) + fall * 8);
  ctx.rotate(fall * 1.45);
  ctx.globalAlpha *=
    (1 - clamp((death - 0.65) / 0.35, 0, 1)) *
    (a.inv > 0 && !state.dead ? 0.92 + 0.08 * Math.sin(t * 12) : 1) *
    (a.stealthUntil > t ? 0.38 : 1);
  const focus = death ? 0 : combatFocus();
  if (focus) separation(focus);
  const sigil = a.wingSigil ?? wingSigil(curSlot.progress);
  const wings = frontSettings.wings ? sigil | (a.alt > 0 ? 1 : 0) : 0;
  const act = castPose(a, t);
  if (!death) mantle(ctx, a, t, frontSettings.quality === 'low');
  if (!state.dead) spellWake(ctx, a, act, frontSettings.quality === 'low');
  paintHero(ctx, a, t, bladePose().angle, state.dead, act, wings, frontSettings.quality === 'low', ride);
  if (focus) crest(focus);
  ctx.restore();
  if (death > 0) {
    ctx.globalAlpha = 1 - death;
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 7, 15 + death * 45, 7 + death * 20, 0, 0, 6.283);
    ctx.stroke();
    for (let i = 0; i < 15; i++) {
      const q = i * 2.4;
      ctx.fillStyle = d.color;
      ctx.fillRect(Math.cos(q) * death * 55, Math.sin(q) * death * 38 - death * 24, 3, 3);
    }
  }
  ctx.restore();
}
// ---- Co-op presentation: teammates' name tags, revive rings, party frames ---------------------------------
const nameFont = 'bold 11px system-ui';
const nameLift = (a) => liftOf(a) + (a.mount ? 42 : 0);

// Reserve the same projected coordinates the party pass will actually paint.
// A camera in a dungeon, a boat or a shaft retains its own ordering.
export function townLabels() {
  const labels = new TownLabels(cam.x, cam.y, W);
  for (const s of slots) {
    const a = s.avatar;
    if (a.voyage || a.fallT || a.dive) continue;
    const y = a.y - (a.z || 0) - descending(a) - nameLift(a);
    if (!inView(a.x, y, 210)) continue;
    labels.protect(a.x, y, 27, 61, 19);
    if (s !== localSlot) labels.party.set(s, y - 65);
  }
  if (labels.party.size) {
    ctx.save();
    ctx.font = nameFont;
    for (const [s, y] of labels.party) {
      const width = ctx.measureText(s.name).width;
      labels.party.set(s, labels.place(s.avatar.x, y, width, 13, 4).dy);
    }
    ctx.restore();
  }
  return labels;
}
// Runs as the given player (asPlayer), in world coordinates.
export function drawPlayerOverlay(s, offset = 0) {
  const a = s.avatar;
  if (a.fallT) return;
  ctx.save();
  ctx.translate(0, -nameLift(a));
  ctx.textAlign = 'center';
  ctx.font = nameFont;
  if (s !== localSlot) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = '#0c0b1f';
    ctx.strokeText(s.name, a.x, a.y - 65 + offset);
    ctx.fillStyle = s.color;
    ctx.fillText(s.name, a.x, a.y - 65 + offset);
  }
  if (s.sim.downed) {
    const left = Math.max(0, DOWNED_DURATION - s.sim.downedAge),
      p = clamp(s.sim.reviveProgress / REVIVE_TIME, 0, 1);
    ctx.strokeStyle = '#ffffff33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(a.x, a.y, REVIVE_RANGE * 0.55, 0, 6.283);
    ctx.stroke();
    if (p > 0) {
      ctx.strokeStyle = '#8bffbd';
      ctx.beginPath();
      ctx.arc(a.x, a.y, REVIVE_RANGE * 0.55, -Math.PI / 2, -Math.PI / 2 + p * 6.283);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd0d8';
    ctx.font = 'bold 10px system-ui';
    ctx.fillText(
      s === localSlot ? `DOWN · ${Math.ceil(left)}s · WAIT FOR A TEAMMATE` : `DOWN · ${Math.ceil(left)}s · STAND HERE TO REVIVE`,
      a.x,
      a.y + 34,
    );
  }
  ctx.restore();
}
export function drawPlayerRing(s) {
  const a = s.avatar;
  if (a.fallT) return;
  ctx.save();
  if (a.cable) ctx.translate(0, -liftOf(a));
  ctx.strokeStyle = '#100b20';
  ctx.globalAlpha = 0.82;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.ellipse(a.x, a.y + 11, 31, 12, 0, 0, 6.283);
  ctx.stroke();
  ctx.strokeStyle = s.color;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}
