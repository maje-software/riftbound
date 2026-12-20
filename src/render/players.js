// Player models, teammate overlays, rings.
import { trialHero } from '../ui/modelTrial.js';
import { drawCampaignHero } from './cantor.js';
import { pinions } from './pinions.js';
import { gesture } from './gesture.js';
import { wingSigil } from '../player/appearance.js';
import { DEATH_DURATION, DOWNED_DURATION, REVIVE_RANGE, REVIVE_TIME } from '../core/constants.js';
import { clamp } from '../core/math.js';
import { curSlot, localSlot, player, state } from '../core/state.js';
import { bladePose } from '../player/combat.js';
import { frontSettings } from '../ui/frontierPanel.js';
import { CLASS_DEFS, classOf } from '../player/origins.js';
import { ctx } from './canvas.js';
import { castPose } from './performance.js';
import { paintHero } from './hero.js';
import { glow, shade } from './landscape.js';

export function originPoly(pts, fill, stroke = '#130e1a', width = 1.3) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

// The casting cue describes an accepted cast. Match weapons to the live contact time,
// keep channels alive past the cue, and remap only the Altar's longer ritual clips.
function articulated(a, t, angle, cue, down, wings) {
  const necro = a.classId === 'necromancer',
    warrior = a.classId === 'warrior',
    ranger = a.classId === 'ranger';
  const blood = a.classId === 'hemomancer' && curSlot.crimson;
  const channel = blood?.stream?.end;
  if (!cue && channel > t) cue = { slot: 1, age: Math.max(0, 3 - channel + t) };
  if (cue?.slot === 1 && blood && !(channel > t) && cue.age > 0.18) cue = null;
  const rig = gesture(a, t, angle, state.dead, cue);
  let age = cue?.age ?? Infinity,
    slot = cue?.slot ?? 0;
  if (warrior && !cue && a.bladeDrill > 0) age = 0.23 - a.bladeDrill;
  const shotAge = t - a.bowAt;
  if (ranger && slot === 0 && shotAge >= 0 && shotAge < 0.57 && (!cue || Math.abs(shotAge - age) < 0.15)) age = shotAge;
  let until = slot === 7 ? 1 : blood && slot === 1 ? 3 : 0.72;
  if (necro) {
    slot = [0, 1, 2, 3, 4, 2, 3, 5][slot] ?? 0;
    const release = slot ? 0.46 : 0.3,
      windup = slot ? 0.13 : 0.075;
    age = age < windup ? release * (age / windup) : release + age - windup;
    until = slot ? 0.99 : 0.76;
  }
  if (wings & 1 && !state.dead) {
    ctx.save();
    ctx.translate(0, -19);
    pinions(ctx, { race: a.raceId, rig, t }, wings, frontSettings.quality === 'low');
    ctx.restore();
  }
  const airborne = a.alt > 0 || a.fallT;
  ctx.translate(0, 15 - rig.saddle + (airborne ? rig.y : 0));
  const guard = warrior ? (a.parryUntil > t ? 1 : rig.cast === 'brace' ? rig.focus : 0) : a.guardUntil > t ? 1 : 0;
  drawCampaignHero(
    ctx,
    a,
    {
      time: t,
      face: rig.face,
      phase: rig.phase,
      run: rig.run,
      hit: rig.hit,
      down,
      slot,
      cast: rig.cast,
      attack: !state.dead && age >= 0 && age < until ? age : -1,
      guard,
      heavy: !!cue?.finisher || rig.cast === 'crush',
      side: a.swingSide || 1,
      ground: airborne || a.mount ? 0 : 0.42,
      riding: !!a.mount,
      dash: rig.dash,
      flight: rig.flight,
      fall: rig.fall,
      trailing: rig.trailing,
      look: rig.look,
      bloodEnergy: blood?.affinity || 0,
      // Velocity relative to aim, so strafing and backing away put the support foot on the right side.
      travelX: Math.cos(rig.face) * rig.dx * rig.dir + Math.sin(rig.face) * rig.dy,
      travelY: Math.cos(rig.face) * rig.dy - Math.sin(rig.face) * rig.dx * rig.dir,
    },
    curSlot === localSlot,
  );
}
export function drawOrigin() {
  const a = player,
    d = classOf(),
    t = state.time;
  const death = state.downed ? 0.55 : state.deathSequence ? clamp(state.deathAge / DEATH_DURATION, 0, 1) : 0;
  const fall = clamp((death - 0.08) / 0.35, 0, 1);
  ctx.save();
  ctx.translate(a.x, a.y);
  if (!a.alt && !a.mount && !a.fallT) {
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
  if (a.guardUntil > t) {
    ctx.strokeStyle = '#e8cc8d88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -3, 26, 23, 0, 0, 6.283);
    ctx.stroke();
  }
  if (a.barrier > 0 && a.barrierUntil > t) {
    ctx.fillStyle = '#7fd4ff22';
    ctx.strokeStyle = '#a8e6ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -12, 32, 37, 0, 0, 6.283);
    ctx.fill();
    ctx.stroke();
  }
  if (a.bannerUntil > t) {
    ctx.strokeStyle = '#ffb36b';
    ctx.beginPath();
    ctx.ellipse(0, 10, 25, 11, 0, 0, 6.283);
    ctx.stroke();
  }
  if (a.emberRegenBuff > 0) {
    ctx.strokeStyle = '#8effad';
    ctx.beginPath();
    ctx.ellipse(0, 8, 22 + Math.sin(t * 5) * 2, 9, 0, 0, 6.283);
    ctx.stroke();
  }
  const sigil = a.wingSigil ?? wingSigil(curSlot.progress);
  const wings = frontSettings.wings ? sigil | (a.alt > 0 ? 1 : 0) : 0;
  const trial = trialHero(a.classId);
  ctx.save();
  ctx.translate(0, -state.rockHop + (trial ? 0 : fall * 8));
  if (!trial) ctx.rotate(fall * 1.45);
  ctx.globalAlpha *=
    (1 - clamp((death - 0.65) / 0.35, 0, 1)) *
    (a.inv > 0 && !state.dead ? 0.92 + 0.08 * Math.sin(t * 12) : 1) *
    (a.stealthUntil > t ? 0.38 : 1);
  const cast = castPose(a, t),
    angle = bladePose().angle;
  if (trial) articulated(a, t, angle, cast, fall, wings);
  else paintHero(ctx, a, t, angle, state.dead, cast, wings, frontSettings.quality === 'low');
  ctx.restore();
  if (death > 0) {
    ctx.globalAlpha = 1 - death;
    ctx.strokeStyle = d.color;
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
// The classes' shots in flight: render/bolts.js.
export { drawClassShot } from './bolts.js';
export function drawSamurai() {
  if (player.classId) {
    drawOrigin();
    return;
  }
  const d = state.downed ? 0.55 : state.deathSequence ? clamp(state.deathAge / DEATH_DURATION, 0, 1) : 0,
    fall = clamp((d - 0.08) / 0.35, 0, 1),
    fade = 1 - clamp((d - 0.6) / 0.4, 0, 1),
    walking = state.dead ? 0 : player.walkBlend,
    step = Math.sin(player.walkCycle) * 3.4 * walking,
    bob = Math.abs(Math.sin(player.walkCycle)) * 1.4 * walking;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.fillStyle = '#02040bb0';
  ctx.beginPath();
  if (!player.alt) ctx.ellipse(1, 10, 19 + fall * 12, 8, 0, 0, 6.283);
  ctx.fill();
  if (player.emberRegenBuff > 0 && !state.dead) {
    ctx.strokeStyle = '#80e8aa99';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 7, 19 + Math.sin(state.time * 5) * 2, 10, 0, 0, 6.283);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(0, -state.rockHop - bob + fall * 8);
  ctx.rotate(fall * 1.45);
  ctx.globalAlpha = fade * (!state.dead && player.inv > 0 && Math.floor(state.time * 18) % 2 === 0 ? 0.45 : 1);
  const flip = Math.cos(player.face) < 0 ? -1 : 1;
  ctx.scale(flip, 1);
  function poly(points, fill, stroke = '#19060b', width = 1.15) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  // ragged split coat, greaves and layered red lacquer armour
  poly(
    [
      [-10, -4],
      [-17, 18],
      [-7, 14],
      [0, 20],
      [8, 13],
      [15, 17],
      [11, -5],
    ],
    '#3b0b19',
  );
  poly(
    [
      [-9, 6],
      [-2, 8],
      [-3, 17 + step],
      [-10, 19 + step],
      [-12, 15 + step],
    ],
    '#241d27',
  );
  poly(
    [
      [2, 8],
      [9, 6],
      [12, 15 - step],
      [8, 19 - step],
      [1, 17 - step],
    ],
    '#241d27',
  );
  poly(
    [
      [-12, -13],
      [-17, -7],
      [-14, 6],
      [-5, 9],
      [5, 9],
      [14, 6],
      [17, -7],
      [10, -13],
    ],
    '#a61e2e',
  );
  poly(
    [
      [-8, -11],
      [8, -11],
      [11, 3],
      [0, 8],
      [-11, 3],
    ],
    '#721321',
    '#ed4b47',
  );
  for (let i = 0; i < 3; i++) {
    const y = -5 + i * 4;
    poly(
      [
        [-9, y],
        [9, y],
        [7, y + 3],
        [-7, y + 3],
      ],
      i % 2 ? '#b82e36' : '#8d1828',
      '#340b15',
      0.8,
    );
  }
  // pointed shoulder pauldrons
  for (const side of [-1, 1]) {
    poly(
      [
        [side * 8, -13],
        [side * 16, -17],
        [side * 21, -11],
        [side * 16, -3],
        [side * 9, -6],
      ],
      '#bc2838',
      '#400914',
    );
    poly(
      [
        [side * 12, -12],
        [side * 19, -10],
        [side * 15, -7],
        [side * 10, -8],
      ],
      '#ed5c4b',
      null,
    );
  }
  // kabuto helmet and horned oni mask
  poly(
    [
      [-12, -20],
      [-9, -29],
      [0, -32],
      [9, -29],
      [12, -20],
      [9, -11],
      [-9, -11],
    ],
    '#8f1526',
    '#23070e',
  );
  poly(
    [
      [-9, -25],
      [-17, -32],
      [-15, -19],
      [-8, -18],
    ],
    '#c24942',
    '#350b13',
  );
  poly(
    [
      [9, -25],
      [17, -32],
      [15, -19],
      [8, -18],
    ],
    '#c24942',
    '#350b13',
  );
  poly(
    [
      [-13, -21],
      [0, -24],
      [13, -21],
      [9, -17],
      [-9, -17],
    ],
    '#d94240',
    '#450a15',
  );
  poly(
    [
      [-8, -18],
      [8, -18],
      [9, -13],
      [4, -9],
      [-4, -9],
      [-9, -13],
    ],
    '#1d111d',
    '#8b2030',
  );
  poly(
    [
      [-7, -16],
      [-2, -15],
      [-3, -13],
      [-7, -14],
    ],
    '#ffb479',
    null,
  );
  poly(
    [
      [7, -16],
      [2, -15],
      [3, -13],
      [7, -14],
    ],
    '#ffb479',
    null,
  );
  poly(
    [
      [-3, -11],
      [-1, -15],
      [1, -15],
      [3, -11],
      [0, -9],
    ],
    '#aa3337',
    null,
  );
  ctx.restore();
  // Azure Hellfrost: a curved ice katana, sweeping through the cast direction.
  if (!state.dead || d < 0.45) {
    ctx.save();
    ctx.translate(0, -state.rockHop - bob - 4 + fall * 9);
    const swing = player.swordSwing / 0.24,
      progress = 1 - swing,
      angle = state.dead ? player.face + fall * 0.7 : bladePose().angle;
    ctx.rotate(angle);
    ctx.globalAlpha = fade;
    if (swing > 0 && !state.dead) {
      ctx.strokeStyle = 'rgba(174,68,255,' + swing * 0.6 + ')';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 43, -player.swingSide * 0.85, player.swingSide * 0.4, player.swingSide < 0);
      ctx.stroke();
    }
    poly(
      [
        [7, -3],
        [20, -3],
        [20, 3],
        [7, 3],
      ],
      '#101825',
      '#47718c',
    );
    for (let k = 9; k < 19; k += 3) {
      ctx.strokeStyle = '#6c9db8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(k, -2);
      ctx.lineTo(k + 2, 2);
      ctx.stroke();
    }
    poly(
      [
        [19, -8],
        [23, -6],
        [23, 6],
        [19, 8],
      ],
      '#231336',
      '#d19aff',
    );
    // Layered purple aura and flowing flame ribbons, continuously animated even at rest.
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [width, color] of [
      [23, '#6a21be22'],
      [15, '#a52aff44'],
      [8, '#b155ff88'],
    ]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(23, -1);
      ctx.quadraticCurveTo(41, -5, 53, -13);
      ctx.stroke();
    }
    for (let k = 0; k < 7; k++) {
      const x = 23 + k * 4.4,
        y = -2 - (x - 23) * 0.28,
        phase = state.time * 11 + k * 1.73,
        flame = 8 + 5 * Math.sin(phase) + 2 * Math.sin(phase * 1.7),
        bend = 4 * Math.sin(phase * 0.7);
      ctx.fillStyle = k % 2 ? '#a33dffb0' : '#6c25e4c0';
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.bezierCurveTo(x - 8 + bend, y - flame * 0.45, x + 3 + bend, y - flame * 0.85, x - 3 + bend, y - flame - 5);
      ctx.bezierCurveTo(x + 11, y - flame * 0.65, x + 4, y - 3, x + 7, y + 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#df9bffba';
      ctx.beginPath();
      ctx.moveTo(x - 2, y);
      ctx.quadraticCurveTo(x + 4, y - flame * 0.55, x + bend, y - flame * 0.75);
      ctx.quadraticCurveTo(x + 8, y - flame * 0.3, x + 4, y);
      ctx.fill();
    }
    for (let k = 0; k < 4; k++) {
      const x = 28 + k * 6,
        y = -1 - (x - 23) * 0.2,
        phase = (state.time * 2.2 + k * 0.31) % 1;
      ctx.fillStyle = `rgba(210,135,255,${(1 - phase) * 0.8})`;
      ctx.beginPath();
      ctx.ellipse(x - 6 * phase, y - 6 - 17 * phase, 1.5, 2.3, 0, 0, 6.283);
      ctx.fill();
    }
    ctx.fillStyle = '#5a21a1';
    ctx.beginPath();
    ctx.moveTo(22, -5);
    ctx.quadraticCurveTo(39, -12, 53, -13);
    ctx.quadraticCurveTo(48, -4, 40, 2);
    ctx.lineTo(22, 4);
    ctx.fill();
    ctx.fillStyle = '#c99aff';
    ctx.beginPath();
    ctx.moveTo(23, 0);
    ctx.quadraticCurveTo(41, -4, 53, -13);
    ctx.quadraticCurveTo(47, -2, 39, 1);
    ctx.lineTo(23, 4);
    ctx.fill();
    ctx.strokeStyle = '#f5dfff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(23, 1);
    ctx.quadraticCurveTo(43, -4, 53, -13);
    ctx.stroke();
    if (player.bladeDrill > 0 && !state.dead) {
      const phase = (state.time * 95) % 7;
      ctx.save();
      ctx.strokeStyle = player.bloodWeapon ? '#ff6689' : '#f3c5ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const x = 24 + k * 6 + phase * 0.6,
          y = -5 - (x - 24) * 0.24;
        ctx.moveTo(x - 2, y + 2);
        ctx.lineTo(x + 1, y - 5);
        ctx.lineTo(x + 4, y + 1);
      }
      ctx.stroke();
      ctx.strokeStyle = player.bloodWeapon ? '#e82e59aa' : '#c150ffcc';
      ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(34 + k * 7, -5 - k * 2, 3, 8, 0, state.time * 26 + k, state.time * 26 + k + 3.8);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }
  if (state.dead && d > 0) {
    const q = clamp((d - 0.25) / 0.75, 0, 1);
    ctx.globalAlpha = (1 - q) * 0.8;
    ctx.strokeStyle = '#a32138';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 8, 10 + q * 48, 5 + q * 21, 0, 0, 6.283);
    ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const a = i * 2.39996,
        rr = 7 + q * (18 + ((i * 13) % 47));
      ctx.fillStyle = i % 3 ? '#a7273e' : '#f6a16c';
      ctx.fillRect(Math.cos(a) * rr, 6 + Math.sin(a) * rr * 0.48 - q * (12 + ((i * 7) % 36)), 2 + (i % 3), 2 + (i % 3));
    }
  }
  ctx.restore();
}
// ---- Co-op presentation: teammates' name tags, revive rings, party frames ---------------------------------
// Runs as the given player (asPlayer), in world coordinates.
export function drawPlayerOverlay(s) {
  const a = s.avatar;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 11px system-ui';
  if (s !== localSlot) {
    ctx.fillStyle = '#000a';
    ctx.fillText(s.name, a.x + 1, a.y - 64);
    ctx.fillStyle = s.color;
    ctx.fillText(s.name, a.x, a.y - 65);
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
  ctx.save();
  ctx.strokeStyle = s.color;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(a.x, a.y + 11, 31, 12, 0, 0, 6.283);
  ctx.stroke();
  ctx.restore();
}
