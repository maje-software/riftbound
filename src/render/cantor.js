// Draw lit avatars without making the camera wait for material shading or animation. Each avatar owns its last pose.
import CantorWorker from './cantor.worker.js?worker&inline';
import { paintPose, paintTile } from './campaignPose.js';
import { bodies } from './ancestry.js';

const actors = new WeakMap();
const lead = {},
  company = {};
function offline(lane) {
  lane.worker?.terminate();
  lane.worker = lane.task = null;
  lane.queue?.clear();
  lane.failed = true;
}
function present(job, frame) {
  const a = job.owner;
  if (a.key !== job.key || a.latest !== job) {
    frame.bitmap?.close?.();
    return;
  }
  a.frame?.bitmap?.close?.();
  a.frame = frame;
  a.latest = null;
}
function pump(lane) {
  if (!lane.worker || lane.task) return;
  while (lane.queue.size) {
    const job = lane.queue.values().next().value;
    lane.queue.delete(job.owner);
    if (job !== job.owner.latest || performance.now() - job.at > 200) continue;
    lane.task = job;
    lane.sent = performance.now();
    try {
      lane.worker.postMessage(job.pose);
    } catch {
      offline(lane);
    }
    break;
  }
}
function start(lane) {
  if (typeof OffscreenCanvas === 'undefined' || !OffscreenCanvas.prototype.transferToImageBitmap) return offline(lane);
  try {
    const worker = (lane.worker = new CantorWorker());
    lane.queue = new Map();
    worker.onmessage = ({ data }) => {
      if (worker !== lane.worker) return data.bitmap.close();
      lane.cost = lane.cost ? lane.cost * 0.86 + 0.14 * data.cost : data.cost;
      present(lane.task, data);
      lane.task = null;
      pump(lane);
    };
    worker.onerror = (e) => {
      e.preventDefault();
      offline(lane);
    };
    worker.onmessageerror = () => offline(lane);
  } catch {
    offline(lane);
  }
}
function outfit(a, bloodEnergy) {
  // Never transfer live world references or an item's callbacks into a worker.
  const { classId, raceId, bodyId, styleCode } = a;
  const look = {};
  for (const part of ['head', 'chest', 'shoulders', 'mainhand', 'offhand']) {
    const item = a.look?.[part];
    if (!item) continue;
    const { id, rarity, name, weapon } = item;
    look[part] = { id, rarity, name, weapon, enchant: !!item.enchant };
  }
  return { classId, raceId, bodyId, styleCode, bloodEnergy, look };
}

const neutral = { time: 0, face: 1, phase: 0, run: 0, hit: 0, down: 0, attack: -1, guard: 0, slot: 0, elev: 0.34, ground: 0 };
export function drawCampaignStill(g, avatar, pose) {
  return paintPose(g, { ...neutral, ...pose, hero: outfit(avatar, pose.bloodEnergy) });
}
export function drawCampaignHero(g, avatar, pose, local = true) {
  const lane = local ? lead : company;
  if (!lane.worker && !lane.failed) start(lane);
  if (lane.task && performance.now() - lane.sent > 1500) offline(lane);
  let actor = actors.get(avatar);
  if (!actor) {
    actor = {};
    actors.set(avatar, actor);
  }
  const key = [
    avatar.classId,
    avatar.raceId,
    avatar.bodyId,
    avatar.styleCode,
    avatar.look?.head?.name,
    avatar.look?.shoulders?.name,
    avatar.look?.chest?.name,
    avatar.look?.mainhand?.name,
  ].join('/');
  const changedActor = key !== actor.key;
  actor.key = key;
  const moving =
    pose.run > 0.01 || pose.down > 0 || pose.attack >= 0 || pose.hit > 0 || pose.flight > 0 || pose.fall > 0 || pose.dash > 0;
  const tr = g.getTransform();
  const scale = Math.hypot(tr.a, tr.b);
  const portrait = !!avatar.posedForPortrait || scale > 2.45;
  const previous = actor.request;
  const age = pose.time - (previous?.time ?? -100);
  // Avoid switching geometry every other frame when a zoom is near the detail boundary.
  if (lane.cost > 26 || lane.failed) actor.budgetMode = true;
  else if (lane.cost < 11 && scale < 1.24) actor.budgetMode = false;
  const detail = portrait ? 4 : !local || scale < 1.05 ? 2 : scale < 1.4 || actor.budgetMode ? 3 : 4;
  const changed =
    !previous ||
    (pose.slot ?? 0) !== previous.slot ||
    pose.attack >= 0 !== previous.attack >= 0 ||
    pose.guard > 0 !== previous.guard > 0 ||
    pose.down > 0 !== previous.down > 0 ||
    pose.ground > 0 !== previous.ground > 0 ||
    Math.abs(pose.run - previous.run) > 0.3;
  const fast = moving || Math.abs(pose.face - previous?.face) > 0.05;
  const hz = lane.worker ? (fast ? (local ? 60 : 30) : local ? 18 : 12) : fast ? (local ? 24 : 14) : 9;
  // Never replace the in-flight job of an actor: otherwise a fast display starves a slow renderer.
  if (changedActor || !actor.frame || (lane.task?.owner !== actor && (age < 0 || changed || age >= 1 / hz - 0.001))) {
    const p = { ...neutral, ...pose, hero: outfit(avatar, pose.bloodEnergy), screenScale: scale, detail };
    const job = (actor.latest = { key, owner: actor, pose: p, at: performance.now() });
    actor.request = p;
    if (lane.worker && actor.frame && !changedActor) {
      // Overwrite queued poses in place. Other party members still get a turn.
      lane.queue.set(actor, job);
      pump(lane);
    } else {
      // The first visible frame is immediate. Reuse the same tile if local workers are blocked.
      actor.scratch ??= document.createElement('canvas');
      if (!portrait) p.detail = Math.min(p.detail, 3);
      present(job, { ...paintTile(actor.scratch, p), bitmap: actor.scratch });
    }
  }
  const frame = actor.frame;
  const [w, h] = bodies[avatar.raceId] || bodies.human;
  const x = (1 + (w - 1) * 0.75) * (avatar.bodyId === 'female' ? 0.96 : 1);
  g.drawImage(frame.bitmap, frame.x * x, frame.y * h, frame.w * x, frame.h * h);
  actor.lastPalm = frame.points?.palm ? [frame.points.palm[0] * x, frame.points.palm[1] * h] : undefined;
  return actor.lastPalm ? { palm: actor.lastPalm } : {};
}
export function campaignPalm(avatar) {
  return actors.get(avatar)?.lastPalm;
}
// Release graphics on permanent navigation. A cached page can be restored intact.
if (typeof window !== 'undefined')
  window.addEventListener('pagehide', ({ persisted }) => {
    if (persisted) return;
    offline(lead);
    offline(company);
  });
