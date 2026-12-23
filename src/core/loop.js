// Frame loop: fixed ticks, interpolation between ticks, background ticking, adaptive quality.
import { supportHeight } from './projection.js';
import { updateAudio } from '../audio/audio.js';
import { followPlayer } from './camera.js';
import { MAX_TICKS_PER_FRAME, TICK } from './constants.js';
import { NET, NET_PARAMS, manualMode } from './session.js';
import { enemyShots, pickups, projectiles, slots, state } from './state.js';
import { update } from './update.js';
import { driveBots } from '../debug/bots.js';
import { debugOn } from '../debug/console.js';
import { frameEnd, frameStart, lap, setFpsExtra } from '../debug/fps.js';
import { netFrame } from '../net/replication.js';
import { guestMotionAt } from '../net/sync.js';
import { H, W, cam, renderQuality, resize, setRenderQuality } from '../render/canvas.js';
import { updateEffects } from '../render/effects.js';
import { updateZoom } from '../render/flight.js';
import { draw } from '../render/scene.js';
import { depthCount } from '../render/depth.js';
import { flushEvents } from '../ui/applyEvents.js';
import { dialogueFrame } from '../ui/dialogue.js';
import { frontSettings, frontierFrame, frontTab } from '../ui/frontierPanel.js';
import { renderHud, updateSkillHud } from '../ui/hud.js';
import { horizonFrame } from '../ui/armillary.js';
import { mapFrame } from '../ui/mapFrame.js';
import { cows, enemies } from '../world/map.js';

let last = 0,
  qualityTime = 0,
  qualitySum = 0,
  qualityFrames = 0,
  qualitySlow = 0, // slow measurements in a row
  qualityCooldown = 8000, // the first seconds of play paint the sprites and the map: they say nothing about the machine
  qualityCeiling = 1,
  qualityFutile = false,
  descent = null, // where a run of steps down began: { from, ceiling, ms }
  qualityClimbed = Infinity, // ms since the picture last got finer
  lastSkillPaint = -100;
