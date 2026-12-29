// Manual Helix regression check. Stage the objectives and inspect attack geometry without running overlapping attacks.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true });
try {
  const errors = [];
  const page = await openGame(browser, { classId: 'warrior', errors });
  await page.evaluate(async () => {
    const { state, addPlayer, localSlot } = await import('/src/core/state.js');
    const { helix: h, objective, roomAt, quotas } = await import('/src/world/helix.js');
    const { helixFight: raid, debugHelix } = await import('/src/encounters/helix.js');
    const { driveOrison } = await import('/src/encounters/orison.js');
    const { programs } = await import('/src/world/orison.js');
    const { shape, shapes, touches } = await import('/src/combat/shapes.js');
    const { canReach } = await import('/src/combat/altitude.js');
    const { enemies } = await import('/src/world/map.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { debugStrike } = await import('/src/player/cheats.js');
    const check = (ok, message) => {
      if (!ok) throw Error(message);
    };
    const enter = () => {
      const c = roomAt();
      teleportTo(c.x, c.y);
      raid.update(1 / 60);
      return c;
    };
    localSlot.progress.skyborne = localSlot.progress.orisonHeard = true;
    Object.assign(h, { mode: 'ready', step: 0, shields: 0 });
    const trial = enter();
    check(h.strength === 40, 'Launch Control solo population');
    const marked = () => raid.marks().some(([x, y]) => x === objective().x && y === objective().y);
    check(marked(), 'Missing trial marker');
    h.hits = quotas[trial.task];
    raid.update(1 / 60);
    check(h.remaining && !marked(), 'Completed objective still marked');
    for (let i = 0; i < 4; i++) debugHelix({ id: 'cycle' });
    check(h.step === 1 && h.mode === 'ready', 'Cycle skip checkpoint');

    debugHelix({ id: 'throne' });
    const c = enter();
    const boss = enemies.find((e) => raid.owns(e) && e.hp > 0 && e.model === 6);
    check(boss?.max === 601200 && localSlot.progress.helixStep === 1, 'Final boss health or saved checkpoint');

    // Sample one shuffled Assault deck on a detached copy. No hazard enters the simulation.
    const mark = { x: c.x, y: c.y + 920 };
    const copy = { ...boss };
    let cuts = 0;
    const inspect = (_, s) => {
      if (s.label !== 'Memory Cut' || s.kind !== 'line') return;
      cuts++;
      check(touches(s, mark.x, mark.y, 12) && canReach(s, mark), 'Unreachable cut at the south wall');
    };
    const noop = () => {};
    const before = state.time;
    for (let n = 0; n <= programs[0].length; n++) {
      driveOrison(copy, [mark], 1 / 60, noop, noop, inspect);
      state.time += 2;
    }
    state.time = before;
    check(cuts === 4, 'Missing Memory Cut lines');

    boss.hp = boss.max * 0.76;
    debugStrike(c.x, c.y);
    check(boss.hp === boss.max * 0.75, 'Strike skipped transformation');
    raid.updateMob(boss, 1 / 60);
    state.time += 0.4;
    debugStrike(c.x, c.y);
    check(boss.morph > 0 && boss.hp === boss.max * 0.75, 'Strike damaged a transforming boss');

    addPlayer('Outside the raid');
    state.dead = true;
    shape({ helix: true, x: c.x, y: c.y, kind: 'circle', r: 70 });
    raid.update(1 / 60);
    check(h.mode === 'ready' && h.step === 20 && !boss.hp && !shapes.some((s) => s.helix), 'Raid wipe did not reset');
  });
  assert.deepEqual(errors, []);
  console.log('Helix objectives, debug actions, cut geometry and raid wipe passed');
} finally {
  await browser.close();
}
