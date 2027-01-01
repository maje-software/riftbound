// Revisit the same forest ridge on foot, then break sight with three kinds of pursuer.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const errors = [],
  browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const page = await openGame(browser, { errors, classId: 'ranger', raceId: 'human', query: '?manual&seed=12345' });
  const checks = await page.evaluate(async () => {
    const { player: a, state } = await import('/src/core/state.js');
    const { enemies, mobAt } = await import('/src/world/map.js');
    const { rockAt } = await import('/src/world/relief.js');
    const { collides } = await import('/src/world/collision.js');
    const { canReach, spaceDistance } = await import('/src/combat/altitude.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { setHour } = await import('/src/world/day.js');
    const { putHome } = await import('/src/enemies/mobs.js');
    const D = __riftboundDebug;
    const check = (ok, s) => {
      if (!ok) throw Error(s);
    };
    const tick = (n = 1) => D.step(1 / 60, n);
    tick(5);
    setHour(11);
    const x = 14757,
      y = 9210;
    // This seed put an archer in the foot of a mountain. Both initial and respawn
    // positions must be clear. Moving or deleting every archer isn't a fix.
    const archers = enemies.filter((e) => e.kind === 'archer' && Math.hypot(e.x - 14737, e.y - 9370) < 350);
    check(archers.length === 1, 'lost the forest archer');
    const [bow] = archers;
    const free = () => !rockAt(bow.x, bow.y) && !collides(bow.x, bow.y, bow.r);
    check(free(), 'archer stuck on spawn');
    D.teleport(14971, 9318);
    check(canReach(bow, a, 'shot'), 'no firing lane');
    tick(120);
    check(bow.shotAt > 0, 'archer never fired');
    putHome(bow);
    check(free() && bow.x === bow.homeX && bow.y === bow.homeY, 'archer stuck on return');
    for (const e of enemies) if (Math.hypot(e.x - x, e.y - y) < 1500) e.stun = 45;
    // Look north from a clear post. The ground 240 units south is invisible
    // through the rock even though it is closer than the northern approach.
    const place = (dx, dy) => {
      check(!collides(x + dx, y + dy, a.r), 'invalid player position');
      D.teleport(x + dx, y + dy);
    };
    const observed = [];
    for (const [kind, family] of [
      ['archer', 'marksman'],
      ['boneguard', 'sentinel'],
      ['stalker', 'pack'],
    ]) {
      const e = setSupport(mobAt(kind, x, y, 100, { range: kind === 'archer' ? 300 : 0, shotCd: 6, speed: 50 }));
      enemies.push(e);
      place(0, 240);
      check(spaceDistance(e, a) < e.ai.aggroRadius && !canReach(e, a, 'shot'), kind + ' needs real cover');
      tick(25);
      check(e.ai.state === 'idle' && !e.search, kind + ' spotted a hidden target');
      place(0, -300);
      tick(2);
      check(e.ai.state === 'combat' && !e.search, kind + ' ignored an open lane');
      place(0, 240);
      tick(2);
      const start = e.search;
      check(start?.family === family && Math.abs(start.face + Math.PI / 2) < 0.02, kind + ' followed the unseen target');
      const pos = [e.x, e.y];
      place(-50, 240);
      tick(15);
      const dx = e.x - pos[0],
        dy = e.y - pos[1];
      check(e.search === start && !e.blow && !e.volleyAim, kind + ' attacked blindly or restarted search');
      if (family === 'pack') check(dy < -8 && Math.abs(dx) < 1, 'wolf did not follow last scent');
      if (family === 'marksman') check(Math.abs(dx) > 8 && Math.abs(dy) < 1, 'archer did not move sideways');
      if (family === 'sentinel') check(dx === 0 && dy === 0, 'guard left the pass');
      place(0, -260);
      tick(2);
      check(!e.search && e.ai.state === 'combat', kind + ' failed to reacquire');
      place(0, 240);
      tick(2);
      check(e.search?.at > start.at, kind + ' did not start a fresh search');
      // Keep the sightline occluded for the whole window to observe a fair disengage.
      e.speed = 0;
      tick(Math.ceil((e.search.until - state.time) * 60) + 2);
      check(!e.search && e.ai.state !== 'combat' && !e.volleyAim && !e.blow, kind + ' kept fighting after losing the trail');
      e.speed = 50;
      tick(55);
      check(e.ai.state === 'idle' && Math.hypot(x - e.x, y - e.y) < 10, kind + ' did not come home');
      observed.push([kind, dx, dy, start.until - start.at]);
      if (family === 'sentinel') {
        place(0, -260);
        tick(2);
        place(0, 240);
        tick(2);
        check(e.search, 'sentinel did not begin another search');
        // A refuge can call off pursuit before the search would expire.
        e.ai.state = 'return';
        tick();
        check(!e.search, 'returning sentinel kept its search pose');
      }
      e.stun = 20;
    }
    return observed;
  });
  assert.deepEqual(errors, []);
  console.log('Wild hunters on the ridge', checks);
} finally {
  await browser.close();
}
