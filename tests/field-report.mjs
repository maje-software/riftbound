// Optional balance probe. Use fresh level-one humans, one practice target, a 30-second attack window and one second for shots to land.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const matrix = process.argv.includes('--matrix');
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const rows = [];
  for (const level of matrix ? [1, 15, 40] : [1])
    for (const rotation of matrix
      ? ['stationary', 'moving', 'pack']
      : process.argv.includes('--moving')
        ? ['moving']
        : [false, true])
      for (const id of ['warrior', 'shadowstalker', 'ranger', 'mage', 'necromancer', 'hemomancer']) {
        const context = await browser.createBrowserContext();
        try {
          const page = await context.newPage();
          await page.goto(base + '?manual&seed=12345');
          await page.waitForSelector('[data-class=warrior]');
          await page.click('[data-class=' + id + ']');
          await page.click('[data-race=human]');
          await startCampaign(page);
          const row = await page.evaluate(
            async (rotation, level) => {
              const D = __riftboundDebug,
                dt = 1 / 60,
                a = D.peek().player;
              const { state, projectiles } = await import('/src/core/state.js');
              const { learned } = await import('/src/player/training.js');
              const { enemies } = await import('/src/world/map.js');
              const { setSupport } = await import('/src/world/elevation.js');
              const { recoveryTime, gainXp } = await import('/src/player/progress.js');
              while (a.level < level) gainXp(a.nextXp - a.xp);
              enemies.length = 0;
              D.step(dt, 3);
              const z = setSupport(
                { x: a.x + 58, y: a.y, r: 21, max: 100000, hp: 100000, hit: 0, kind: 'practice', practice: true, received: 0 },
                a.surfaceId,
              );
              enemies.push(z);
              const result = { hero: a.classId, level, rotation, interval: Math.round(1000 * recoveryTime(0)) };
              // The second trial uses the class's natural range. One ability attempt every 250 ms.
              const melee = ['warrior', 'shadowstalker'].includes(a.classId);
              for (const distance of rotation ? [melee ? 58 : 280] : [58, 280]) {
                state.skillCooldowns.fill(0);
                a.energy = 100;
                projectiles.length = 0;
                z.received = 0;
                z.x = a.x + (rotation === 'moving' ? 58 : distance);
                setSupport(z, a.surfaceId);
                if (rotation === 'pack') for (const dy of [-46, 46]) enemies.push(setSupport({ ...z, y: z.y + dy }, a.surfaceId));
                D.aim(z.x, z.y);
                D.hold(true);
                if (!rotation) D.step(dt, 1800);
                else {
                  const counts = [0, 0, 0, 0, 0],
                    origin = a.x;
                  for (let t = 0; t < 1800; t += 15) {
                    D.aim(z.x, z.y);
                    const ready = [2, 1, 4, 3].find(
                      (i) => learned(i) && state.skillCooldowns[i] <= 0 && a.energy >= D.peek().slots[0].skills[i].cost,
                    );
                    if (ready) D.cast(ready);
                    if (rotation === 'moving') {
                      // A stationary hero faces a target running radially between 58 and 280 units.
                      // Each ten-second lap has a four-second hold at either end and two one-second sprints.
                      for (let j = 0; j < 15; j++) {
                        const u = ((t + j) % 600) / 60;
                        z.x = origin + 58 + 222 * Math.min(1, Math.max(0, u - 4), 10 - u);
                        setSupport(z);
                        D.step(dt);
                      }
                    } else D.step(dt, 15);
                    if (ready && state.skillCooldowns[ready] > 0) counts[ready]++;
                  }
                  result.casts = counts.slice(1).join('/');
                }
                D.hold(false);
                D.step(dt, 60);
                result[rotation === 'moving' ? 'moving' : distance === 58 ? 'close' : 'range'] = Number(
                  (z.received / 30).toFixed(1),
                );
              }
              if (rotation) {
                const log = D.peek().slots[0].breakdown || {};
                const total = Object.values(log).reduce((a, b) => a + b, 0);
                result.dps = +(total / 30).toFixed(1);
                result.sources = Object.fromEntries(Object.entries(log).map(([k, v]) => [k, +(v / 30).toFixed(1)]));
                if (Math.abs(total - enemies.filter((e) => e.practice).reduce((s, e) => s + e.received, 0)) > 0.1)
                  throw Error('damage accounting drift');
              }
              return result;
            },
            rotation,
            level,
          );
          assert.equal(row.hero, id);
          rows.push(row);
          console.log(JSON.stringify(row));
        } finally {
          await context.close();
        }
      }
  console.table(rows);
} finally {
  await browser.close();
}
