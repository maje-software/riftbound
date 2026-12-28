// Host-driven creatures, cast geometry and the personal diving weapons. Positions are on the joined sea chart.
import { range, trench, wet, sounding } from './soundings.js';
import { clamp, hash2 } from '../core/math.js';

export const king = 'Vhoruun, the Drowned Star';
export const abyss = { pack: [], rest: 0 };
export const joinDeep = (q, v) => !!v?.swim && v.metres >= 155 && range(q, trench) < 1160;
export const sovereign = () => abyss.pack.find((e) => e.kind === 'king' && e.hp > 0);
export const species = { king, shark: 'Razorfin', eel: 'Volt moray', bell: 'Widowbell' };
let serial = 0;
export function clearDeep() {
  abyss.pack = [];
  abyss.rest = 0;
}
const biteRange = { shark: 146, eel: 388, bell: 215, king: 960 };
const scale = { shark: 6, eel: 5, bell: 4, king: 86 };
function spawn(kind, p, depth, level, t, n = 1) {
  const max = Math.ceil(scale[kind] * (23 + level * 1.5) * (1 + 0.54 * (n - 1)));
  const e = {
    kind,
    x: p.x,
    y: p.y,
    m: depth,
    id: ++serial,
    hp: max,
    max,
    level,
    sign: 1,
    born: t,
    next: t + (kind === 'king' ? 2 : 0.95),
    round: 0,
  };
  abyss.pack.push(e);
  return e;
}
export const nearDepth = (v, e) => Math.abs(v.metres - e.m) < (e.kind === 'king' ? 33 : 15);
const follow = (a, b, s, dt) => {
  const d = range(a, b) || 1;
  a.x += (b.x - a.x) * Math.min(1, (s * dt) / d);
  a.y += (b.y - a.y) * Math.min(1, (s * dt) / d);
};
function prowl(d, t) {
  const { p, v } = d;
  if (v.metres < 31 || t < (v.huntAt || 0) || range(p, trench) < 1390 || v.auto === -1) return;
  const near = abyss.pack.filter((e) => e.hp > 0 && range(p, e) < 960 && nearDepth(v, e));
  if (near.length >= (v.metres > 85 ? 2 : 1)) return;
  const kind = ['shark', 'eel', 'bell'][(Math.floor((p.x + p.y) / 1150) + serial + 4000) % 3];
  const a = hash2(Math.floor(p.x), serial + 4) * 6.28;
  for (let i = 0; i < 9; i++) {
    const q = { x: p.x + Math.cos(a + i * 0.71) * 510, y: p.y + Math.sin(a + i * 0.71) * 362 };
    if (!wet(q.x, q.y) || sounding(q.x, q.y) < v.metres - 9) continue;
    spawn(kind, q, v.metres, d.level, t);
    break;
  }
  v.huntAt = t + 6;
}
const circle = (q, r) => ({ x: q.x, y: q.y, r });
function line(e, p, w, l, angle = 0) {
  const a = Math.atan2(p.y - e.y, p.x - e.x) + angle;
  return { ...circle(e, w), ex: e.x + l * Math.cos(a), ey: e.y + l * Math.sin(a) };
}
export function danger(q, s) {
  if (s.ex == null) return range(q, s) <= s.r && range(q, s) >= (s.inner || 0);
  const dx = s.ex - s.x,
    dy = s.ey - s.y;
  const u = clamp(((q.x - s.x) * dx + (q.y - s.y) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(q.x - s.x - u * dx, q.y - s.y - u * dy) <= s.r;
}
// A strike stays locked at cast depth. Move across its edge, surge, or change depth to evade it.
function cast(e, d, t) {
  const { p, v } = d;
  let name,
    areas,
    delay = 0.98,
    power = 0.14,
    sound = 'sea-bite';
  const angry = e.phase > 1;
  if (e.kind === 'shark') {
    name = 'Razor rush';
    areas = [line(e, p, 49, 365)];
    delay = 0.75;
  } else if (e.kind === 'eel') {
    name = 'Arc current';
    areas = [line(e, p, 40, 570)];
    sound = 'sea-volts';
  } else if (e.kind === 'bell') {
    name = 'Nettle bloom';
    areas = [circle(e, 235)];
    sound = 'sea-volts';
  } else {
    delay = angry ? 1.12 : 1.48;
    power = angry ? 0.29 : 0.23;
    sound = 'sea-roar';
    const n = e.round % (angry ? 4 : 3);
    if (n === 0) {
      name = 'Raking arms';
      areas = [-0.65, 0, 0.65].map((a) => line(e, p, angry ? 77 : 58, 1070, a));
    } else if (n === 1) {
      name = 'Crushing depths';
      areas = Array.from({ length: angry ? 7 : 5 }, (_, i) =>
        circle(i ? { x: p.x + Math.cos(1.6 * i) * 270, y: p.y + Math.sin(1.6 * i) * 250 } : p, angry ? 126 : 106),
      );
      sound = 'sea-crush';
    } else if (n === 2) {
      name = 'Dead tide';
      const dist = range(p, e);
      areas = [{ ...circle(e, dist + 121), inner: Math.max(0, dist - 116) }];
      sound = 'sea-volts';
    } else {
      name = 'Swallow the sun';
      areas = [circle(p, 268)];
      power = 0.38;
      delay = 1.42;
    }
  }
  e.strike = { at: t + delay, start: t, m: v.metres, name, areas, power };
  e.round++;
  e.next = t + delay + (e.kind === 'king' ? (angry ? 0.72 : 1.13) : 1.85);
  return sound;
}
function pursue(e, d, t, dt, sound) {
  const { p, v } = d,
    boss = e.kind === 'king';
  if (boss) {
    const phase = e.hp / e.max < 0.28 ? 3 : e.hp / e.max < 0.64 ? 2 : 1;
    if (phase !== e.phase) {
      e.phase = phase;
      if (phase > 1) {
        e.fury = t;
        sound(d, 'sea-fury', true);
      }
    }
  }
  const strike = e.strike;
  if (strike) {
    if (t < strike.at + 0.42) {
      if (t >= strike.at && e.kind === 'shark') {
        const q = strike.areas[0];
        follow(e, { x: q.ex, y: q.ey }, 1130, dt);
      }
      return;
    }
    e.strike = null;
  }
  if (Math.abs(p.x - e.x) > 32) e.sign = p.x < e.x ? -1 : 1;
  if (boss) {
    const phi = t * 0.53 + e.id;
    follow(e, { x: trench.x + Math.cos(phi) * 180, y: trench.y + Math.sin(phi * 1.5) * 88 - 90 }, 110, dt);
    e.m += clamp(v.metres - e.m, -dt * 18, dt * 18);
  } else {
    e.m += clamp(v.metres - e.m, -dt * 9, dt * 9);
    const r = biteRange[e.kind] * 0.64;
    if (range(p, e) > r) follow(e, p, e.kind === 'shark' ? 279 : e.kind === 'bell' ? 137 : 189, dt);
  }
  if (t > e.next && nearDepth(v, e) && range(p, e) < biteRange[e.kind]) {
    sound(d, cast(e, d, t), boss);
  }
}
function hunter(d, t, sound, kill) {
  const { p, v } = d;
  const targets = abyss.pack
    .filter(
      (e) =>
        e.hp > 0 && nearDepth(v, e) && (e.kind !== 'king' || joinDeep(p, v)) && range(e, p) < (e.kind === 'king' ? 825 : 645),
    )
    .sort((a, b) => range(a, p) - range(b, p));
  const hit = (e, n) => {
    e.hp = Math.max(0, e.hp - n);
    e.flash = t;
    e.hit = n;
    if (!e.hp) {
      e.dead = t;
      e.strike = null;
      if (e.kind === 'king') abyss.rest = t + 90;
      kill(e, d);
    }
  };
  if (v.pulse && !(t < v.resonate)) {
    v.wave = { ...p, t, m: v.metres };
    v.resonate = t + (d.blessed ? 3 : 5);
    sound(d, 'sea-pulse');
    for (const e of targets) if (range(e, p) <= 470) hit(e, d.power() * 4);
  }
  v.pulse = false;
  if ((d.shooting || v.fire) && t >= (v.reload || 0) && targets.some((e) => e.hp)) {
    const e = targets.find((e) => e.hp);
    v.shot = { ...p, t, ex: e.x, ey: e.y };
    v.reload = t + 0.34;
    sound(d, 'sea-lance');
    hit(e, d.power());
  }
  v.fire = false;
  if (v.wave && t - v.wave.t > 1) v.wave = null;
  if (v.shot && t - v.shot.t > 0.32) v.shot = null;
}
export function liveSea(divers, t, dt, free, sound, kill) {
  const party = divers.filter((d) => joinDeep(d.p, d.v));
  if (party.length && t >= abyss.rest && !sovereign() && free()) {
    spawn('king', { x: trench.x, y: trench.y - 240 }, 206, Math.max(...party.map((d) => d.level)), t, party.length);
    sound(party[0], 'sea-awaken', true);
  }
  for (const d of divers) prowl(d, t);
  abyss.pack = abyss.pack.filter((e) => {
    if (!e.hp) return t - e.dead < 1.4;
    const boss = e.kind === 'king';
    const pool = boss ? party : divers.filter((d) => d.v.metres >= 22 && Math.abs(d.v.metres - e.m) < 42 && range(d.p, e) < 1100);
    if (!pool.length) return false;
    const d = pool.reduce((a, b) => (range(a.p, e) < range(b.p, e) ? a : b));
    pursue(e, d, t, dt, sound);
    return true;
  });
  for (const d of divers) hunter(d, t, sound, kill);
}
// Resolve personal impact against the same shapes used by the warning painter. Remember consumed casts by slot.
const struck = new WeakMap();
export function strikes(a, q, t, hurt) {
  const v = a.voyage;
  if (!v?.swim) return;
  let seen = struck.get(a);
  if (!seen) struck.set(a, (seen = new Map()));
  for (const e of abyss.pack) {
    const s = e.strike;
    if (!s || t < s.at || t > s.at + 0.36 || seen.get(e.id) === e.round) continue;
    seen.set(e.id, e.round);
    if (seen.size > 32) seen.delete(seen.keys().next().value);
    if (a.inv > 0 || v.boost > 0 || Math.abs(v.metres - s.m) > 12 || !s.areas.some((r) => danger(q, r))) continue;
    hurt(Math.ceil(a.max * s.power), 0.62, e.kind === 'king' ? 10 : 4, s.name.toUpperCase());
  }
}
