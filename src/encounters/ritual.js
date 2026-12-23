// N'Zhaloth, the God Beneath: kill counter, summon, phases, rewards.
import { canReach, spaceDistance } from '../combat/altitude.js';
import { enemyShot, spawnHazard } from '../combat/hazards.js';
import { BOSS_DAMAGE, BOSS_SHOT_SPEED, whiteBorder, world } from '../core/constants.js';
import { burst, gameSfx, setShake, shakeAtLeast, toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { alivePlayers, asNearest, forEachHittable, forEachParticipant, nearestAlive, partyScale } from '../core/party.js';
import { asPlayer, curSlot, enemyShots, pickups, player, state } from '../core/state.js';
import { dungeon } from './dungeon.js';
import { encounterActive } from './rules.js';
import { bossRelic } from '../items/gear.js';
import { hurtPlayer } from '../player/damage.js';
import { killXp } from '../player/progress.js';
import { enemies, sealSite } from '../world/map.js';

// One-time optional world boss.
export const nearSeal = (a = player, r = 620) => Math.hypot(a.x - sealSite.x, a.y - sealSite.y) < r;
export const PAUSES = [0, 2.8, 2.25, 1.8]; // seconds between attacks, by phase (its pose reads them too: render/abyssal.js)
export const ritual = {
  awake: false,
  kills: 0,
  state: 'hunting',
  age: 0,
  x: 0,
  y: 0,
  entity: null,
  marks: [],
  flash: 0,
  after: 0,
};
export function recordMonkeyKill(increment = true) {
  if (!ritual.awake || !nearSeal()) return;
  if (increment) ritual.kills = Math.min(10, 1 + ritual.kills);
  if (ritual.state !== 'hunting') return;

  if (ritual.kills < 10 || encounterActive() || player.x >= whiteBorder || state.time < state.ritualRetryAt) return;
  ritual.state = 'summoning';
  ritual.age = 0;
  ritual.flash = 0.6;
  const a = player.face;
  ritual.x = clamp(player.x + Math.cos(a) * 180, 90, world.w - 90);
  ritual.y = clamp(player.y + Math.sin(a) * 180, 90, world.h - 90);
  forEachParticipant(ritual, () => {
    player.inv = Math.max(player.inv, 4.6);
    player.energy = 100;
    player.hp = Math.min(player.max, player.hp + 35);
  });
  toast('TEN SOULS · THE GOD BENEATH AWAKENS');
  gameSfx('summon');
}
function updateRitual(dt) {
  ritual.flash = Math.max(0, ritual.flash - dt * 1.5);
  ritual.after = Math.max(0, ritual.after - dt);
  if (ritual.state === 'summoning') {
    const before = ritual.age;
    ritual.age += dt;
    player.inv = Math.max(player.inv, 0.25);
    shakeAtLeast(8 + ritual.age * 7);
    if (before < 2.3 && ritual.age >= 2.3) {
      ritual.flash = 0.75;
      gameSfx('summonRise');
    }
    if (ritual.age >= 4) {
      const hp = Math.round(Math.max(640, Math.round(player.shotDamage * 19)) * partyScale(ritual));
      const e = {
        kind: 'horrorGod',
        x: ritual.x,
        y: ritual.y,
        hp,
        max: hp,
        r: 52,
        hit: 0,
        slow: 0,
        phase: 1,
        attackIn: 1.6,
        pattern: 0,
        ai: { state: 'combat', returnX: ritual.x, returnY: ritual.y },
      };
      ritual.entity = e;
      ritual.state = 'fighting';
      enemies.push(e);
      ritual.flash = 0.95;
      setShake(35);
      player.inv = Math.max(player.inv, 1.2);
      burst(e.x, e.y, '#e758c9', 32);
      toast('N’ZHALOTH · THE GOD BENEATH');
      gameSfx('roar');
    }
  }
  tickRitualMarks(dt);
}
function updateHorror(e, dt) {
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  const phase = e.hp / e.max <= 0.3 ? 3 : e.hp / e.max <= 0.65 ? 2 : 1;
  if (phase !== e.phase) {
    e.phase = phase;
    ritual.flash = 0.6;
    setShake(25);
    e.attackIn = 0.9;
    gameSfx('roar');
    toast(phase === 2 ? 'THE THOUSAND EYES OPEN' : 'REALITY IS UNRAVELLING');
  }
  const dx = player.x - e.x,
    dy = player.y - e.y,
    d = Math.hypot(dx, dy) || 1,
    speed = (75 + phase * 20) * (e.slow > 0 ? 0.55 : 1);
  if (d > 175) {
    e.x = clamp(e.x + (dx / d) * speed * dt, 52, world.w - 52);
    e.y = clamp(e.y + (dy / d) * speed * dt, 52, world.h - 52);
  }
  e.attackIn -= dt;
  if (e.attackIn <= 0) {
    e.pattern++;
    e.attackIn = PAUSES[phase];
    if (e.pattern % 2 === 1) {
      const n = phase === 1 ? 1 : phase === 2 ? 3 : 5;
      for (let i = 0; i < n; i++) {
        const a = i * 2.399 + e.pattern;
        const rad = i ? 95 + 25 * (i % 2) : 0;
        ritual.marks.push(
          spawnHazard({
            x: clamp(player.x + Math.cos(a) * rad, 0, world.w),
            y: clamp(player.y + Math.sin(a) * rad, 0, world.h),
            r: i ? 44 : 68,
            left: 1.12,
            total: 1.12,
            damage: (15 + phase * 2) * BOSS_DAMAGE,
            hit: false,
          }),
        );
      }
      gameSfx('warning');
    } else {
      const n = 8 + phase * 4,
        a = Math.atan2(dy, dx);
      for (let i = 0; i < n; i++) {
        const ang = a + (i * Math.PI * 2) / n;
        enemyShots.push(
          enemyShot(
            {
              x: e.x,
              y: e.y,
              vx: Math.cos(ang) * (150 + phase * 23) * BOSS_SHOT_SPEED,
              vy: Math.sin(ang) * (150 + phase * 23) * BOSS_SHOT_SPEED,
              life: 3.4,
              r: 8,
              damage: (10 + phase * 2) * BOSS_DAMAGE,
              horror: true,
            },
            e,
            player,
          ),
        );
      }
      gameSfx('void');
    }
  }
  if (spaceDistance(e, player) < e.r + player.r && player.inv <= 0 && canReach(e, player, 'melee')) {
    hurtPlayer(16 * BOSS_DAMAGE, 0.75, 12, 'Abyssal Horror');
  }
}
function finishHorror(e) {
  ritual.state = 'defeated';
  ritual.marks.length = 0;
  ritual.after = 3;
  ritual.flash = 0.7;
  setShake(30);
  for (let i = enemyShots.length - 1; i >= 0; i--) if (enemyShots[i].horror) enemyShots.splice(i, 1);
  forEachParticipant(e, () => {
    bossRelic('horror', e);
    for (let i = 0; i < 8; i++) {
      let a = (i * Math.PI) / 4;
      pickups.push({
        pid: curSlot.id,
        x: e.x + Math.cos(a) * 45,
        y: e.y + Math.sin(a) * 45,
        type: i < 4 ? 'demonCore' : i < 6 ? 'frostCrystal' : 'coin',
        life: 40,
        bob: i,
      });
    }
    killXp(e, 13);
  });
  burst(e.x, e.y, '#f2a1ff', 36);
  toast('N’ZHALOTH BANISHED · THE WORLD REMEMBERS');
  gameSfx('victory');
  state.dogmonkeyWaveIn = Infinity;
  for (const m of enemies)
    if (m.kind === 'dogmonkey' && m.hp > 0) {
      m.hp = 0;
      m.rewarded = true;
      burst(m.x, m.y, '#8b3856', 5);
    }
}
// ---- Hazard ticks (Phase 4): one function per hazard kind, each checks only the players this machine is
// responsible for (hittablePlayers). The host runs them inside the encounter updates; a network guest runs
// the same functions for its own player.
function tickRitualMarks(dt) {
  for (let i = ritual.marks.length - 1; i >= 0; i--) {
    const m = ritual.marks[i];
    m.left -= dt;
    if (m.left <= 0) {
      if (!m.hit) {
        m.hit = true;
        gameSfx('impact');
        forEachHittable(() => {
          if (Math.hypot(player.x - m.x, player.y - m.y) < m.r + player.r && player.inv <= 0 && canReach(m, player, 'area')) {
            hurtPlayer(m.damage, 0.7, 13, 'ABYSSAL RUPTURE');
          }
        });
      }
      if (m.left < -0.32) ritual.marks.splice(i, 1);
    }
  }
}

export const ritualFight = {
  id: 'ritual',
  hint: () =>
    ritual.state === 'hunting' && !ritual.awake && nearSeal(player, 85) ? 'E · BEGIN THE FORBIDDEN RITE · TEN HOUNDS' : '',
  start() {
    if (encounterActive() || !nearSeal(player, 85) || ritual.state !== 'hunting') return;
    ritual.awake = true;
    state.dogmonkeyWaveIn = 1.4;
    toast('STAY WITHIN THE VIOLET SEAL · KILL TEN HOUNDS');
    gameSfx('horn');
  },
  journal: () => ({
    title: 'The Violet Seal',
    text: 'Captain Elira in Hearthmere knows the way. Press E at the seal and hunt ten hounds nearby to bring out N’Zhaloth. Leave to stop the waves. Return and press E to resume.',
  }),
  busy: () => ritual.state === 'summoning' || ritual.state === 'fighting',
  reset() {
    ritual.awake = false;
    if (!ritualFight.busy()) return;
    ritual.state = 'hunting';
    ritual.entity = null;
    ritual.marks.length = 0;
    ritual.age = 0;
    ritual.flash = 0;
    ritual.after = 0;
    state.ritualRetryAt = state.time + 25;
  },
  update(dt) {
    if (ritual.state === 'hunting' && ritual.awake && !alivePlayers().some((s) => nearSeal(s.avatar))) {
      ritual.awake = false;
      for (const e of enemies) if (e.kind === 'dogmonkey') e.hp = 0;
      toast('RITE PAUSED · RETURN TO THE SEAL TO RESUME');
    }
    if (dungeon.active) return;
    // Ten souls were collected while another fight was going on: summon it as soon as possible.
    if (ritual.awake && state.time >= state.ritualRetryAt && ritual.state === 'hunting' && ritual.kills >= 10) {
      const s = alivePlayers().find((s) => nearSeal(s.avatar));
      if (s) asPlayer(s, () => recordMonkeyKill(false));
    }
    asPlayer(nearestAlive(ritual.entity || ritual), () => updateRitual(dt));
  },
  owns: (e) => e.kind === 'horrorGod',
  updateMob: asNearest(updateHorror),
  kill: finishHorror,
  state: ritual,
  syncSkip: ['marks'],
  hazards: () => [['R', ritual.marks]],
  guestTick: tickRitualMarks,
  everywhere: true,
  marks: () =>
    ritual.entity?.hp > 0
      ? [[ritual.entity.x, ritual.entity.y, '#ff69da', 5]]
      : ritual.state === 'hunting'
        ? [[sealSite.x, sealSite.y, '#ec8fff', 5]]
        : [],
};