let tickAcc = 0;
const prevPos = new WeakMap();
// Everything that moves and is near the view (only that is drawn). Walks the lists without building a new one.
const MARGIN = 700;
function eachMoving(fn) {
  const l = cam.x - MARGIN,
    r = cam.x + W + MARGIN,
    t = cam.y - MARGIN,
    b = cam.y + H + MARGIN;
  for (const s of slots) fn(s.avatar, true, s);
  for (const list of [enemies, cows, projectiles, enemyShots, pickups])
    for (const o of list) if (o.x > l && o.x < r && o.y > t && o.y < b) fn(o, list !== projectiles && list !== enemyShots);
}
function remember(o) {
  let p = prevPos.get(o);
  if (!p) prevPos.set(o, (p = { x: 0, y: 0 }));
  p.x = o.x;
  p.y = o.y;
  p.surfaceId = o.surfaceId;
  if (o.walkCycle !== undefined) {
    p.walkCycle = o.walkCycle;
    p.walkBlend = o.walkBlend;
    p.swordSwing = o.swordSwing;
    p.tp = o.tp;
  }
}
function rememberPositions() {
  eachMoving(remember);
}
// A drawing that stops halfway (an exception) leaves the canvas moved and scaled where it stopped, its save()
// without a restore(): every later frame would land in the wrong place, the view broken for good while the game,
// minimap and music went on. So the frame after one that failed starts from a fresh canvas (resize() resets it).
let drawFailed = false;
// Draw with every moving thing placed between its previous and current tick position (alpha 0..1),
// then put the real simulation positions back. Big jumps (teleport, respawn) are not smoothed.
export function drawInterpolated(alpha) {
  const moved = [],
    poses = [],
    guests = [];
  const now = NET.role === 'host' ? performance.now() : null;
  eachMoving((o, grounded, slot) => {
    const p = prevPos.get(o);
    if (now !== null && slot?.remote) {
      if (slot.sim.dead || o.fallT || (p && p.tp !== o.tp)) return;
      const view = guestMotionAt(o, now);
      if (view) {
        const { x, y, z, walkCycle, walkBlend, alt, jumpT, swordSwing } = o;
        guests.push(o, { x, y, z, walkCycle, walkBlend, alt, jumpT, swordSwing });
        Object.assign(o, view);
        if (x !== view.x || y !== view.y) o.z = supportHeight(o);
        if (p && p.tp === o.tp && p.swordSwing > swordSwing) o.swordSwing = p.swordSwing + (swordSwing - p.swordSwing) * alpha;
        return;
      }
    }
    if (!p) return;
    const dx = o.x - p.x,
      dy = o.y - p.y;
    if (dx * dx + dy * dy > 200 * 200) return;
    // Keep feet in phase with the interpolated root. Never smooth across teleports or a new attack.
    if (
      p.tp === o.tp &&
      Number.isFinite(p.walkCycle) &&
      Number.isFinite(o.walkBlend) &&
      Number.isFinite(p.walkBlend) &&
      Number.isFinite(o.swordSwing) &&
      Math.abs(o.walkCycle - p.walkCycle) < 4
    ) {
      poses.push(o, o.walkCycle, o.walkBlend, o.swordSwing);
      o.walkCycle = p.walkCycle + (o.walkCycle - p.walkCycle) * alpha;
      o.walkBlend = p.walkBlend + (o.walkBlend - p.walkBlend) * alpha;
      if (p.swordSwing > o.swordSwing) o.swordSwing = p.swordSwing + (o.swordSwing - p.swordSwing) * alpha;
    }
    if (!dx && !dy) return;
    moved.push(o, o.x, o.y, o.z, o.surfaceId);
    o.x = p.x + dx * alpha;
    o.y = p.y + dy * alpha;
    if (grounded && (o.z !== undefined || o.surfaceId !== undefined || p.surfaceId !== undefined)) {
      if (p.surfaceId === 'bridge') o.surfaceId = 'bridge';
      o.z = supportHeight(o);
    }
  });
  const cx = cam.x,
    cy = cam.y;
  followPlayer();
  try {
    if (drawFailed) resize();
    drawFailed = true;
    draw();
    drawFailed = false;
  } finally {
    for (let i = 0; i < guests.length; i += 2) Object.assign(guests[i], guests[i + 1]);
    for (let i = 0; i < poses.length; i += 4) {
      poses[i].walkCycle = poses[i + 1];
      poses[i].walkBlend = poses[i + 2];
      poses[i].swordSwing = poses[i + 3];
    }
    for (let i = 0; i < moved.length; i += 5) {
      moved[i].x = moved[i + 1];
      moved[i].y = moved[i + 2];
      if (moved[i].z !== moved[i + 3]) moved[i].z = moved[i + 3];
      if (moved[i].surfaceId !== undefined || moved[i + 4] !== undefined) {
        moved[i].surfaceId = moved[i + 4];
      }
    }
    cam.x = cx;
    cam.y = cy;
  }
}
// Online games: browsers pause requestAnimationFrame in hidden or fully covered windows, which would freeze
// the world for everyone (host) or stop your character (guest). A worker timer (not paused) keeps the
// simulation and network running while hidden; it skips drawing.
let lastRafAt = 0,
  frames = 0,
  overlay = null; // the title and death screens: nothing is drawn behind them
