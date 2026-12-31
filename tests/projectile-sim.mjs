// Compare grouped sweeps to individual casts, including target changes during a volley and guest cleanup ordering.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true });
const errors = [];
async function trial(grouped) {
  const page = await openGame(browser, { query: '?manual&seed=12345', classId: 'ranger', errors });
  try {
    return await page.evaluate(async (grouped) => {
      const D = __riftboundDebug;
      const { asPlayer, slots, player, projectiles, enemyShots } = await import('/src/core/state.js');
      const { enemies, cows } = await import('/src/world/map.js');
      const { ownerOf } = await import('/src/core/party.js');
      const { stepProjectiles, updateProjectile } = await import('/src/player/spells.js');
      const { discardHazards, tickEnemyShots } = await import('/src/combat/hazards.js');
      const { seeded, segmentHitsCircle } = await import('/src/core/math.js');
      const dt = 1 / 60;
      D.step(dt, 3);
      const other = D.addPlayer('Bea');
      const X = 91648,
        Y = 46080; // An exact cell corner in the Helix.
      D.teleport(X, Y);
      enemies.length = cows.length = projectiles.length = 0;
      const check = (ok, message) => {
        if (!ok) throw Error(message);
      };
      const target = (x, y, extra = {}) => {
        const e = {
          x: X + x,
          y: Y + y,
          z: 100,
          kind: 'practice',
          practice: true,
          hp: 5000,
          max: 5000,
          received: 0,
          r: 14,
          ...extra,
        };
        enemies.push(e);
        return e;
      };
      function fire(x, y, extra = {}) {
        const p = {
          x: X + x,
          y: Y + y,
          z: 100,
          vx: 2880,
          vy: 0,
          r: 8,
          damage: 1,
          skill: 0,
          life: 1,
          ...extra,
        };
        projectiles.push(p);
        return p;
      }
      const sweep = () => {
        if (grouped) return stepProjectiles(dt);
        for (const p of projectiles) {
          const owner = ownerOf(p);
          if (owner) asPlayer(owner, () => updateProjectile(p, dt));
          else p.life = 0;
        }
      };
      const below = target(40, 0, { z: 0 });
      const ally = target(40, 0, { friend: true });
      const first = target(40, 0),
        second = target(40, 0);
      const far = target(150, -250);
      const wide = target(214, 254, { r: 184 });
      const grazer = { x: X + 40, y: Y - 518, z: 100, hp: 5000, ai: { state: 'neutral' } };
      cows.push(grazer);
      const blocked = target(40, -518);
      // Cache a miss, then register a new target there on the first impact.
      let damage = 0,
        spawned;
      Object.defineProperty(first, 'received', {
        get: () => damage,
        set(n) {
          damage = n;
          spawned ??= target(40, 520);
        },
      });
      const miss = fire(-0.5, 520);
      fire(-0.5, 0);
      fire(-0.5, 520, { pid: other });
      fire(-0.5, -250, { vx: 9600 }); // A long sweep beyond the cell padding.
      fire(-0.5, 254);
      fire(-0.5, -518);
      const orphan = fire(-0.5, 520, { pid: -10 });
      sweep();
      check(first.received && !second.received && !below.received && !ally.received, 'target order, friendship or elevation');
      check(miss.life > 0 && spawned?.received && !orphan.life && slots[1].avatar.combatTotal > 0, 'impact or owner lost');
      check(far.received && wide.received, 'long sweep or large target skipped');
      check(grazer.hp < 5000 && !blocked.received, 'grazer no longer blocks the shot');

      // Alternate distant origins and both owners. Include altitude changes, homing turns and oversized shots.
      projectiles.length = 0;
      const random = seeded(731);
      for (let i = 0; i < 100; i++) target(random() * 1600 - 800, random() * 1200 - 600, { r: 8 + (i % 33) });
      for (let i = 0; i < 2000; i++) {
        const angle = random() * Math.PI * 2;
        fire(random() * 1600 - 800, random() * 1200 - 600, {
          vx: Math.cos(angle) * 1200,
          vy: Math.sin(angle) * 1200,
          pid: i % 2 ? other : slots[0].id,
          homing: i % 40 === 0 ? 1 : 0,
          r: i % 57 === 0 ? 72 : 8,
          life: i % 13 ? 1 : dt,
          slope: i % 5 ? null : { rise: 170, run: 90, life: 1 },
        });
      }
      const results = [];
      for (let i = 0; i < 3; i++) {
        sweep();
        const kept = projectiles.filter((p) => p.life > 0);
        discardHazards(projectiles);
        check(kept.length === projectiles.length && kept.every((p, n) => projectiles[n] === p), 'shot order or identity changed');
        results.push(projectiles.map((p) => [p.x, p.y, p.life, p.pid]));
      }
      // Hostile sweeps must keep edge tangencies, complete crossings, vertical misses and stationary contact.
      slots[1].sim.dead = true;
      Object.assign(player, { x: X, y: Y, z: 320, inv: 0, godMode: true });
      enemyShots.length = 0;
      const survivors = [];
      function bolt(x, y, dx, dy, z = 320) {
        const p = { x: X + x, y: Y + y, z, vx: dx / dt, vy: dy / dt, r: 8, life: 1 };
        enemyShots.push(p);
        const endX = p.x + p.vx * dt,
          endY = p.y + p.vy * dt;
        if (!segmentHitsCircle(p.x, p.y, endX, endY, X, Y, player.r + p.r) || Math.abs(z - 320) > 26 + p.r) survivors.push(p);
      }
      bolt(-80, player.r + 8, 160, 0);
      bolt(0, 0, 0, 0);
      bolt(80, 80, -160, -160);
      bolt(0, 0, 0, 0, 355);
      bolt(player.r + 8.001, 0, 0, 0);
      check(survivors.length === 2, 'wrong expected hostile contacts');
      const offset = () => 240 * random() - 120;
      for (let i = 0; i < 2000; i++) bolt(offset(), offset(), offset(), offset());
      tickEnemyShots(dt);
      check(enemyShots.length === survivors.length && survivors.every((p, i) => enemyShots[i] === p), 'hostile sweep diverged');
      const marks = Array.from({ length: 2000 }, (_, hid) => ({ hid, life: 0 }));
      const gone = new Set(marks.filter((m) => m.hid % 3).map((m) => m.hid));
      const remain = marks.filter((m) => !gone.has(m.hid));
      discardHazards(marks, gone);
      check(marks.length === remain.length && remain.every((p, i) => marks[i] === p), 'guest lost an unannounced hazard');
      return { results, hits: enemies.map((e) => e.received), totals: slots.map((s) => s.avatar.combatTotal), hp: grazer.hp };
    }, grouped);
  } finally {
    await page.browserContext().close();
  }
}
try {
  const direct = await trial(false);
  const grouped = await trial(true);
  assert.deepEqual(grouped, direct);
  assert.deepEqual(errors, []);
  console.log(
    'Volley matches individual sweeps. Remaining shots per tick',
    grouped.results.map((tick) => tick.length),
  );
} finally {
  await browser.close();
}
