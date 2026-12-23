// Blood God Amathis: altar, phases, mirrors, beam, eclipse, rewards.
import { leaveSceptre } from '../items/field.js';
import { canReach, spaceDistance } from '../combat/altitude.js';
import { groundWave, enemyShot, spawnHazard } from '../combat/hazards.js';
import { BOSS_DAMAGE, BOSS_SHOT_SPEED, world } from '../core/constants.js';
import {
  addDamageNumber,
  bloodScreech,
  bloodVoice,
  burst,
  emit,
  gameSfx,
  playBloodVoice,
  setShake,
  shakeAtLeast,
  spawnBloodArc,
  toast,
} from '../core/events.js';
import { clamp, segmentHitsCircle } from '../core/math.js';
import { asNearest, forEachHittable, forEachParticipant, nearestAlive, partyScale } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, curSlot, enemyShots, pickups, player, state } from '../core/state.js';
import { bossRelic } from '../items/gear.js';
import { dealSpellDamage, defeatEnemy } from '../player/combat.js';
import { hurtPlayer } from '../player/damage.js';
import { gainXp, killXp } from '../player/progress.js';
import { enemies, startingBloodAltar } from '../world/map.js';
import { dungeon } from './dungeon.js';
import { encounterActive, fightBusyToast } from './rules.js';