export function loop(ts, background = false) {
  if (manualMode) {
    if (!background) requestAnimationFrame(loop);
    return;
  }
  if (!background) lastRafAt = performance.now();
  // One frame that fails must not stop the game for good (for a host: for everybody).
  try {
    frame(ts, background);
  } finally {
    if (!background) requestAnimationFrame(loop);
  }
}
function frame(ts, background) {
  // Time never runs backwards here. Frames come from requestAnimationFrame, stamped when the frame was due, and online
  // also from the worker timer below (performance.now()): a late frame can carry an earlier time than the timer's last.
  // A negative step swung the camera's zoom through zero (render/flight.js) and froze slow players' pages.
  const elapsed = last ? Math.max(0, ts - last) : 16.67;
  last = Math.max(last, ts);
  const dt = Math.min(elapsed / 1000, 0.1);
  tickAcc += dt;
  let ticks = 0;
  frameStart();
  driveBots(dt);
  while (tickAcc >= TICK && ticks < MAX_TICKS_PER_FRAME) {
    rememberPositions();
    update(TICK);
    flushEvents();
    tickAcc -= TICK;
    ticks++;
  }
  if (ticks === MAX_TICKS_PER_FRAME) tickAcc = Math.min(tickAcc, TICK);
  lap('update');
  netFrame(dt);
  lap('net');
  if (background) return frameEnd(elapsed, ticks);
  updateEffects(dt);
  updateZoom(dt);
  horizonFrame(dt);
  lap('effects');
  renderHud();
  lap('hud');
  mapFrame();
  lap('minimap');
  dialogueFrame(performance.now());
  if (ts - lastSkillPaint >= 65) {
    updateSkillHud();
    lastSkillPaint = ts;
  }
  lap('hud');
  updateAudio();
  lap('audio');
  // Behind the atlas the world is hardly visible: drawing it rarely keeps the map smooth.
  if (
    !debugOn.noworld &&
    overlay.style.display === 'none' &&
    (frontTab !== 'map' || frames++ % 10 === 0)
  )
    drawInterpolated(tickAcc / TICK);
  lap('draw.rest');
  frontierFrame(elapsed);
  lap('panels');
  // Adjust only after sustained slow frames, not isolated spikes. CSS HUD remains full resolution.
  // Resizing clears the canvas, so it is repainted at once (no black frame), and quality only climbs back after a long,
  // clearly fast stretch: going up and down again and again is what made the screen flicker.
  if (state.started && !state.talentsPaused && !state.dead && !state.won && !document.hidden) {
    qualityTime += elapsed;
    // One long frame (the sprites of a new region, the map's sheet) counts as a slow frame, not as a slow stretch: on its
    // own it took the picture down a step, and with the rule on climbing back for good.
    qualitySum += Math.min(elapsed, 100);
    qualityFrames++;
    qualityCooldown = Math.max(0, qualityCooldown - elapsed);
    qualityClimbed += elapsed;
    if (qualityTime >= 1600) {
      const ms = qualitySum / qualityFrames,
        slow = ms > 20.5,
        fast = ms < 17.4,
        auto = frontSettings.quality === 'auto' && qualityCooldown === 0;
      let next = renderQuality;
      qualitySlow = slow ? qualitySlow + 1 : 0;
      if (fast) qualityFutile = false;
      if (frontSettings.quality !== 'auto' || !slow) descent = null;
      // Two slow measurements in a row: arriving somewhere new is slow for a second or two, while its sprites are painted.
      if (auto && qualitySlow > 1 && renderQuality > 0.6 && !qualityFutile) {
        descent ??= { from: renderQuality, ceiling: qualityCeiling, ms };
        next = Math.max(0.6, Math.round(renderQuality * 10 - 1) / 10);
      } else if (auto && slow && descent) {
        // At the coarsest and not a fifth faster than at the start: pixels are not what is slow here (a crowd in Firefox,
        // which draws every shape of every person by itself). Back to the picture it had, until frames are fast again.
        if (ms > descent.ms * 0.8) {
          next = descent.from;
          qualityCeiling = descent.ceiling;
          qualityFutile = true;
        }
        descent = null;
      } else if (auto && fast && renderQuality < qualityCeiling)
        next = Math.min(qualityCeiling, Math.round(renderQuality * 10 + 1) / 10);
      if (next !== renderQuality) {
        const up = next > renderQuality;
        // Climbing back made it slow again: stay at the level that held. (Slow a minute or more later is another place.)
        if (!up && qualityClimbed < 60000) qualityCeiling = next;
        qualityClimbed = up && !qualityFutile ? 0 : Infinity;
        setRenderQuality(next);
        resize();
        drawInterpolated(tickAcc / TICK);
        qualityCooldown = up ? 30000 : 4000;
      }
      qualityTime = 0;
      qualitySum = 0;
      qualityFrames = 0;
    }
  }
  frameEnd(elapsed, ticks);
}

// Runs once at startup, called by main.js.
export function setupLoop() {
  overlay = document.getElementById('overlay');
  updateSkillHud();
  setFpsExtra(() => ({
    quality: renderQuality,
    view: `${W}x${H}`,
    enemies: enemies.length,
    projectiles: projectiles.length,
    enemyShots: enemyShots.length,
    pickups: pickups.length,
    scenery: depthCount(), // upright things sorted into the depth pass (render/depth.js)
  }));
  if (NET_PARAMS.get('mp') && typeof Worker !== 'undefined') {
    const ticker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'], { type: 'text/javascript' })));
    ticker.onmessage = () => {
      const now = performance.now();
      if (now - lastRafAt > 120) loop(now, true);
    };
  }
}
