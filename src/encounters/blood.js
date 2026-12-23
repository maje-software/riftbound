// Blood God Amathis: altar, phases, mirrors, beam, eclipse, rewards.
import { leaveSceptre } from '../items/field.js';
import { canReach, spaceDistance } from '../combat/altitude.js';
import { advanceMark, groundWave, enemyShot, spawnHazard } from '../combat/hazards.js';
import { BOSS_DAMAGE, BOSS_SHOT_SPEED, world } from '../core/constants.js';
import { addDamageNumber, announce, burst, emit, gameSfx, quake } from '../core/events.js';
import { clamp, segmentHitsCircle, count } from '../core/math.js';
import { around, asNearest, forEachHittable, forEachParticipant, nearestAlive, partyScale } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, curSlot, enemyShots, pickups, player, state } from '../core/state.js';
import { bossRelic } from '../items/gear.js';
import { dealSpellDamage, defeatEnemy } from '../player/combat.js';
import { hurtPlayer, protect } from '../player/damage.js';
import { killXp } from '../player/progress.js';
import { enemies, startingBloodAltar } from '../world/map.js';
import { dungeon } from './dungeon.js';
import { ahead, watchPlayers } from './predict.js';
import { encounterActive, fightBusyToast } from './rules.js';

// Blood God Amathis: a separate, optional altar encounter.
export const AFTERMATH = 6; // seconds that the world stays red after the fall of Amathis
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
// The living mirrors. The list of enemies is long, so it is searched once per tick.
let found = [],
  lookedAt = -1;
function mirrors() {
  if (lookedAt !== state.time) {
    found = enemies.filter((e) => e.kind === 'bloodMirror');
    lookedAt = state.time;
  }
  return found.filter((e) => e.hp > 0);
}
// Amathis has eight voices (audio/audio.js). The first five also show their words on the screen.
const lines = [
  'VRAKTHÛR... ZHÂL MORVEK.',
  'KRAZH VEL... NARÛM AKH.',
  'THRÂK ZHUR... VEKH AMATHIS.',
  'DRAKHÛM... VOR ZHAL KETH.',
  'MORVAK... KHAL ZHÛR NATH.',
];
const playBloodVoice = (i) => emit({ type: 'voice', i });
function bloodVoice(n) {
  blood.voice = lines[n];
  blood.voiceTime = 3.5;
  playBloodVoice(n);
}
const spawnBloodArc = (x1, y1, x2, y2, power = 1) =>
  emit({ type: 'bloodArc', fx: { x1, y1, x2, y2, life: 0.22, max: 0.22, power } });
