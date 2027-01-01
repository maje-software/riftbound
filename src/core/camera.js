// Where the camera stands for a player, and moving it there.
import { enemies } from '../world/map.js';
import { vortex, unravelSeconds } from '../world/vortex.js';
import { inAudience, helix, roomAt, throneHeight } from '../world/helix.js';
import { abyss } from '../world/hadal.js';
import { chartPoint, range } from '../world/soundings.js';
import { court, audience, hallAt } from '../world/bloodCourt.js';
import { titan, titanBody } from '../encounters/titan.js';
import { palaces } from '../world/palaces.js';
import { courtSide } from '../world/states.js';
import { keepWeight } from '../world/citadel.js';
import { liftOf, shaftDepth } from '../world/air.js';
import { focus } from './scout.js';
import { DUNGEON_BOUNDS, FAR_ROOMS, MAW_GATE, OVERWORLD_WIDTH, pocketAt, world } from './constants.js';
import { clamp, terrainSmooth } from './math.js';
import { descending, followCliff } from '../world/descent.js';
import { player, slots, state } from './state.js';
import { H, W, cam } from '../render/canvas.js';
import { layerTop } from '../world/layers.js';

// How far east the picture may go. The rooms of the instances lie beyond the edge of the world.
export function cameraRight() {
  if (player.x > FAR_ROOMS) return OVERWORLD_WIDTH + 24600;
  return pocketAt(player.x, player.y) ? DUNGEON_BOUNDS.right : OVERWORLD_WIDTH;
}
// Ease the framing for Orun, Hemon and ORISON. Their upper bodies reach well above the target on the floor.
const framing = { titan: 0, court: 0, orisonX: 0, orisonY: 0 };
const giant = { x: 0, y: 0, z: 0 }; // where Orun was last drawn
const towards = (value, goal, dt) => {
  const next = goal + (value - goal) * Math.exp(-3.2 * dt);
  return Math.abs(next - goal) < 0.002 ? goal : next;
};
const orunStands = () => titan.mode === 'hunt' || titan.mode === 'roam';
export function easeFraming(dt) {
  const realm = pocketAt(player.x, player.y);
  const atCourt = realm === 'hemon';
  // Follow the upper chassis through dashes and keep the hero clear of the skill bar.
  const mech =
    realm === 'helix' &&
    helix.mode === 'battle' &&
    helix.step === 20 &&
    enemies.findLast((e) => e.kind === 'helixMech' && e.model === 6 && e.hp > 0);
  framing.orisonX = mech ? towards(framing.orisonX, clamp((mech.x - player.x) * 0.35, -W * 0.22, W * 0.22), dt) : 0;
  framing.orisonY = mech ? towards(framing.orisonY, clamp((mech.y - player.y - 215) * 0.58 + 86, -H * 0.115, H * 0.22), dt) : 0;
  framing.titan = towards(framing.titan, orunStands() ? 1 : 0, dt);
  framing.court = atCourt ? towards(framing.court, audience() ? 1 : 0, dt) : 0;
}
// Ease out before the hero leaves the fight.
export function titanWeight(p) {
  if (p !== player || !framing.titan) return 0;
  const body = orunStands() && titanBody();
  if (body) Object.assign(giant, { x: body.x, y: body.y, z: body.z || 0 });
  return framing.titan * (1 - terrainSmooth(220, 520, Math.hypot(p.x - giant.x, p.y - giant.y)));
}
// The middle of the court stays in the middle, as far as the window shows all of it.
function courtView(p) {
  const rx = Math.max(0, court.r + 94 - W / 2),
    ry = Math.max(0, court.r + 116 - H / 2);
  return { x: court.x + clamp(p.x - court.x, -rx, rx) - W / 2, y: court.y + clamp(p.y - court.y, -ry, ry) - H / 2 };
}
function hallView(p, hall) {
  const rx = Math.max(0, hall.width + 322 - W / 2),
    ry = Math.max(0, hall.height + 398 - H / 2);
  return { x: clamp(p.x, hall.x - rx, hall.x + rx) - W / 2, y: clamp(p.y - 70, hall.y - ry, hall.y + ry) - H / 2 };
}
function openView(p, realm) {
  const top = layerTop(p.y);
  // Track projected feet, including the entire jump and flight arc. Leave the camera
  // on the last floor for a plunge into the abyss. Scout targets have no height.
  // Let the rider travel down the screen before the camera settles onto the cave floor.
  // Pull sideways with the climber but keep the opposite takeoff edge visible.
  const span = p.dive ? terrainSmooth(0, 0.17, shaftDepth(p)) * terrainSmooth(1, 0.84, shaftDepth(p)) : 0;
  const centre = p.x + (p.dive ? p.dive.x - p.x : 0) * span * Math.min(0.84, W / 900);
  const lag = p.dive
    ? -Math.min(46, H * 0.065) * span
    : p.ropeRide
      ? Math.min(62, H * 0.09) * Math.sin(Math.PI * shaftDepth(p))
      : 0;
  const height = (p.z || 0) + (p.fallT && !p.shaftUntil ? 0 : liftOf(p)) + lag + descending(p);
  const roof = realm && realm !== 'tide' ? Math.min(H * 0.15, 86) : 0;
  let gate = 0,
    hold = 0,
    lift = 0;
  if (p === player) {
    // Raise the view smoothly on the Maw plateau so the spires and labels clear the HUD at the door.
    if (Math.abs(p.x - MAW_GATE.x) < 900)
      gate = (1 - terrainSmooth(240, 900, Math.hypot(p.x - MAW_GATE.x, p.y - MAW_GATE.y))) * H * 0.054;
    hold = keepWeight(p) * Math.min(H * 0.14, 78);
    const weight = titanWeight(p);
    if (weight) lift = weight * clamp(p.y - height - giant.y + giant.z + 275 - H * 0.38, 0, H * 0.17);
  }
  return {
    x: clamp(centre - W / 2, 0, Math.max(0, cameraRight() - W)),
    y: clamp(p.y - H / 2 - height - Math.max(roof, gate, hold, lift), top, top + Math.max(0, world.h - H)),
  };
}
export function cameraFor(p) {
  if (p.unravelAt) {
    const q = clamp((state.time - p.unravelAt) / unravelSeconds, 0, 1);
    return { x: p.x + (vortex.x - p.x) * q - W / 2, y: p.y + (vortex.y - p.y) * q - H / 2 - (p.z || 0) };
  }
  if (helix.mode === 'throne' && inAudience(p)) {
    const c = roomAt();
    return { x: c.x - W / 2, y: c.y - H / 2 - 144 - throneHeight(helix.timer) * 0.66 };
  }
  if (p.voyage) {
    const v = p.voyage,
      view = { x: p.x - W / 2 + v.vx * 0.098, y: p.y - H / 2 + v.vy * 0.098 - (v.swim ? 0 : 62) };
    const star = v.metres > 155 && abyss.pack.find((e) => e.kind === 'king');
    if (star) {
      const q = chartPoint(p);
      // Look into the fight as the monster rises, leaving space above its crown for the health bar.
      const f =
        terrainSmooth(155, 177, v.metres) *
        terrainSmooth(0, 1.2, state.time - star.born) *
        (1 - terrainSmooth(830, 1110, range(q, star))) *
        (star.dead ? 1 - terrainSmooth(0, 1.37, state.time - star.dead) : 1);
      view.x += f * clamp((star.x - q.x) * 0.44, -W * 0.27, W * 0.27);
      view.y += f * clamp((star.y - q.y) * 0.52 - 78, -H * 0.265, H * 0.2);
    }
    return view;
  }
  // Leave room for the bosses' silhouettes and overhead warnings without changing the map scout's centre.
  const realm = p === player && pocketAt(p.x, p.y),
    hall = realm === 'hemon' ? hallAt(p) : palaces[courtSide(pocketAt(p.x, p.y))],
    view = hall ? hallView(p, hall) : openView(p, realm);
  // The decks lie at the lower edge of the world, where the picture would otherwise stop.
  if (realm === 'corsair') view.y = p.y - H / 2 - (p.z || 0) - liftOf(p);
  if (realm === 'helix' && helix.mode === 'battle' && helix.step === 20) {
    view.x += framing.orisonX;
    view.y += framing.orisonY;
  }
  if (realm !== 'hemon' || !framing.court) return view;
  const middle = courtView(p);
  return { x: view.x + (middle.x - view.x) * framing.court, y: view.y + (middle.y - view.y) * framing.court };
}
export function followPlayer() {
  for (const s of slots) followCliff(s.avatar, state.time);
  const a = focus();
  Object.assign(cam, cameraFor(a ? { x: a.x, y: a.y + layerTop(player.y) } : player));
}