// Blood God Amathis: a separate, optional altar encounter.
export const blood = {
  state: 'hidden',
  altar: null,
  age: 0,
  phase: 1,
  entity: null,
  marks: [],
  splitIn: 0,
  attackIn: 0,
  pattern: 0,
  flash: 0,
  voice: '',
  voiceTime: 0,
  after: 0,
  beam: null,
  beamIn: 8,
  special: null,
  specialIn: 25,
  transform: 0,
  deathX: 0,
  deathY: 0,
};
export const isBlood = (e) => e.kind === 'amathis' || e.kind === 'bloodMirror';
export function bloodHurt(dmg, label) {
  if (player.inv > 0 || state.dead) return;
  hurtPlayer(dmg, 0.64, 16, label, true, 'atLeast');
}
function bloodEntity(x, y, mirror = false) {
  const hp = mirror
    ? Math.round((180 + blood.phase * 55) * partyScale(blood.altar))
    : Math.round(Math.max(4200, player.shotDamage * 65) * 0.8 * partyScale(blood.altar));
  return {
    kind: mirror ? 'bloodMirror' : 'amathis',
    x,
    y,
    hp,
    max: hp,
    r: mirror ? 32 : 60,
    grace: mirror ? 2 : 0,
    hit: 0,
    slow: 0,
    attackIn: 1.1 + simRng(),
    seed: simRng() * 6.28,
    ai: { state: 'combat', returnX: x, returnY: y },
  };
}
function splitBlood(silent = false) {
  const e = blood.entity;
  if (!e || e.hp <= 0) return;
  const live = enemies.filter((e) => e.kind === 'bloodMirror' && e.hp > 0).length,
    n = Math.min(2 + blood.phase, 12 - live);
  if (n <= 0) return;
  const sources = [e, ...enemies.filter((e) => e.kind === 'bloodMirror' && e.hp > 0)];
  for (let i = 0; i < n; i++) {
    const s = sources[i % sources.length],
      a = i * 2.39996 + blood.pattern,
      x = clamp(s.x + Math.cos(a) * (170 + i * 28), 45, world.w - 45),
      y = clamp(s.y + Math.sin(a) * (170 + i * 28), 45, world.h - 45);
    const m = bloodEntity(x, y, true);
    const used = new Set(enemies.filter((q) => q.kind === 'bloodMirror' && q.hp > 0).map((q) => q.orbitSlot));
    let slot = 0;
    while (used.has(slot)) slot++;
    m.orbitSlot = slot;
    enemies.push(m);
    burst(x, y, '#ff3265', 7);
  }
  blood.flash = 0.42;
  shakeAtLeast(15);
  if (!silent) gameSfx('void');
}
function bloodMark(x, y, r, delay, damage) {
  if (blood.marks.length >= 32) return;
  damage *= BOSS_DAMAGE;
  blood.marks.push(
    spawnHazard({ x: clamp(x, 0, world.w), y: clamp(y, 0, world.h), r, left: delay, total: delay, damage, hit: false }),
  );
}
function bloodVolley(e, n, speed, damage, aim = 0, spread = Math.PI * 2) {
  if (e.grace > 0) return;
  speed *= BOSS_SHOT_SPEED;
  damage *= BOSS_DAMAGE;
  const available = Math.max(0, 155 - enemyShots.length);
  n = Math.min(n, available);
  for (let i = 0; i < n; i++) {
    const a = aim + (n === 1 ? 0 : (i / (spread === Math.PI * 2 ? n : Math.max(1, n - 1)) - 0.5) * spread);
    enemyShots.push(
      enemyShot(
        { x: e.x, y: e.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 2.7, r: 7, damage, blood: true },
        e,
        player,
      ),
    );
  }
}
// How fast each player is moving, smoothed over a tenth of a second or so: Amathis, its mirrors and NULL aim ahead with it.
const pace = new WeakMap(); // avatar -> { x, y }
// The current player just moved from (fromX, fromY); once per tick, on the host (player/movement.js).
export function trackPace(dt, fromX, fromY) {
  let v = pace.get(player);
  if (!v) pace.set(player, (v = { x: 0, y: 0 }));
  v.x += (clamp((player.x - fromX) / Math.max(dt, 0.001), -320, 320) - v.x) * Math.min(1, dt * 12);
  v.y += (clamp((player.y - fromY) / Math.max(dt, 0.001), -320, 320) - v.y) * Math.min(1, dt * 12);
}
export function bloodPredict(t) {
  const v = pace.get(player);
  return {
    x: clamp(player.x + (v ? v.x * t : 0), 20, world.w - 20),
    y: clamp(player.y + (v ? v.y * t : 0), 20, world.h - 20),
  };
}
export function bloodchainStrike(origin, target, damage, skillIndex = 0) {
  if (!player.bloodWeapon || !target) return;
  const taken = new Set([target]);
  let from = target,
    dmg = damage * 0.72,
    current = null;
  for (let hop = 0; hop < 4; hop++) {
    let best = null,
      bestD = 235;
    for (const c of enemies) {
      if (c.hp <= 0 || taken.has(c)) continue;
      const dd = spaceDistance(c, from);
      if (dd < bestD && canReach(from, c)) {
        bestD = dd;
        best = c;
      }
    }
    current = best;
    if (!current) break;
    taken.add(current);
    spawnBloodArc(from.x, from.y, current.x, current.y, 1 - hop * 0.12);
    dealSpellDamage(current, Math.round(dmg), skillIndex);
    current.hit = 0.16;
    if (current.hp <= 0) defeatEnemy(current);
    burst(current.x, current.y, '#ff4767', 5);
    from = current;
    dmg *= 0.76;
  }
}
export function beamSegments(b) {
  const e = blood.entity,
    a = b.angle,
    x = e.x,
    y = e.y,
    jx = x + Math.cos(a) * 145,
    jy = y + Math.sin(a) * 145,
    segments = [[x, y, jx, jy]];
  for (const off of [-0.46, 0, 0.46]) segments.push([jx, jy, jx + Math.cos(a + off) * 850, jy + Math.sin(a + off) * 850]);
  if (blood.phase === 4) segments.push([x, y, x - Math.cos(a) * 850, y - Math.sin(a) * 850]);
  return segments;
}
function updateBloodMechanics(dt) {
  const e = blood.entity;
  if (blood.beam) {
    const b = blood.beam;
    b.age += dt;
    if (b.age >= 1.35) {
      if (!b.fired) {
        b.fired = true;
        gameSfx('bloodSurge');
        shakeAtLeast(14);
      }
      b.angle += b.dir * (0.56 + blood.phase * 0.085) * dt;
      beamHitCheck(b);
    }
    if (b.age > 6.35) {
      blood.beam = null;
      blood.beamIn = 7 + simRng() * 4;
    }
  } else if (!blood.special && (blood.beamIn -= dt) <= 0) {
    const p = bloodPredict(0.65);
    blood.beam = spawnHazard({ age: 0, angle: Math.atan2(p.y - e.y, p.x - e.x), dir: simRng() < 0.5 ? -1 : 1, fired: false });
    toast('FRACTURED RAY · MOVE AROUND THE GOD');
    gameSfx('warning');
  }
  blood.specialIn -= dt;
  if (!blood.special && blood.specialIn <= 0) {
    const p = bloodPredict(0.8);
    blood.special = spawnHazard({ x: p.x, y: p.y, age: 0, seed: simRng() * 6.28, hit: false });
    blood.specialIn = 15 + simRng() * 30;
    blood.beam = null;
    blood.beamIn = 6;
    blood.flash = 0.7;
    setShake(28);
    playBloodVoice(2);
    toast('BLOOD ECLIPSE · FIND THE GAPS');
  }
  tickEclipse(dt);
}
export function eclipseRadius(q, k) {
  return 95 + k * 112 + Math.max(0, q.age - 2) * 48;
}
export function eclipseGap(q, k) {
  return q.seed + k * 1.2 + (k % 2 ? -1 : 1) * Math.max(0, q.age - 2) * 0.72;
}
export function completeBloodSummon(skip = false) {
  if (blood.state !== 'summoning') return false;
  if (skip) emit({ type: 'voiceStop' });
  const a = blood.altar,
    // Its health follows the player it is after, also when somebody else skips the scene.
    e = asPlayer(bloodFocus || curSlot, () => bloodEntity(clamp(a.x + 150, 70, world.w - 70), clamp(a.y - 100, 70, world.h - 70)));
  blood.entity = e;
  enemies.push(e);
  blood.state = 'fighting';
  blood.splitIn = 3;
  blood.attackIn = 2;
  blood.beamIn = 7;
  blood.specialIn = 15 + simRng() * 30;
  blood.flash = 0.8;
  setShake(35);
  forEachParticipant(a, () => (player.inv = 1.8)); // everybody: the scene had shielded them all for longer
  splitBlood(true);
  blood.age = 6.2;
  return true;
}
export function updateBlood(dt) {
  blood.altar ||= { ...startingBloodAltar };
  blood.flash = Math.max(0, blood.flash - dt * 1.7);
  blood.voiceTime = Math.max(0, blood.voiceTime - dt);
  blood.after = Math.max(0, blood.after - dt);
  if (blood.invoke && blood.state === 'hidden') {
    blood.invoke = false;
    blood.state = 'summoning';
    blood.age = 0;
    forEachParticipant(blood.altar, () => {
      state.moveTarget = null;
      player.inv = 8;
      player.hp = player.max;
      player.energy = 100;
    });
    playBloodVoice(7);
    toast('THE BLOOD ALTAR HAS BEEN DESECRATED');
  }
  if (blood.state === 'summoning') {
    const old = blood.age;
    blood.age += dt;
    forEachParticipant(blood.altar, () => {
      player.inv = Math.max(player.inv, 0.3);
    });
    if (old < 3.25 && blood.age >= 3.25) {
      blood.flash = 0.9;
      setShake(40);
    }
    if (blood.age >= 6.2) completeBloodSummon();
    return;
  }
  if (blood.state !== 'fighting') return;
  const e = blood.entity;
  if (!e || e.hp <= 0) return;
  const ph = e.hp / e.max <= 0.2 ? 4 : e.hp / e.max <= 0.45 ? 3 : e.hp / e.max <= 0.75 ? 2 : 1;
  if (ph !== blood.phase) {
    blood.phase = ph;
    bloodVoice(Math.min(4, ph));
    blood.flash = 0.75;
    setShake(32);
    splitBlood();
    blood.attackIn = 0.9;
    if (ph === 4) {
      blood.transform = 3;
      e.r = 82;
      blood.beam = null;
      blood.beamIn = 3;
      bloodScreech();
      toast('AMATHIS · THE TRUE FORM UNFOLDS');
    }
  }
  blood.transform = Math.max(0, blood.transform - dt);
  updateBloodMechanics(dt);
  if (state.dead) return;
  blood.splitIn -= dt;
  if (blood.splitIn <= 0) {
    blood.splitIn = [0, 12, 10, 8, 6][ph];
    splitBlood();
  }
  blood.attackIn -= dt;
  if (blood.attackIn <= 0) {
    blood.attackIn = [0, 2.8, 2.4, 2.05, 1.65][ph];
    blood.pattern++;
    const p = blood.pattern % 4,
      aim = bloodPredict(0.72),
      ang = Math.atan2(aim.y - e.y, aim.x - e.x);
    if (p === 0) {
      for (let i = 0; i < 3 + ph * 2; i++) {
        const a = i * 2.39996 + blood.pattern,
          r = i ? 85 + 45 * (i % 3) : 0;
        bloodMark(aim.x + Math.cos(a) * r, aim.y + Math.sin(a) * r, i ? 45 : 76, 0.95 + i * 0.035, 22 + ph * 4);
      }
      gameSfx('warning');
    } else if (p === 1) {
      bloodVolley(e, 12 + ph * 5, 180 + ph * 30, 14 + ph * 3, ang);
      gameSfx('void');
    } else if (p === 2) {
      for (let i = -3; i <= 3; i++) {
        bloodMark(aim.x + Math.cos(ang) * i * 78, aim.y + Math.sin(ang) * i * 78, 48, 1.05, 24 + ph * 3);
        bloodMark(aim.x - Math.sin(ang) * i * 78, aim.y + Math.cos(ang) * i * 78, 48, 1.05, 24 + ph * 3);
      }
      gameSfx('warning');
    } else {
      bloodVolley(e, 7 + ph * 2, 290 + ph * 22, 20 + ph * 2, ang, 1.45);
      const mirrors = enemies.filter((e) => e.kind === 'bloodMirror' && e.hp > 0);
      for (const m of mirrors.filter((m) => m.grace <= 0).slice(0, 4))
        bloodVolley(m, 3, 220, 12, Math.atan2(aim.y - m.y, aim.x - m.x), 0.5);
      gameSfx('storm');
    }
  }
  tickBloodMarks(dt);
}
export function updateBloodEntity(e, dt) {
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  const mirror = e.kind === 'bloodMirror',
    dx = player.x - e.x,
    dy = player.y - e.y,
    d = Math.hypot(dx, dy) || 1,
    ph = blood.phase;
  e.grace = Math.max(0, (e.grace || 0) - dt);
  const speed = (mirror ? (155 + ph * 23) * 0.9 : 115 + ph * 24) * 0.95 * (e.slow > 0 ? 0.55 : 1);
  if (mirror) {
    const slot = e.orbitSlot || 0,
      a = slot * 2.399963 + state.time * 0.13,
      lunging = e.grace <= 0 && (state.time + slot * 0.83) % 6 < 1.35,
      reach = lunging ? 30 : 112 + (slot % 3) * 34,
      tx = player.x + Math.cos(a) * reach,
      ty = player.y + Math.sin(a) * reach;
    let vx = tx - e.x,
      vy = ty - e.y;
    for (const m of enemies) {
      if (m === e || m.kind !== 'bloodMirror' || m.hp <= 0) continue;
      const sx = e.x - m.x,
        sy = e.y - m.y,
        sd = Math.hypot(sx, sy);
      if (sd > 0 && sd < 88) {
        const f = ((88 - sd) * 1.3) / sd;
        vx += sx * f;
        vy += sy * f;
      }
    }
    const dist = Math.hypot(vx, vy);
    if (dist > 3) {
      const step = Math.min(speed * dt, dist);
      e.x = clamp(e.x + (vx / dist) * step, 35, world.w - 35);
      e.y = clamp(e.y + (vy / dist) * step, 35, world.h - 35);
    }
  } else if (d > Math.max(70, e.r + 12)) {
    e.x = clamp(e.x + (dx / d) * speed * dt, 35, world.w - 35);
    e.y = clamp(e.y + (dy / d) * speed * dt, 35, world.h - 35);
  }
  if (e.grace <= 0 && spaceDistance(e, player) < e.r + player.r + 9 && canReach(e, player, 'melee'))
    bloodHurt((mirror ? 13 + ph * 2 : 30 + ph * 4) * BOSS_DAMAGE, 'AMATHIS · BLOOD DRAIN');
  if (mirror && e.grace <= 0) {
    e.attackIn -= dt;
    if (e.attackIn <= 0) {
      e.attackIn = 3.6 - ph * 0.28 + e.seed * 0.12;
      if (d < 600) {
        const at = bloodPredict(0.38);
        bloodVolley(e, 1, 200 + ph * 20, 10 + ph, Math.atan2(at.y - e.y, at.x - e.x));
      }
    }
  }
}
export function finishBlood(e) {
  if (e.kind === 'bloodMirror') {
    burst(e.x, e.y, '#ff395f', 10);
    const god = blood.entity;
    if (blood.state === 'fighting' && god && god.hp > 0 && !god.rewarded) {
      const loss = Math.min(god.hp, god.max * 0.03);
      god.hp = Math.max(0, god.hp - loss);
      god.hit = 0.16;
      addDamageNumber({
        x: god.x,
        y: god.y - god.r - 20,
        text: '−' + Math.round(loss) + ' · 3%',
        life: 0.9,
        max: 0.9,
        vy: -30,
        flash: 0.15,
      });
      spawnBloodArc(e.x, e.y, god.x, god.y, 1.3);
      blood.flash = Math.max(blood.flash, 0.28);
      if (god.hp <= 0) defeatEnemy(god);
      else toast('MIRROR SHATTERED · AMATHIS LOSES 3% MAX HP');
    }
    return;
  }
  blood.state = 'defeated';
  blood.after = 6;
  blood.deathX = e.x;
  blood.deathY = e.y;
  blood.flash = 0.9;
  blood.marks.length = 0;
  blood.beam = null;
  blood.special = null;
  playBloodVoice(6);
  for (const m of enemies)
    if (m.kind === 'bloodMirror') {
      m.hp = 0;
      m.rewarded = true;
    }
  for (let i = enemyShots.length - 1; i >= 0; i--) if (enemyShots[i].blood) enemyShots.splice(i, 1);
  forEachParticipant(e, () => {
    bossRelic('blood', e);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.39996;
      pickups.push({
        pid: curSlot.id,
        x: e.x + Math.cos(a) * 55,
        y: e.y + Math.sin(a) * 55,
        type: i < 8 ? 'demonCore' : i < 12 ? 'frostCrystal' : 'coin',
        life: 55,
        bob: i,
      });
    }
    leaveSceptre(e);
    gainXp(28);
  });
  setShake(35);
  toast('AMATHIS SHATTERED · THE BLOOD MOON FADES');
}
function tickBloodMarks(dt) {
  for (let i = blood.marks.length - 1; i >= 0; i--) {
    const m = blood.marks[i];
    m.left -= dt;
    if (m.left <= 0 && !m.hit) {
      m.hit = true;
      forEachHittable(() => {
        if (Math.hypot(player.x - m.x, player.y - m.y) < m.r + player.r && canReach(m, player, 'area'))
          bloodHurt(m.damage, 'BLOOD RUPTURE');
      });
    }
    if (m.left < -0.28) blood.marks.splice(i, 1);
  }
}
function beamHitCheck(b) {
  forEachHittable(() => {
    for (const l of beamSegments(b))
      if (segmentHitsCircle(...l, player.x, player.y, player.r + 13) && canReach(blood.entity, player, 'spell')) {
        bloodHurt((23 + blood.phase * 4) * BOSS_DAMAGE, 'AMATHIS · FRACTURED RAY');
        break;
      }
  });
}
function tickEclipse(dt) {
  if (blood.special) {
    const q = blood.special;
    q.age += dt;
    if (q.age >= 2 && q.age < 8) {
      if (!q.hit) {
        q.hit = true;
        bloodScreech();
        setShake(30);
      }
      forEachHittable(() => {
        const d = Math.hypot(player.x - q.x, player.y - q.y),
          ang = Math.atan2(player.y - q.y, player.x - q.x);
        for (let k = 0; k < 3; k++) {
          const r = eclipseRadius(q, k),
            a = eclipseGap(q, k);
          if (
            Math.abs(d - r) < 23 + player.r &&
            Math.cos(ang - a) < Math.cos(0.55) &&
            Math.cos(ang - a - Math.PI) < Math.cos(0.55) &&
            groundWave(q, player)
          )
            bloodHurt((36 + blood.phase * 3) * BOSS_DAMAGE, 'BLOOD ECLIPSE');
        }
      });
    }
    if (q.age >= 8.3) blood.special = null;
  }
}
// ---- Multiplayer helpers for the tick ----
let bloodFocus = null; // the player Amathis is after this tick
export function worldBloodAmount() {
  return blood.state === 'fighting' ? 1 : blood.state === 'defeated' ? clamp(blood.after / 6, 0, 1) : 0;
}

