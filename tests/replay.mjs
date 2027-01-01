// Golden replay test: a scripted bot plays a fixed scenario with a fixed seed and fixed time steps.
// The game state is fingerprinted every 5 simulated seconds. A refactor that keeps behaviour identical
// must reproduce exactly the same fingerprints.
//
// Needs `npm run dev`.
//   npm run test:replay              compare against tests/golden/replay.json
//   npm run test:replay -- --record  (re)record the golden file (only when behaviour is SUPPOSED to change)
//
// Recording, and every run that matches, also leaves the full snapshots in tests/golden/replay.full.json (git-ignored).
// A later run that differs names the fields that changed since then.
import puppeteer, { base } from './browser.mjs';
import { compare, record } from './golden.mjs';

const soakIdx = process.argv.indexOf('--soak');
const rounds = soakIdx >= 0 ? Math.max(1, Number(process.argv[soakIdx + 1]) || 4) : 1;
// Upper limits for entity lists. The game caps these itself; exceeding one means something leaks.
// extraEnemies counts enemies on top of those the world starts with (residents, chest guards), so a bigger
// world doesn't trip it but spawns that are never cleaned up do.
const LIMITS = {
  extraEnemies: 60,
  enemyShots: 170,
  projectiles: 120,
  pickups: 250,
  stormZones: 20,
  frostNovaFx: 20,
  ritualMarks: 40,
  bloodMarks: 40,
  voidHoles: 16,
  voidRings: 10,
  particles: 200,
  damageNumbers: 300,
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
const result = await page.evaluate(async (rounds) => {
  const D = window.__riftboundDebug,
    P = D.peek(),
    dt = 1 / 60,
    CP = 5;
  const checkpoints = [];
  let simT = 0,
    nextCp = CP,
    label = '',
    deaths = 0,
    blows = 0,
    wasDead = false,
    wp = 0;
  const peak = {},
    phases = new Set(), // of NULL
    residents = P.enemies.length;
  const track = (k, n) => {
    if (!(peak[k] >= n)) peak[k] = n;
  };
  const measure = () => {
    track('enemies', P.enemies.length);
    track('extraEnemies', P.enemies.length - residents);
    track('enemyShots', P.enemyShots.length);
    track('projectiles', P.projectiles.length);
    track('pickups', P.pickups.length);
    track('stormZones', P.stormZones.length);
    track('frostNovaFx', P.frostNovaFx.length);
    track('ritualMarks', P.ritual.marks.length);
    track('bloodMarks', P.blood.marks.length);
    track('voidHoles', P.voidEncounter.holes.length);
    track('voidRings', P.voidEncounter.rings.length);
    track('particles', P.particles.length);
    track('damageNumbers', P.damageNumbers.length);
    track('bagItems', P.bag.length);
  };
  const step = (seconds, brain) => {
    const n = Math.round(seconds / dt);
    for (let i = 0; i < n; i++) {
      if (brain) brain(i);
      D.step(dt);
      simT += dt;
      if (i % 6 === 0) measure();
      if (P.dead && !wasDead) deaths++;
      wasDead = P.dead;
      if (simT >= nextCp - 1e-9) {
        // The endurance run still serialises every checkpoint. It never compares or records
        // them, so avoid retaining hundreds of MB and sending them in one DevTools message.
        const s = JSON.stringify(D.snapshot());
        checkpoints.push({ label, t: +simT.toFixed(2), ...(rounds > 1 ? { size: s.length } : { s }) });
        nextCp += CP;
      }
    }
  };
  const nearest = (maxD, filter = () => true) => {
    let best = null,
      bd = maxD;
    for (const e of P.enemies) {
      if (e.hp <= 0 || e.friend || !filter(e)) continue;
      const d = Math.hypot(e.x - P.player.x, e.y - P.player.y);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  };
  // Fights the nearest enemy (aim, hold attack, rotate spells, strafe, dash); otherwise walks waypoints.
  const fighter = (waypoints, filter) => (i) => {
    const p = P.player,
      e = nearest(650, filter);
    if (e) {
      D.aim(e.x, e.y);
      D.hold(true);
      const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
      if (i % 20 === 0) D.moveTo(d > 160 ? e.x : p.x + ((e.y - p.y) / d) * 90, d > 160 ? e.y : p.y - ((e.x - p.x) / d) * 90);
      if (i % 45 === 0) D.cast(Math.floor(i / 45) % 5);
    } else {
      D.hold(false);
      if (waypoints) {
        const w = waypoints[wp % waypoints.length];
        if (Math.hypot(w.x - p.x, w.y - p.y) < 40) wp++;
        if (i % 30 === 0) D.moveTo(w.x, w.y);
      }
    }
    if (i % 180 === 90) D.dash();
  };
  const buff = () => {
    P.player.max = 3000;
    P.player.hp = 3000;
    P.player.shotDamage = 150;
  };
  const sx = P.player.x,
    sy = P.player.y;
  const around = (r) => [
    { x: sx + r, y: sy },
    { x: sx, y: sy + r },
    { x: sx - r, y: sy },
    { x: sx, y: sy - r },
  ];

  D.start();
  (await import('/tests/veteran.mjs')).veteranKit();
  for (let round = 1; round <= rounds; round++) {
    const R = rounds > 1 ? ` #${round}` : '';
    label = 'spawn area' + R;
    step(60, fighter(around(350)));

    // Stand still beside a stalker and be hit: covers blows, armour and regeneration.
    label = 'take hits' + R;
    D.hold(false);
    D.moveTo(null);
    const foe = P.enemies.find((e) => e.kind === 'stalker' && e.hp > 0 && !e.friend && !D.collides(e.x + 40, e.y, 25));
    if (!foe) throw new Error('replay: no stalker for the take-hits segment');
    buff();
    D.teleport(foe.x + 40, foe.y);
    let health = P.player.hp;
    step(30, () => {
      if (P.player.hp < health) blows++;
      health = P.player.hp;
    });

    label = 'blood god' + R;
    buff();
    D.hold(false);
    D.teleport(P.startingBloodAltar.x, P.startingBloodAltar.y);
    D.interact();
    step(8);
    step(75, fighter(null));

    label = 'dogmonkeys + ritual' + R;
    buff();
    const { x, y } = P.sealSite;
    D.teleport(x, y);
    D.interact();
    const hunt = fighter(
      [
        { x: x + 165, y },
        { x, y: y - 165 },
        { x: x - 165, y },
        { x, y: y + 165 },
      ],
      (e) => Math.hypot(e.x - x, e.y - y) < 345,
    );
    step(110, (i) => {
      // The tenth kill determines where the god arrives. Follow it beyond the hunting
      // circle, strafe the radial volleys and use the normal dash against imminent marks.
      const god = P.ritual.entity;
      if (!god || P.ritual.state !== 'fighting') return hunt(i);
      const p = P.player;
      D.aim(god.x, god.y);
      D.hold(true);
      if (i % 10 === 0) {
        const angle = Math.atan2(p.y - god.y, p.x - god.x) + 0.48;
        D.moveTo(god.x + Math.cos(angle) * 125, god.y + Math.sin(angle) * 125);
        if (P.ritual.marks.some((m) => m.left < 0.3 && Math.hypot(m.x - p.x, m.y - p.y) < m.r + p.r)) D.dash();
      }
      if (i % 45 === 0) D.cast(Math.floor(i / 45) % 5);
    });

    label = 'arena' + R;
    buff();
    D.teleport(P.arena.x, P.arena.y);
    D.interact();
    const arenaFight = fighter([P.arena], (e) => e.arenaMob);
    step(75, (i) => {
      arenaFight(i);
      if (i % 10 === 0 && Math.hypot(P.player.x - P.arena.x, P.player.y - P.arena.y) > P.arena.r * 0.62)
        D.moveTo(P.arena.x, P.arena.y);
    });
    D.teleport(P.arena.x + P.arena.r + 200, P.arena.y);
    step(1);

    label = 'null' + R;
    buff();
    const v = P.voidEncounter;
    D.teleport(v.x + 170, v.y);
    D.hold(false);
    step(9, () => {
      const a = Math.atan2(P.player.y - v.y, P.player.x - v.x) + 0.3;
      D.moveTo(v.x + Math.cos(a) * 170, v.y + Math.sin(a) * 170);
    });
    // NULL has measured the hero by now. Far stronger from here on and kept alive, he gets through all three phases.
    const duel = fighter(null, (e) => e === v.entity);
    step(60, (i) => {
      P.player.hp = P.player.max;
      if (v.state === 'fighting') {
        P.player.shotDamage = 2500;
        phases.add(v.phase);
      }
      duel(i);
    });

    label = 'chests + shop' + R;
    buff();
    D.hold(false);
    for (const c of P.chests.slice(0, 4)) {
      D.teleport(c.x + 25, c.y);
      D.interact();
      step(0.5);
    }
    D.teleport(P.merchant.x + 30, P.merchant.y);
    D.interact();
    step(0.5);
    D.closeShop();
    step(0.5);
  }

  return {
    peak,
    checkpoints,
    deaths,
    summary: {
      simSeconds: Math.round(simT),
      deaths,
      blows,
      bloodState: P.blood.state,
      bloodPhase: P.blood.phase,
      ritual: P.ritual.state,
      ritualKills: P.ritual.kills,
      arenaBestWave: P.arena.best,
      nullPhases: phases.size,
      nullVictories: P.voidEncounter.victories,
      nullState: P.voidEncounter.state,
      level: P.player.level,
    },
  };
}, rounds);
await browser.close();

console.log(
  `Simulated ${result.summary.simSeconds}s in ${((Date.now() - t0) / 1000).toFixed(1)}s real time, ${result.checkpoints.length} checkpoints`,
);
console.log('Coverage:', result.summary);
console.log('Peak list sizes:', result.peak);
const over = Object.entries(LIMITS)
  .filter(([k, max]) => result.peak[k] > max)
  .map(([k, max]) => `${k}: ${result.peak[k]} > ${max}`);
if (over.length) errors.push('entity list over its limit (leak?): ' + over.join(', '));
// The scenario must really have played: otherwise a recording would lock in a broken game.
const sum = result.summary;
for (const [ok, msg] of [
  [sum.bloodState === 'defeated', 'Amathis was not defeated'],
  [sum.ritual === 'defeated', "N'Zhaloth was not defeated"],
  [sum.arenaBestWave >= 5, 'fewer than five arena waves cleared'],
  [sum.blows >= 3, `the hero who stood still was hit ${sum.blows} times`],
  [sum.nullPhases === 3 && sum.nullVictories >= 1, `NULL: ${sum.nullPhases} phases played, ${sum.nullVictories} victories`],
])
  if (!ok) errors.push(msg);
if (errors.length) {
  console.error('FAILED: errors during replay\n- ' + errors.join('\n- '));
  process.exit(1);
}

if (rounds > 1) {
  if (result.checkpoints.length !== Math.floor(sum.simSeconds / 5) || result.checkpoints.some((c) => !(c.size > 0)))
    throw Error('Incomplete soak checkpoints');
  console.log(`Soak run (${rounds} rounds) passed: no errors, all lists within limits`);
  process.exit(0);
}
if (process.argv.includes('--record')) {
  record('replay.json', { seed: 12345, dt: '1/60', summary: result.summary }, result.checkpoints);
  process.exit(0);
}
const difference = compare('replay.json', result.checkpoints);
if (difference) {
  console.error('FAILED: ' + difference);
  process.exit(1);
}
console.log('Replay matches golden: behaviour unchanged');
