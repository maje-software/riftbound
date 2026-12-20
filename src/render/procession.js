// Campaign-wide creature and resident pose atlas. The renderer never writes to actor or combat state.
import HostWorker from './procession.worker.js?worker&inline';
import { ranks, rasterEastern } from './easternArms.js';
import { keeperPose, useKeeperFrames, keeperRigs } from './easternKeepers.js';
import { trialEnabled } from '../ui/modelTrial.js';
import { regionAt } from '../world/regions.js';
import { OVERWORLD_WIDTH, SOUTHLANDS, glassBorder } from '../core/constants.js';
const { sin, cos, PI, round, max, min, abs } = Math,
  tau = 2 * PI;
const frames = new Map(),
  visible = new Map();
let pixels = 0,
  clock = 0;
const dimensions = {
  starfang: [0.84, 69],
  cow: [0.86, 42],
  dogmonkey: [0.78, 60],
  hill: [0.83, 50],
  ironjaw: [0.92, 61],
  briar: [0.8, 49],
  cityPatrol: [0.8, 55],
  sunknight: [0.71, 46],
  moonknight: [0.71, 46],
  sunarcher: [0.71, 47],
  moonarcher: [0.71, 47],
  suncaptain: [0.77, 53],
  mooncaptain: [0.77, 53],
  stalker: [0.66, 40],
  moorStalker: [0.66, 41],
  ashStalker: [0.67, 41],
  mossStalker: [0.69, 42],
  companion: [0.61, 39],
  rareStalker: [0.74, 46],
  prairieProwler: [0.84, 41],
  lynxProwler: [0.86, 42],
  duneProwler: [0.85, 41],
  rimebear: [1.1, 53],
  emberlion: [1.14, 53],
  demon: [0.84, 57],
  demonArcher: [0.85, 57],
  twinflame: [1.1, 74],
  glassRam: [1.13, 57],
  goldhorn: [1.11, 53],
  snowblind: [1.06, 74],
  thornstag: [1.06, 74],
  crystalGolem: [1.28, 81],
  ramSentinel: [1.05, 53],
  galeWraith: [0.98, 60],
  gloomSeer: [0.94, 57],
  caveCrawler: [0.9, 40],
  tollkeeper: [0.87, 87],
  palerider: [0.91, 89],
  lanternjaw: [1.09, 46],
  cinderHound: [1.1, 45],
  scuttler: [0.96, 38],
  urchin: [1, 48],
  millcrab: [1, 42],
  ironLimpet: [1, 40],
  shardling: [1, 44],
  nightglass: [1.17, 86],
  glassmoth: [0.98, 67],
  glim: [1.16, 84],
  swarm: [0.9, 54],
  matronHornet: [1.1, 68],
  skate: [1.04, 54],
  wakeflame: [1.02, 68],
  falsefire: [1.1, 73],
  lightborn: [1.01, 72],
  lenskeeper: [1.05, 77],
  moththief: [1, 72],
  deadknight: [0.99, 68],
  deadlancer: [0.91, 87],
  gravehound: [1.13, 43],
  bonechanter: [1.04, 64],
  bonewyrm: [0.98, 70],
  palecollector: [1.14, 77],
  prismatica: [1.12, 71],
  archer: [0.81, 52],
  brute: [0.94, 60],
  boneguard: [0.83, 52],
  seraph: [1.05, 54],
};
for (const kind of Object.keys(ranks)) dimensions[kind] ??= [0.96, 67];
export function nativeHost(e) {
  return trialEnabled && Object.hasOwn(ranks, e.type);
}
// A short queue of replaceable requests per actor. A slow rasterizer can skip in-between poses,
// but it never accumulates a backlog of old attacks or blocks movement on the main thread.
const pending = new Map(),
  active = new Map(),
  variants = new Map(),
  keepers = new Map();
const maxPixels = 9800000;
let worker,
  worldFromScreen,
  scheduled = false,
  idleTimer = false,
  booted = false;