function bloodHurt(dmg, label) {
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
  const live = mirrors(),
    n = Math.min(2 + blood.phase, 12 - live.length);
  if (n <= 0) return;
  const sources = [e, ...live],
    used = new Set(live.map((m) => m.orbitSlot));
  for (let i = 0; i < n; i++) {
    const s = sources[i % sources.length],
      a = i * 2.39996 + blood.pattern,
      x = clamp(s.x + Math.cos(a) * (170 + i * 28), 45, world.w - 45),
      y = clamp(s.y + Math.sin(a) * (170 + i * 28), 45, world.h - 45);
    const m = bloodEntity(x, y, true);
    let slot = 0;
    while (used.has(slot)) slot++;
    used.add((m.orbitSlot = slot));
    enemies.push(m);
    found.push(m);
    burst(x, y, '#ff3265', 7);
  }
  blood.flash = 0.42;
  quake(15);
  if (!silent) gameSfx('void');
}
function bloodMark(x, y, r, delay, damage) {
  if (blood.marks.length >= 32) return;
  damage *= BOSS_DAMAGE;
  blood.marks.push(
    spawnHazard({ x: clamp(x, 0, world.w), y: clamp(y, 0, world.h), r, age: 0, left: delay, total: delay, damage, hit: false }),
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
// The sceptre of Amathis: a basic shot leaps on from the one it hit, up to four times.
export function bloodchainStrike(target, damage) {
  if (!player.bloodWeapon || !target) return;
  const taken = new Set([target]);
  let from = target,
    dmg = damage * 0.72,
    current = null;
  for (let hop = 0; hop < 4; hop++) {
    let best = null,
      bestD = 235;
    for (const c of enemies) {
      // The map first: how high each creature of the whole world stands is far more work to find out.
      if (Math.abs(c.x - from.x) > bestD || Math.abs(c.y - from.y) > bestD || c.hp <= 0 || taken.has(c)) continue;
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
    dealSpellDamage(current, Math.round(dmg), 0);
    current.hit = 0.16;
    if (current.hp <= 0) defeatEnemy(current);
    burst(current.x, current.y, '#ff4767', 5);
    from = current;
    dmg *= 0.76;
  }
}
// Its two great attacks, in seconds since they began. blood.draw.js paints them from the same numbers.
// half: half as wide as what hurts is painted; gap: the half opening, in radians, to either side of each ring.
export const BEAM = { fires: 1.35, gone: 6.35, half: 13 };
export const ECLIPSE = { bursts: 2, spent: 8, gone: 8.3, gap: 0.55, half: 23 };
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
    if (b.age >= BEAM.fires) {
      if (!b.fired) {
        b.fired = true;
        gameSfx('bloodSurge');
        quake(14);
      }
      b.angle += b.dir * (0.56 + blood.phase * 0.085) * dt;
      beamHitCheck(b);
    }
    if (b.age > BEAM.gone) {
      blood.beam = null;
      blood.beamIn = 7 + simRng() * 4;
    }
  } else if (!blood.special && (blood.beamIn -= dt) <= 0) {
    const p = ahead(player, 0.65);
    blood.beam = spawnHazard({ age: 0, angle: Math.atan2(p.y - e.y, p.x - e.x), dir: simRng() < 0.5 ? -1 : 1, fired: false });
    announce('FRACTURED RAY · MOVE AROUND THE GOD');
    gameSfx('warning');
  }
  blood.specialIn -= dt;
  if (!blood.special && blood.specialIn <= 0) {
    const p = ahead(player, 0.8);
    blood.special = spawnHazard({ x: p.x, y: p.y, age: 0, seed: simRng() * 6.28, hit: false });
    blood.specialIn = 15 + simRng() * 30;
    blood.beam = null;
    blood.beamIn = 6;
    blood.flash = 0.7;
    quake(28);
    playBloodVoice(2);
    announce('BLOOD ECLIPSE · FIND THE GAPS');
  }
  tickEclipse(dt);
}
export function eclipseRadius(q, k) {
  return 95 + k * 112 + Math.max(0, q.age - ECLIPSE.bursts) * 48;
}
export function eclipseGap(q, k) {
  return q.seed + k * 1.2 + (k % 2 ? -1 : 1) * Math.max(0, q.age - ECLIPSE.bursts) * 0.72;
}
export function completeBloodSummon(skip = false) {
  if (blood.state !== 'summoning') return false;
  if (skip) emit({ type: 'voiceStop' });
  const a = blood.altar,
    // Its health follows the player it is after, also when somebody else skips the scene.
    e = asPlayer(bloodFocus || curSlot, () =>
      bloodEntity(clamp(a.x + 150, 70, world.w - 70), clamp(a.y - 100, 70, world.h - 70)),
    );
  blood.entity = e;
  enemies.push(e);
  blood.state = 'fighting';
  blood.splitIn = 3;
  blood.attackIn = 2;
  blood.beamIn = 7;
  blood.specialIn = 15 + simRng() * 30;
  blood.flash = 0.8;
  quake(35);
  forEachParticipant(a, () => protect(1.8));
  splitBlood(true);
  blood.age = 6.2;
  return true;
}
function updateBlood(dt) {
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
      player.hp = player.max;
      player.energy = 100;
    });
    playBloodVoice(7);
    announce('THE BLOOD ALTAR HAS BEEN DESECRATED');
  }
  if (blood.state === 'summoning') {
    const old = blood.age;
    blood.age += dt;
    forEachParticipant(blood.altar, () => protect(0.3));
    if (old < 3.25 && blood.age >= 3.25) {
      blood.flash = 0.9;
      quake(40);
    }
    if (blood.age >= 6.2) completeBloodSummon();
    return;
  }
  if (blood.state !== 'fighting') return;
  const e = blood.entity;
  if (!e || e.hp <= 0) return;
  watchPlayers(dt);
  const ph = e.hp / e.max <= 0.2 ? 4 : e.hp / e.max <= 0.45 ? 3 : e.hp / e.max <= 0.75 ? 2 : 1;
  if (ph !== blood.phase) {
    blood.phase = ph;
    bloodVoice(Math.min(4, ph));
    blood.flash = 0.75;
    quake(32);
    splitBlood();
    blood.attackIn = 0.9;
    if (ph === 4) {
      blood.transform = 3;
      e.r = 82;
      blood.beam = null;
      blood.beamIn = 3;
      gameSfx('bloodScreech');
      announce('AMATHIS · THE TRUE FORM UNFOLDS');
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
      aim = ahead(player, 0.72),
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
      const ready = mirrors().filter((m) => m.grace <= 0);
      for (const m of ready.slice(0, 4)) bloodVolley(m, 3, 220, 12, Math.atan2(aim.y - m.y, aim.x - m.x), 0.5);
      gameSfx('storm');
    }
  }
  tickBloodMarks(dt);
}
function updateBloodEntity(e, dt) {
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
    for (const m of mirrors()) {
      if (m === e) continue;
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
        const at = ahead(player, 0.38);
        bloodVolley(e, 1, 200 + ph * 20, 10 + ph, Math.atan2(at.y - e.y, at.x - e.x));
      }
    }
  }
}
function finishBlood(e) {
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
      else announce('MIRROR SHATTERED · AMATHIS LOSES 3% MAX HP');
    }
    return;
  }
  blood.state = 'defeated';
  blood.after = AFTERMATH;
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
    killXp(e, 28);
  });
  quake(35);
  announce('AMATHIS SHATTERED · THE BLOOD MOON FADES');
}
function tickBloodMarks(dt) {
  for (let i = blood.marks.length - 1; i >= 0; i--) {
    const m = blood.marks[i];
    advanceMark(m, dt);
    m.left = m.total - m.age;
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
      if (segmentHitsCircle(...l, player.x, player.y, player.r + BEAM.half) && canReach(blood.entity, player, 'spell')) {
        bloodHurt((23 + blood.phase * 4) * BOSS_DAMAGE, 'AMATHIS · FRACTURED RAY');
        break;
      }
  });
}
function tickEclipse(dt) {
  if (blood.special) {
    const q = blood.special;
    advanceMark(q, dt);
    if (q.age >= ECLIPSE.bursts && q.age < ECLIPSE.spent) {
      if (!q.hit) {
        q.hit = true;
        gameSfx('bloodScreech');
        quake(30);
      }
      forEachHittable(() => {
        const d = Math.hypot(player.x - q.x, player.y - q.y),
          ang = Math.atan2(player.y - q.y, player.x - q.x);
        for (let k = 0; k < 3; k++) {
          const r = eclipseRadius(q, k),
            a = eclipseGap(q, k);
          if (
            Math.abs(d - r) < ECLIPSE.half + player.r &&
            Math.cos(ang - a) < Math.cos(ECLIPSE.gap) &&
            Math.cos(ang - a - Math.PI) < Math.cos(ECLIPSE.gap) &&
            groundWave(q, player)
          )
            bloodHurt((36 + blood.phase * 3) * BOSS_DAMAGE, 'BLOOD ECLIPSE');
        }
      });
    }
    if (q.age >= ECLIPSE.gone) blood.special = null;
  }
}
// ---- Multiplayer helpers for the tick ----
let bloodFocus = null; // the player Amathis is after this tick
export function worldBloodAmount() {
  return blood.state === 'fighting' ? 1 : blood.state === 'defeated' ? clamp(blood.after / AFTERMATH, 0, 1) : 0;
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
// Close enough that her voice and her moon may be needed soon (audio/audio.js, blood.draw.js).
export const nearBloodAltar = (p) => Math.hypot(p.x - startingBloodAltar.x, p.y - startingBloodAltar.y) < 2600;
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
  joins: around(() => blood.entity || blood.altar),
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
  bar() {
    const e = blood.state === 'fighting' && blood.entity;
    if (!e) return null;
    const phase = ['', 'I · THE BLOOD COVENANT', 'II · THE FRACTURED GOD', 'III · THE ENDLESS REFLECTION', 'IV · ALL IS BLOOD'][
        blood.phase
      ],
      mirrors = enemies.filter((o) => o.kind === 'bloodMirror' && o.hp > 0).length;
    return {
      title: 'BLOOD GOD AMATHIS',
      status: `${phase} · ${count(e.hp)} / ${count(e.max)} HP · ${mirrors} MIRRORS`,
      share: e.hp / e.max,
      angry: true,
    };
  },
  state: blood,
  syncSkip: ['marks'],
  hazards: () => [['B', blood.marks]],
  guestTick(dt) {
    tickBloodMarks(dt);
    if (blood.beam && blood.beam.age >= BEAM.fires && blood.entity) beamHitCheck(blood.beam);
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
