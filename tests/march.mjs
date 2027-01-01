// Trace every Helix route, progress all objectives, then bind the three shards in a breached world.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const errors = [];
  const page = await openGame(browser, { classId: 'warrior', raceId: 'human', errors });
  await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    D.step(1 / 60, 2);
    const { state, localSlot, player, bag } = await import('/src/core/state.js');
    const {
      helix: h,
      roomAt,
      checkpoint,
      helixWall,
      objective,
      quotas,
      manual,
      needsSweep,
    } = await import('/src/world/helix.js');
    const { helixFight: raid } = await import('/src/encounters/helix.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { enemies } = await import('/src/world/map.js');
    const { followPlayer } = await import('/src/core/camera.js');
    const { breakSeals } = await import('/src/world/breach.js');
    const { eliteFight } = await import('/src/enemies/elites.js');
    const { vortex } = await import('/src/world/vortex.js');
    const check = (condition, label) => {
      if (!condition) throw new Error(label);
    };
    const move = (p) => {
      teleportTo(p.x, p.y);
      followPlayer();
    };
    const walkable = (p) => !helixWall(p.x, p.y, player.r);
    const tick = () => {
      state.time += 1 / 60;
      raid.update(1 / 60);
    };
    localSlot.progress.skyborne = localSlot.progress.orisonHeard = true;
    window.roomTest = (i) => {
      Object.assign(h, { step: i, mode: 'ready', shields: 0, locks: 0 });
      const c = roomAt();
      check(walkable(checkpoint()), 'Unsafe arrival ' + c.name);
      move(c);
      tick();
      D.render();
      return c.task;
    };
    window.clearTest = () => {
      const i = h.step,
        c = roomAt(),
        task = c.task;
      if (task === 'boss') {
        raid.reset();
        return;
      }
      for (let f = 0; f < 70 && i === h.step; f++) {
        check(h.mode === 'trial', c.name + ' unexpected ' + h.mode);
        if (h.hits < quotas[task]) {
          const goal = objective();
          check(walkable(goal), task + ' unreachable ' + h.hits);
          move(goal);
          if (manual(task)) raid.start();
        }
        for (const e of enemies.filter((e) => raid.owns(e) && e.hp > 0)) {
          if (e.relay || (needsSweep(task) && h.hits >= quotas[task])) {
            e.hp = 0;
            raid.kill(e);
          }
        }
        tick();
      }
      check(h.step === i + 1 && h.mode === 'ready', task + ' stuck ' + [h.mode, h.hits, h.held, h.remaining, h.locks]);
      for (const path of c.spans)
        for (let j = 1; j < path.length; j++) {
          const a = path[j - 1],
            b = path[j];
          for (let u = 0; u <= 100; u++) {
            check(walkable({ x: a.x + ((b.x - a.x) * u) / 100, y: a.y + ((b.y - a.y) * u) / 100 }), task + ' gap in span');
          }
        }
    };
    window.deathTest = (t) => {
      h.mode = 'fall';
      h.timer = t;
      D.render();
    };
    window.breachTest = () => {
      h.mode = 'idle';
      breakSeals();
      check(vortex.ready && h.voidSites.length === 3, 'Missing anchors');
      const p = localSlot.progress;
      for (const [i, site] of h.voidSites.entries()) {
        move(site);
        const e = enemies.find((e) => e.horror && e.homeX === site.x && e.homeY === site.y);
        check(e, 'No warden at ' + i);
        raid.start();
        check(!(p.voidSeals & (1 << i)), 'Premature capture');
        e.hp = 0;
        eliteFight.kill(e);
        raid.start();
        check(p.voidSeals & (1 << i), 'Capture failed ' + i);
        raid.start();
      }
      check(bag.filter((it) => it.name === 'The Sound of Nothing').length === 1, 'Reward must be unique');
      move({ x: h.voidSites[0].x, y: h.voidSites[0].y + 130 });
      D.render();
    };
  });
  const shot = async (name) => {
    if (process.env.MARCH_SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + '.jpg', quality: 88 });
  };
  const tasks = new Set();
  for (let i = 0; i < 21; i++) {
    const task = await page.evaluate((i) => roomTest(i), i);
    tasks.add(task);
    await shot('floor' + i);
    await page.evaluate(() => clearTest());
  }
  assert.equal(tasks.size, 15);
  for (const t of [7, 10, 16, 21]) {
    await page.evaluate((t) => deathTest(t), t);
    await shot('film' + t);
  }
  await page.evaluate(() => breachTest());
  await shot('march');
  assert.deepEqual(errors, []);
  console.log('21 chambers, all spans, 14 objectives, rupture and three Void March wardens passed');
} finally {
  await browser.close();
}