function accept(job, frame) {
  const { key, pose } = job;
  if (frames.has(key)) {
    frame.canvas.close?.();
    return;
  }
  const kind = pose.kind;
  const entry = { ...frame, key, pose, detail: pose.detail, size: frame.canvas.width * frame.canvas.height };
  if (!variants.has(kind)) variants.set(kind, new Set());
  const group = variants.get(kind);
  entry.anchor = group.size === 0;
  group.add(entry);
  frames.set(key, entry);
  pixels += entry.size;
  // Each model retains one immediately drawable pose, even after crossing the continent.
  let budget = frames.size;
  while (pixels > maxPixels && budget-- > 0) {
    const id = frames.keys().next().value,
      old = frames.get(id);
    frames.delete(id);
    if (old.anchor || old.held) {
      frames.set(id, old);
      continue;
    }
    pixels -= old.size;
    variants.get(old.pose.kind).delete(old);
    old.canvas.close?.();
  }
}
function local(job) {
  const frame = rasterEastern(job.pose, (surface, x, y, w, h, left, top) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(surface, x, y, w, h, 0, 0, w, h);
    return { canvas, left, top };
  });
  accept(job, frame);
}
function fallback() {
  worker?.terminate();
  worker = null;
  for (const job of active.values()) if (!pending.has(job.owner)) pending.set(job.owner, job);
  active.clear();
  pump();
}
function nextJob() {
  let best;
  for (const [owner, job] of pending) {
    if (frames.has(job.key) || active.has(job.key)) {
      pending.delete(owner);
      continue;
    }
    if (!best || job.due < best.due) best = job;
  }
  if (best) {
    pending.delete(best.owner);
    best.owner.served = performance.now();
  }
  return best;
}
function pump() {
  scheduled = false;
  if (!worker) {
    if (idleTimer || !pending.size) return;
    // Browsers blocking blob workers still produce one new frame at a time between paints.
    idleTimer = true;
    function drawOne() {
      idleTimer = false;
      const job = nextJob();
      if (job) local(job);
      pump();
    }
    if (typeof requestIdleCallback === 'function') requestIdleCallback(drawOne, { timeout: 55 });
    else setTimeout(drawOne, 18);
    return;
  }
  while (active.size < (variants.size ? 2 : 3)) {
    const job = nextJob();
    if (!job) return;
    active.set(job.key, job);
    try {
      worker.postMessage({ key: job.key, pose: job.pose });
    } catch {
      fallback();
      return;
    }
  }
}
function request(owner, key, pose, priority) {
  if (active.has(key)) {
    pending.delete(owner);
    return;
  }
  // Preserve the original queue position when a moving actor submits a newer pose. Otherwise
  // newcomers in a large pack could wait forever behind creatures with an old service time.
  const due = (owner.served ??= performance.now() - 200) - priority;
  pending.set(owner, { owner, key, pose, due });
  if (!scheduled) {
    scheduled = true;
    queueMicrotask(pump);
  }
}
function startAtlas() {
  if (booted) return;
  booted = true;
  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
    try {
      worker = new HostWorker();
      worker.onmessage = ({ data }) => {
        const job = active.get(data.key);
        if (!job) {
          data.canvas?.close?.();
          return;
        }
        if (data.failed) {
          fallback();
          return;
        }
        active.delete(data.key);
        accept(job, { canvas: data.canvas, left: data.left, top: data.top });
        pump();
      };
      worker.onerror = fallback;
    } catch {
      worker = null;
    }
  }
  const idle = { step: 0, lift: 0, wind: 0, strike: 0, flinch: 0 };
  // Only prime the nearby pack. The full roster costs too much memory to pre-render.
  const starters = globalThis.__eastTest
    ? ['deadknight', 'deadlancer', 'bonechanter', 'gravehound']
    : ['stalker', 'prairieProwler', 'hill', 'briar'];
  for (const kind of starters) {
    const pose = quantize(kind, 1.92, 0, idle, 2);
    request({}, poseKey(pose), pose, 0);
  }
  if (globalThis.__eastTest)
    for (const id of ['anselm', 'keeper', 'widow']) {
      if (!keeperRigs[id]) continue;
      const pose = keeperPose(id, 0, 0, false, 0);
      request({}, keeperKey(pose), pose, 0);
    }
}
function touch(frame) {
  frames.delete(frame.key);
  frames.set(frame.key, frame);
  return frame;
}
function keeperKey(p) {
  return [p.kind, p.detail, p.tick, p.greet, p.chat].join(':');
}
useKeeperFrames(
  (pose) => {
    startAtlas();
    const key = keeperKey(pose),
      id = pose.kind + pose.detail;
    if (!keepers.has(id)) keepers.set(id, {});
    const owner = keepers.get(id),
      exact = frames.get(key);
    if (pose.detail === 3 && pose.greet && !owner.portrait) {
      const portrait = keeperPose(pose.kind, 0, 1, true, 0);
      owner.portrait = {};
      request(owner.portrait, keeperKey(portrait), portrait, 10);
    }
    if (exact) {
      pending.delete(owner);
      return touch(exact);
    }
    // A nearby visitor primes the high-resolution portrait before opening the conversation.
    const same = variants.get(pose.kind);
    let nearest,
      cost = Infinity;
    if (same)
      for (const f of same) {
        const p = f.pose;
        if (p.detail !== pose.detail) continue;
        const d = abs(p.t - pose.t),
          score =
            min(d, tau - d) + abs(p.chat - pose.chat) * 2 + abs(p.greet - pose.greet) * 2 + (p.blink === pose.blink ? 0 : 3);
        if (score < cost) {
          nearest = f;
          cost = score;
        }
      }
    request(owner, key, pose, pose.detail === 6 ? 70 : 0);
    return touch(nearest ?? same.values().next().value);
  },
  (kind) => {
    if (variants.has(kind)) return true;
    if (trialEnabled && Object.hasOwn(keeperRigs, kind)) {
      startAtlas();
      const id = kind + ':prime';
      if (!keepers.has(id)) keepers.set(id, {});
      const pose = keeperPose(kind, 0, 0, false, 0);
      request(keepers.get(id), keeperKey(pose), pose, 60);
    }
    return false;
  },
);
// Quantise only the mesh. Identical directions across the angle seam share the same frame.
// A planted stance during a windup keeps the weapon tell independent of the walk phase.
const flapping = new Set([
  'dogmonkey',
  'seraph',
  'bonewyrm',
  'glim',
  'glassmoth',
  'nightglass',
  'swarm',
  'matronHornet',
  'skate',
]);
function quantize(kind, angle, time, motion, detail) {
  const wind = round(motion.wind * 10),
    strike = round(motion.strike * 9),
    hit = round(motion.flinch * 3);
  const stride = Math.hypot(motion.step, motion.lift);
  const walking = !(wind || strike) && stride > 0.24;
  const cycle = kind === 'starfang' ? 48 : walking ? 18 : flapping.has(kind) ? 32 : 28;
  const phase = walking
    ? Math.atan2(motion.step, motion.lift)
    : time * (flapping.has(kind) ? 3.3 : kind === 'starfang' ? 1.55 : 2.04);
  const tick = (wind || strike) && kind !== 'starfang' ? 0 : ((round((phase * cycle) / tau) % cycle) + cycle) % cycle;
  const t = (tick * tau) / cycle;
  const heading = ((round((angle * 20) / tau) % 20) + 20) % 20;
  return {
    kind,
    detail,
    heading,
    walking,
    sleep: round((motion.sleep || 0) * 5) / 5,
    tick,
    face: (heading * tau) / 20,
    elev: 0.355,
    ground: 0,
    step: walking ? sin(t) : 0,
    lift: walking ? cos(t) : 0,
    wind: wind / 10,
    strike: strike / 9,
    flinch: hit / 3,
    hit: hit / 4,
    t,
  };
}
function poseKey(p) {
  return [p.kind, p.detail, p.heading, +p.walking, p.sleep, p.tick, p.wind * 10, p.strike * 9, p.hit * 4].join(':');
}
// Choose a real adjacent mesh instead of freezing an old attack while the exact frame is in flight.
function match(p, group) {
  let best,
    cost = Infinity;
  for (const frame of group) {
    const q = frame.pose;
    const dir = abs(p.heading - q.heading);
    let score = min(dir, 20 - dir) * 2.5 + abs(p.wind - q.wind) * 6 + abs(p.strike - q.strike) * 7;
    if (score >= cost) continue;
    const phase = abs(p.t - q.t);
    score +=
      (p.walking === q.walking ? min(phase, tau - phase) * (p.walking ? 1.15 : 0.36) : 2.2) +
      abs(p.hit - q.hit) +
      7 * abs(p.sleep - q.sleep) +
      abs(p.detail - q.detail) * 0.65;
    if (score < cost) {
      best = frame;
      cost = score;
    }
  }
  return best;
}
function poseSheet(owner, pose) {
  startAtlas();
  const key = poseKey(pose),
    exact = frames.get(key);
  if (exact) {
    pending.delete(owner);
    return touch(exact);
  }
  const group = variants.get(pose.kind);
  request(owner, key, pose, !group ? 150 : pose.wind || pose.strike ? 40 : pose.walking ? 15 : 0);
  // Before a model's first image arrives, the dispatcher can still draw its original art and warnings.
  return group ? touch(match(pose, group)) : null;
}
function hold(v, frame) {
  if (v.frame === frame) return;
  if (v.frame) v.frame.held--;
  if (frame) frame.held = (frame.held || 0) + 1;
  v.frame = frame;
}
function forget(e, v) {
  pending.delete(v);
  hold(v, null);
  visible.delete(e);
}
function paint(ctx, e, kind, angle, time, pose, scale, y0) {
  const tr = ctx.getTransform(),
    m = scale * dimensions[kind][0],
    zoom = Math.hypot(tr.a, tr.b) * m;
  // The simulation pass includes a broad margin for giant bosses. Cull this smaller model precisely.
  const x = tr.e + y0 * tr.c,
    y = tr.f + y0 * tr.d;
  const big = dimensions[kind][1] >= 77 || kind === 'starfang';
  const radius = (big ? 101 : 78) * zoom;
  if (x < -radius || x > ctx.canvas.width + radius || y < -37 * zoom || y > ctx.canvas.height + (big ? 125 : 101) * zoom)
    return true;
  let v = visible.get(e);
  if (!v) {
    v = {};
    visible.set(e, v);
  }
  v.last = clock;
  const frame = poseSheet(v, quantize(kind, angle, time, pose, zoom > 2.6 ? 3 : 2));
  if (!frame) return false;
  hold(v, frame);
  const { canvas, left, top, detail } = frame;
  // Keep visible impact and foot pressure at display cadence between mesh updates.
  const recoil = 3.1 * pose.flinch,
    forward = 3.3 * pose.strike - 1.7 * pose.wind - recoil;
  const breath = sin(time * 3.2) * 0.37 * (1 - max(pose.wind, pose.strike));
  const dx = cos(angle) * forward * m,
    dy = (sin(angle) * forward * 0.46 - 1.45 * abs(pose.step) - 0.9 * recoil + breath) * m;
  ctx.drawImage(canvas, dx - left * m, y0 + dy - top * m, (canvas.width * m) / detail, (canvas.height * m) / detail);
  v.q = detail;
  v.m = m;
  // Use the projected anchor we just drew, including terrain and any temporary airborne offset.
  // This avoids a second terrain lookup for every combatant on every frame.
  v.x = worldFromScreen ? worldFromScreen.a * x + worldFromScreen.c * y + worldFromScreen.e : e.x;
  v.y = worldFromScreen ? worldFromScreen.b * x + worldFromScreen.d * y + worldFromScreen.f : e.y + y0;
  return true;
}
if (globalThis.__eastTest) startAtlas();
export function paintEliteHost(ctx, e, t, m, scale) {
  if (!nativeHost(e)) return 0;
  const direction =
    e.ai?.state === 'idle' && !e.act?.length && abs(m.step) + abs(m.lift) < 0.01 ? 2.06 + 0.29 * sin(e.seed || 0) : e.face || 0;
  if (!paint(ctx, e, e.type, direction, t, m, scale, 15 * scale)) return 0;
  return dimensions[e.type][1] * scale;
}
export function paintSeraph(ctx, e, t, m, aim) {
  if (!trialEnabled) return false;
  return paint(
    ctx,
    e,
    'seraph',
    e.ai?.state === 'combat' || m.wind || m.strike ? aim : 1.85 + 0.38 * sin(e.seed || 0),
    t,
    m,
    e.r / 16,
    0,
  );
}
const guards = {
  boneguard: 'boneguard',
  skeletonArcher: 'archer',
  archer: 'briar',
  brute: 'hill',
  rareBrute: 'ironjaw',
};
function bodyPose(a) {
  return {
    step: sin(a.phase) * a.walk,
    lift: cos(a.phase) * a.walk,
    wind: a.wind || 0,
    strike: a.strike || 0,
    flinch: a.hit || 0,
    sleep: a.sleep || 0,
  };
}
export function paintEasternGuard(ctx, e, a, target) {
  if (!trialEnabled) return 0;
  let kind = guards[e.kind] || e.kind;
  if (!Object.hasOwn(ranks, kind)) return 0;
  const x = e.homeX ?? e.x,
    y = e.homeY ?? e.y;
  if (
    ['briar', 'hill', 'ironjaw'].includes(kind) &&
    x >= glassBorder - 4200 &&
    x < OVERWORLD_WIDTH &&
    y > 0 &&
    y < SOUTHLANDS &&
    ['march', 'glass'].includes(regionAt(x, y).id)
  ) {
    kind = kind === 'briar' ? 'archer' : 'brute';
  }
  const angle =
    e.ai?.state === 'combat'
      ? Math.atan2(target.y - e.y, target.x - e.x)
      : a.walk > 0.08
        ? Math.atan2(a.pitch, a.facing * Math.sqrt(max(0, 1 - a.pitch ** 2)))
        : a.facing < 0
          ? 2.45
          : 0.69;
  const pose = bodyPose(a);
  if (e.range) {
    const active = e.ai?.state === 'combat' && !(e.stun > 0),
      cd = e.shotCd ?? 1;
    const fired = (e.kind === 'skeletonArcher' ? 2.15 : 1.75) - cd;
    pose.wind = active ? max(0, 1 - cd / 0.65) : 0;
    pose.strike = active && fired >= 0 ? max(0, 1 - fired / 0.24) : 0;
  }
  const scale = (e.r || 16) / 16;
  if (!paint(ctx, e, kind, angle, a.tide, pose, scale, 0.63 * (e.r || 16))) return 0;
  return scale * dimensions[kind][1];
}
// Extra campaign actors keep their own combat indicators and terrain transforms. These functions draw the body only.
export function paintFieldActor(ctx, e, kind, a, angle, scale, feet, wind = a.wind, strike = a.strike) {
  if (!trialEnabled || !Object.hasOwn(ranks, kind)) return false;
  const motion = bodyPose(a);
  motion.wind = wind || 0;
  motion.strike = strike || 0;
  return paint(ctx, e, kind, angle || 0, a.tide, motion, scale, feet);
}
export function paintRealm(ctx, e, angle, t, motion) {
  if (!trialEnabled || !Object.hasOwn(ranks, e.kind)) return 0;
  return paint(ctx, e, e.kind, angle, t, motion, 1, e.r * 0.77) ? dimensions[e.kind][1] : 0;
}
// The last pose breaks into strips of falling ash. Hold only nearby combatants and never extend a dead unit's lifetime in the world.
export function drawFallenHost(ctx, now) {
  if (!trialEnabled || now < clock) for (const [e, v] of visible) forget(e, v);
  clock = now;
  worldFromScreen = ctx.getTransform().inverse();
  for (const [e, v] of visible) {
    if (e.hp > 0 || e.hp === undefined) {
      if (v.fell !== undefined || now - v.last > 0.22) forget(e, v);
      continue;
    }
    const u = (now - (v.fell ??= now)) / 0.53;
    if (!v.frame || u >= 1 || now - v.last > 0.85) {
      forget(e, v);
      continue;
    }
    const { canvas, left, top } = v.frame;
    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.scale(v.m, v.m);
    ctx.globalAlpha *= 1 - u * u;
    for (let i = 0; i < 13; i++) {
      const x = Math.floor((i * canvas.width) / 13),
        width = Math.floor(((i + 1) * canvas.width) / 13) - x;
      ctx.drawImage(
        canvas,
        x,
        0,
        width,
        canvas.height,
        x / v.q - left + sin(i * 4) * u * 18,
        -top + u * u * (20 + 18 * sin(i * 3.72)),
        width / v.q,
        canvas.height / v.q,
      );
    }
    ctx.restore();
  }
}
// Release graphics on permanent navigation. A cached page can be restored intact.
if (typeof window !== 'undefined')
  window.addEventListener('pagehide', ({ persisted }) => {
    if (persisted) return;
    worker?.terminate();
    for (const frame of frames.values()) frame.canvas.close?.();
    pending.clear();
    active.clear();
    visible.clear();
    frames.clear();
    variants.clear();
  });
