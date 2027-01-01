// Co-op replay: two bot-driven players play through every boss together (seed 12345, fixed 1/60 s steps).
// Checks the Phase 3 goals and fingerprints the state like the solo replay.
//
//   npm run test:coop              run, check goals, compare with tests/golden/replay-coop.json
//   npm run test:coop -- --record  re-record the fingerprint golden (only for intended changes)
import puppeteer, { base } from './browser.mjs';
import { compare, record } from './golden.mjs';

// extraEnemies: on top of those the world starts with (see replay.mjs).
const LIMITS = {
  extraEnemies: 80,
  enemyShots: 170,
  projectiles: 160,
  pickups: 400,
  ritualMarks: 40,
  bloodMarks: 40,
  voidHoles: 16,
  voidRings: 10,
};

const browser = await puppeteer.launch({
  headless: 'new',
  defaultViewport: { width: 1280, height: 800 },
  protocolTimeout: 900000,
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('page error: ' + e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console error: ' + m.text());
});
await page.goto(base + '?seed=12345&manual', { waitUntil: 'load' });

const t0 = Date.now();
const result = await page.evaluate(async () => {
  const D = window.__riftboundDebug,
    P = D.peek(),
    dt = 1 / 60,
    CP = 5;
  D.addPlayer('Player 2');
  const [S1, S2] = P.slots;
  const initial = P.slots.map((s) => s.bag.length);
  const checkpoints = [],
    peak = {},
    residents = P.enemies.length,
    stats = { 1: { hurt: 0, downs: 0 }, 2: { hurt: 0, downs: 0 } };
  const last = { 1: { hp: S1.avatar.hp, downed: false }, 2: { hp: S2.avatar.hp, downed: false } };
  let simT = 0,
    nextCp = CP,
    label = '',
    wipes = 0,
    wasAllDown = false;
  const track = (k, n) => {
    if (!(peak[k] >= n)) peak[k] = n;
  };
  const observe = () => {
    for (const s of P.slots) {
      const l = last[s.id];
      if (s.avatar.hp < l.hp && !s.sim.dead) stats[s.id].hurt++;
      if (s.sim.downed && !l.downed) stats[s.id].downs++;
      l.hp = s.avatar.hp;
      l.downed = s.sim.downed;
    }
    const allDown = P.slots.every((s) => s.sim.dead);
    if (allDown && !wasAllDown) wipes++;
    wasAllDown = allDown;
  };
  const step = (seconds, brain) => {
    const n = Math.round(seconds / dt);
    for (let i = 0; i < n; i++) {
      if (brain) brain(i);
      D.use(null);
      D.step(dt);
      simT += dt;
      observe();
      if (i % 6 === 0) {
        track('enemies', P.enemies.length);
        track('extraEnemies', P.enemies.length - residents);
        track('enemyShots', P.enemyShots.length);
        track('projectiles', P.projectiles.length);
        track('pickups', P.pickups.length);
        track('ritualMarks', P.ritual.marks.length);
        track('bloodMarks', P.blood.marks.length);
        track('voidHoles', P.voidEncounter.holes.length);
        track('voidRings', P.voidEncounter.rings.length);
      }
      if (simT >= nextCp - 1e-9) {
        checkpoints.push({ label, t: +simT.toFixed(2), s: JSON.stringify(D.snapshot()) });
        nextCp += CP;
      }
    }
  };
  // Same fighting brain as the solo replay, for any player.
  const wps = { 1: 0, 2: 0 };
  const fighterFor =
    (slot, waypoints, filter = () => true) =>
    (i) => {
      D.use(slot.id);
      const p = slot.avatar;
      if (slot.sim.dead) {
        D.hold(false);
        return;
      }
      let e = null,
        bd = 650;
      for (const x of P.enemies) {
        if (x.hp <= 0 || x.friend || !filter(x)) continue;
        const d = Math.hypot(x.x - p.x, x.y - p.y);
        if (d < bd) {
          bd = d;
          e = x;
        }
      }
      // Revive a downed teammate first.
      const down = P.slots.find((o) => o !== slot && o.sim.downed);
      if (down) {
        D.hold(false);
        if (i % 10 === 0) D.moveTo(down.avatar.x + 15, down.avatar.y);
        return;
      }
      // Walk-over only awards gold and motes. Both heroes explicitly pick up nearby gear.
      if (i % 15 === 0 && slot.progress.unclaimed?.some((d) => Math.hypot(d.x - p.x, d.y - p.y) < 76)) D.interact();
      const off = slot.id * 7;
      if (e) {
        D.aim(e.x, e.y);
        D.hold(true);
        const d = Math.hypot(e.x - p.x, e.y - p.y) || 1,
          side = slot.id === 1 ? 1 : -1;
        if ((i + off) % 20 === 0)
          D.moveTo(d > 160 ? e.x : p.x + ((side * (e.y - p.y)) / d) * 90, d > 160 ? e.y : p.y - ((side * (e.x - p.x)) / d) * 90);
        if ((i + off) % 45 === 0) D.cast(Math.floor(i / 45) % 5);
      } else {
        D.hold(false);
        if (waypoints) {
          const w = waypoints[wps[slot.id] % waypoints.length];
          if (Math.hypot(w.x - p.x, w.y - p.y) < 40) wps[slot.id]++;
          if ((i + off) % 30 === 0) D.moveTo(w.x, w.y);
        }
      }
      if ((i + off) % 180 === 90) D.dash();
    };
  const both = (a, b) => (i) => {
    a(i);
    b(i);
  };
  const tp = (x, y) => {
    D.use(1);
    D.teleport(x, y);
    D.use(2);
    D.teleport(x + 45, y + 20);
    D.use(null);
  };
  const buff = () => {
    for (const s of P.slots) {
      s.avatar.max = 3000;
      s.avatar.hp = Math.max(s.avatar.hp, 3000);
      s.avatar.shotDamage = 150;
    }
  };
  const sx = S1.avatar.x,
    sy = S1.avatar.y;
  const around = (r, k) => [
    { x: sx + r, y: sy + k },
    { x: sx + k, y: sy + r },
    { x: sx - r, y: sy - k },
    { x: sx - k, y: sy - r },
  ];
  const checks = {};

  D.start();
  (await import('/tests/veteran.mjs')).veteranKit();
  label = 'spawn area';
  step(45, both(fighterFor(S1, around(350, 0)), fighterFor(S2, around(300, 60))));

  // Nobody may be in the middle of dying: they would respawn far from the altar.
  for (let i = 0; i < 60 && P.slots.some((s) => s.sim.dead || s.sim.downed); i++) step(0.5);
  label = 'blood god';
  buff();
  tp(P.startingBloodAltar.x, P.startingBloodAltar.y);
  D.use(1);
  D.teleport(P.startingBloodAltar.x, P.startingBloodAltar.y);
  D.interact();
  D.use(null);
  const alive = () => {
    const b = P.blood.entity;
    if (b) b.hp = Math.max(b.hp, b.max * 0.5);
  };
  step(8, alive);
  // Player 2 runs off to circle NULL's altar mid-fight: must not summon NULL or break the Blood God fight.
  const v = P.voidEncounter;
  D.use(2);
  D.teleport(v.x + 170, v.y);
  D.use(null);
  // Amathis must outlast that walk.
  step(
    10,
    both(fighterFor(S1, null), () => {
      alive();
      D.use(2);
      const a = Math.atan2(S2.avatar.y - v.y, S2.avatar.x - v.x) + 0.3;
      D.moveTo(v.x + Math.cos(a) * 170, v.y + Math.sin(a) * 170);
    }),
  );
  checks.farAwayPlayer = { bloodState: P.blood.state, nullState: v.state, scaledAmathisHp: P.blood.entity && P.blood.entity.max };
  D.use(2);
  D.teleport(S1.avatar.x + 40, S1.avatar.y);
  D.use(null);
  step(80, both(fighterFor(S1, null), fighterFor(S2, null)));
  checks.bloodAfterFight = P.blood.state;

  label = 'dogmonkeys + ritual';
  buff();
  const { x, y } = P.sealSite;
  tp(x, y);
  D.use(1);
  D.interact();
  D.use(null);
  const circle = [
    { x: x + 165, y },
    { x, y: y - 165 },
    { x: x - 165, y },
    { x, y: y + 165 },
  ];
  const inSeal = (e) => e.kind == 'dogmonkey' || e.kind == 'horrorGod' || Math.hypot(e.x - x, e.y - y) < 560; // stay within the seal, or the rite pauses
  const hunt = both(fighterFor(S1, circle, inSeal), fighterFor(S2, circle.slice().reverse(), inSeal));
  step(120, (i) => {
    // Two simultaneous chases can take both heroes beyond the boundary. Walk back and resume via E,
    // just as the journal instructs. Keep the ten kills and the full boss defeat as required checks.
    if (i > 0 && P.ritual.state === 'hunting' && !P.ritual.awake) {
      for (const s of [S1, S2]) {
        if (s.sim.dead || s.sim.downed) continue;
        D.use(s.id);
        D.hold(false);
        if (Math.hypot(s.avatar.x - x, s.avatar.y - y) < 76) {
          D.interact();
          break;
        }
        D.moveTo(x, y);
      }
    } else hunt(i);
  });

  label = 'arena';
  buff();
  tp(P.arena.x, P.arena.y);
  D.use(1);
  D.interact();
  D.use(null);
  const inArena = (e) => Math.hypot(e.x - P.arena.x, e.y - P.arena.y) < P.arena.r;
  // Keep both heroes in the fight during wave breaks. Without a target, repeated dashes
  // along the previous aim can carry the entire party out of the arena after one wave.
  const arenaFight = both(fighterFor(S1, null, inArena), fighterFor(S2, null, inArena));
  step(75, (i) => {
    arenaFight(i);
    if (i % 10) return;
    for (const s of [S1, S2]) {
      if (s.sim.dead || Math.hypot(s.avatar.x - P.arena.x, s.avatar.y - P.arena.y) <= P.arena.r * 0.62) continue;
      D.use(s.id);
      D.moveTo(P.arena.x, P.arena.y);
    }
  });
  tp(P.arena.x + P.arena.r + 200, P.arena.y);
  step(1);

  label = 'null';
  buff();
  tp(v.x + 170, v.y);
  step(9, () => {
    for (const s of P.slots) {
      D.use(s.id);
      const a = Math.atan2(s.avatar.y - v.y, s.avatar.x - v.x) + 0.3;
      D.moveTo(v.x + Math.cos(a) * 170, v.y + Math.sin(a) * 170);
    }
  });
  step(40, both(fighterFor(S1, null), fighterFor(S2, null)));

  const pl = (s) => ({
    level: s.avatar.level,
    bag: s.bag.length,
    acquired: s.bag.length - initial[s.id - 1],
    coins: s.lootState.coins,
  });
  return {
    checkpoints,
    peak,
    checks,
    stats,
    wipes,
    summary: {
      simSeconds: Math.round(simT),
      bloodState: P.blood.state,
      ritual: P.ritual.state,
      arenaBestWave: P.arena.best,
      nullState: v.state,
      nullVictories: v.victories,
      player1: pl(S1),
      player2: pl(S2),
    },
  };
});
await browser.close();

console.log(
  `Simulated ${result.summary.simSeconds}s in ${((Date.now() - t0) / 1000).toFixed(1)}s real time, ${result.checkpoints.length} checkpoints`,
);
console.log('Summary:', JSON.stringify(result.summary));
console.log(
  'Checks:',
  JSON.stringify(result.checks),
  '| per player:',
  JSON.stringify(result.stats),
  '| team wipes:',
  result.wipes,
);

// Phase 3 goals.
const s = result.summary,
  c = result.checks,
  fail = [...errors];
const want = (cond, msg) => {
  if (!cond) fail.push(msg);
};
want(c.farAwayPlayer.bloodState === 'fighting', 'Blood God fight broke when player 2 left to circle the NULL altar');
want(c.farAwayPlayer.nullState === 'dormant', 'NULL was summoned during the Blood God fight');
want(s.bloodState === 'defeated', 'Amathis was not defeated together');
want(s.ritual === 'defeated', "N'Zhaloth was not defeated together");
want(s.arenaBestWave >= 5, 'fewer than five arena waves cleared together');
want(result.peak.voidRings > 0, 'NULL was never summoned');
want(s.player1.level > 1 && s.player2.level > 1, 'both players should have levelled up');
want(result.stats[1].hurt > 0 && result.stats[2].hurt > 0, 'both players should have taken damage');
want(
  s.player1.acquired > 0 && s.player2.acquired > 0 && s.player1.coins > 0 && s.player2.coins > 0,
  'both players should have collected loot',
);
for (const [k, max] of Object.entries(LIMITS)) want(!(result.peak[k] > max), `${k} over limit: ${result.peak[k]} > ${max}`);

const recording = process.argv.includes('--record');
if (recording && !fail.length)
  record('replay-coop.json', { seed: 12345, dt: '1/60', players: 2, summary: s }, result.checkpoints);
if (!recording) {
  const difference = compare('replay-coop.json', result.checkpoints);
  if (difference) fail.push(difference);
}
if (fail.length) {
  console.error('FAILED\n- ' + fail.join('\n- '));
  process.exit(1);
}
console.log(recording ? 'Co-op goals met' : 'Co-op replay passed: goals met and behaviour unchanged');