function resetBlood() {
  if (!bloodFight.busy()) return;
  blood.state = 'hidden';
  blood.entity = null;
  blood.phase = 1;
  blood.age = 0;
  blood.transform = 0;
  blood.pattern = 0;
  blood.invoke = false;
  blood.marks.length = 0;
  blood.beam = null;
  blood.special = null;
  blood.flash = 0;
  blood.after = 0;
  blood.voiceTime = 0;
  emit({ type: 'voiceStop' });
}
export const bloodFight = {
  id: 'blood',
  hint: () =>
    blood.state === 'hidden' && blood.altar && Math.hypot(player.x - blood.altar.x, player.y - blood.altar.y) < 75
      ? 'E · SUMMON AMATHIS · BLOOD GOD'
      : '',
  start() {
    if (encounterActive()) return fightBusyToast();
    if (bloodFight.hint()) blood.invoke = true;
  },
  journal: () => ({
    title: 'The Blood Altar',
    text: 'Bram in Hearthmere can mark the altar. Press E on its seal to call Amathis. Break the mirrors before the beam crosses them.',
  }),
  busy: () => blood.state === 'summoning' || blood.state === 'fighting',
  reset: resetBlood,
  update(dt) {
    bloodFocus = nearestAlive(blood.entity || blood.altar || startingBloodAltar);
    if (!dungeon.active) asPlayer(bloodFocus, () => updateBlood(dt));
  },
  freezes: () => blood.state === 'summoning',
  owns: isBlood,
  updateMob: asNearest(updateBloodEntity),
  kill(e) {
    if (e.kind === 'bloodMirror') killXp(e, 1);
    finishBlood(e);
  },
  state: blood,
  syncSkip: ['marks'],
  hazards: () => [['B', blood.marks]],
  guestTick(dt) {
    tickBloodMarks(dt);
    if (blood.beam && blood.beam.age >= 1.35 && blood.entity) beamHitCheck(blood.beam);
    if (blood.special) tickEclipse(dt);
  },
  everywhere: true,
  marks: () =>
    blood.state === 'fighting' && blood.entity?.hp > 0
      ? [[blood.entity.x, blood.entity.y, '#ff193e', 5]]
      : blood.state === 'hidden' && blood.altar
        ? [[blood.altar.x, blood.altar.y, '#fb484f', 5]]
        : [],
};
