// N'Zhaloth, the God Beneath: kill counter, summon, phases, rewards.
import { canReach, spaceDistance } from '../combat/altitude.js';
import { advanceMark, enemyShot, spawnHazard } from '../combat/hazards.js';
import { BOSS_DAMAGE, BOSS_SHOT_SPEED, whiteBorder, world } from '../core/constants.js';
import { announce, burst, fightSfx, gameSfx, quake, toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { alivePlayers, around, asNearest, forEachHittable } from '../core/party.js';
import { forEachParticipant, nearestAlive, partyScale } from '../core/party.js';
import { asPlayer, curSlot, enemyShots, pickups, player, state } from '../core/state.js';
import { dungeon } from './dungeon.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { bossRelic } from '../items/gear.js';
import { hurtPlayer, protect } from '../player/damage.js';
import { receiveHealing } from '../player/healing.js';
import { killXp } from '../player/progress.js';
import { enemies, sealSite } from '../world/map.js';

// One-time optional world boss.
export const RITE_REACH = 620; // the violet ring around the seal: outside it the rite pauses
export const nearSeal = (a = player, r = RITE_REACH) => Math.hypot(a.x - sealSite.x, a.y - sealSite.y) < r;
const FIRST_WAVE = 1.4; // seconds until the first hounds come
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
    protect(4.6); // longer than the summoning
    player.energy = 100;
    receiveHealing(35);
  });
  announce('TEN SOULS · THE GOD BENEATH AWAKENS');
  gameSfx('summon');
}
function updateRitual(dt) {
  ritual.flash = Math.max(0, ritual.flash - dt * 1.5);
  ritual.after = Math.max(0, ritual.after - dt);
  if (ritual.state === 'summoning') {
    const before = ritual.age;
    ritual.age += dt;
    quake(8 + ritual.age * 7);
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
      quake(35);
      forEachParticipant(ritual, () => protect(1.2));
      burst(e.x, e.y, '#e758c9', 32);
      announce('N’ZHALOTH · THE GOD BENEATH');
      gameSfx('roar');
    }
  }
  tickRitualMarks(dt);
}
function updateHorror(e, dt) {
  const phase = e.hp / e.max <= 0.3 ? 3 : e.hp / e.max <= 0.65 ? 2 : 1;
  if (phase !== e.phase) {
    e.phase = phase;
    ritual.flash = 0.6;
    quake(25);
    e.attackIn = 0.9;
    gameSfx('roar');
    announce(phase === 2 ? 'THE THOUSAND EYES OPEN' : 'REALITY IS UNRAVELLING');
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
            age: 0,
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
  quake(30);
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
  announce('N’ZHALOTH BANISHED · THE WORLD REMEMBERS');
  gameSfx('victory');
  for (const m of enemies)
    if (m.kind === 'dogmonkey' && m.hp > 0) {
      m.hp = 0;
      m.rewarded = true;
      burst(m.x, m.y, '#8b3856', 5);
    }
}
// The host runs this inside updateRitual(), a guest for their own player (forEachHittable).
function tickRitualMarks(dt) {
  for (let i = ritual.marks.length - 1; i >= 0; i--) {
    const m = ritual.marks[i];
    advanceMark(m, dt);
    m.left = m.total - m.age;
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
    if (!nearSeal(player, 85) || ritual.state !== 'hunting') return;
    if (encounterActive()) return fightBusyToast();
    ritual.awake = true;
    state.dogmonkeyWaveIn = FIRST_WAVE;
    announce('STAY WITHIN THE VIOLET SEAL · KILL TEN HOUNDS');
    fightSfx('horn');
  },
  journal: () => ({
    title: 'The Violet Seal',
    text: 'Captain Elira in Hearthmere knows the way. Press E at the seal and hunt ten hounds nearby to bring out N’Zhaloth. Leave to stop the waves. Return and press E to resume.',
  }),
  busy: () => ritual.state === 'summoning' || ritual.state === 'fighting',
  bar() {
    const e = ritual.state === 'fighting' && ritual.entity;
    if (!e) return null;
    return {
      title: 'N’ZHALOTH · THE GOD BENEATH',
      status: ['', 'I · THE AWAKENING', 'II · THE THOUSAND EYES', 'III · THE END OF ALL THINGS'][e.phase],
      share: e.hp / e.max,
      angry: true,
    };
  },
  joins: around(() => ritual.entity || (ritual.state === 'hunting' ? sealSite : ritual)),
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
      asPlayer(nearestAlive(sealSite), () => toast('RITE PAUSED · RETURN TO THE SEAL TO RESUME'));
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
