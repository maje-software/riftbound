// Solo scenery: queued primary casts, torch timing, campaign reload and safe regrowth at an occupied stump.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((s) => s.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  async function enter(resume) {
    await page.goto(base + (resume ? '?manual=1&resume=1' : '?manual=1&seed=12345'));
    if (!resume) {
      await page.waitForSelector('[data-class=warrior]');
      await page.click('[data-class=warrior]');
    }
    await startCampaign(page, { resume });
    await page.evaluate(async () => {
      const D = __riftboundDebug,
        { player, state, projectiles } = await import('/src/core/state.js');
      const { scenery, pickedSite } = await import('/src/world/breakables.js');
      const { canReach } = await import('/src/combat/altitude.js');
      const { enemies, cows } = await import('/src/world/map.js');
      // Keep the test lane clear of wandering targets. Use actual generated sites and physical collision.
      const { burrows } = await import('/src/world/burrows.js');
      // A simulated day passes during regrowth, so an empty cow list alone still lets new rabbits cross the lane.
      enemies.length = cows.length = burrows.length = 0;
      const check = (ok, msg) => {
        if (!ok) throw new Error(msg);
      };
      const step = (n = 1) => D.step(1 / 60, n);
      step(2);
      const solid = (o) => D.collides(o.x, o.y, 13);
      function find(kind, offset, apart) {
        const o = scenery.find(
          (o) =>
            o.kind === kind &&
            o.hp === o.max &&
            !o.burn &&
            o.x > 2500 &&
            o.x < 14000 &&
            o.y > 3000 &&
            o.y < 11000 &&
            (!apart || Math.hypot(o.x - apart.x, o.y - apart.y) > 500) &&
            (!o.tree || solid(o)) &&
            !D.collides(o.x - offset, o.y, 18) &&
            canReach({ x: o.x - offset, y: o.y }, o, offset < 100 ? 'melee' : 'shot') &&
            pickedSite({ x: o.x, y: o.y, known: true }) === o,
        );
        check(o, 'no reachable ' + kind);
        D.teleport(o.x - offset, o.y);
        step(2);
        D.aim(o.x, o.y);
        return o;
      }
      function primary(o) {
        if (state.skillCooldowns[0] > 0) step(Math.ceil(state.skillCooldowns[0] * 60) + 1);
        D.aim(o.x, o.y);
        D.cast(0);
        step();
        check(state.skillCooldowns[0] > 0, 'primary did not cast: ' + player.classId);
      }
      window.sceneTest = { D, step, check, solid, find, primary, scenery, player, state, projectiles };
    });
  }
  await enter(false);
  const saved = await page.evaluate(async () => {
    const { D, step, check, find, solid, primary, state } = sceneTest;
    const { saveCampaign } = await import('/src/save/campaign.js');
    const log = find('tree', 76);
    D.aim(log.x - 160, log.y);
    D.cast(0);
    step();
    check(state.skillCooldowns[0] > 0 && log.hp === log.max, 'a forward swing cut the tree behind the warrior');
    primary(log);
    check(log.hp > 0 && log.hp < log.max && solid(log), 'a single chop should damage a standing tree');
    for (let k = 1; k < log.max && log.hp; k++) primary(log);
    check(log.down && !solid(log), 'cleave did not open the path');
    D.render();
    const lit = find('tree', 142, log);
    D.act({ type: 'torch' });
    step(73);
    check(lit.burn && !lit.down && solid(lit), 'tree fell before the burn finished');
    const box = find('crate', 78, lit);
    step(190);
    check(lit.down && !solid(lit), 'a burning tree did not fall while off screen');
    primary(box);
    check(box.hp > 0 && box.hp < box.max, 'a normal cleave should leave a cracked crate');
    const second = find('tree', 124, lit);
    D.act({ type: 'torch' });
    step(73);
    check(second.burn && !second.down && solid(second), 'second torch missed');
    check(saveCampaign(), 'campaign write failed');
    return {
      log: log.id,
      burnt: lit.id,
      lit: second.id,
      box: box.id,
      hp: box.hp,
      age: state.time - second.burn,
      timeLeft: log.until - state.time,
    };
  });
  // Start a new JS world with no explicit seed. Timers must be relative to the new campaign clock.
  await enter(true);
  await page.evaluate(async (saved) => {
    const { D, step, check, solid, find, primary, scenery, state, player, projectiles } = sceneTest;
    const log = scenery[saved.log],
      lit = scenery[saved.lit],
      box = scenery[saved.box];
    check(log?.tree && log.down && !log.hp && !solid(log), 'save lost the felled tree or restored its collision');
    const burnt = scenery[saved.burnt];
    check(burnt?.tree && burnt.burn && burnt.down && !solid(burnt), 'burnt stump or open route lost on reload');
    check(Math.abs(log.until - state.time - saved.timeLeft) < 0.12, 'regrowth timer reset');
    check(box?.kind === 'crate' && box.hp === saved.hp, 'crate damage was not saved');
    check(lit?.tree && lit.burn && !lit.down && solid(lit), 'save lost active fire');
    check(Math.abs(state.time - lit.burn - saved.age) < 0.12, 'burn timer reset');
    D.teleport(lit.x - 124, lit.y);
    step(95);
    check(!lit.down && solid(lit), 'resumed fire finished too early');
    D.render();
    step(38);
    check(lit.down && !solid(lit), 'resumed burn should have opened the route');
    D.render();
    D.teleport(log.x, log.y);
    // Skip only the long quiet period. The normal world update decides whether the tree can return.
    state.time = log.until;
    step();
    check(log.down && log.until > state.time && !solid(log), 'tree regrew around the player');
    D.teleport(log.x - 160, log.y);
    state.time = log.until;
    step();
    check(log.hp === log.max && !log.down && !log.burn && solid(log), 'tree collision did not return');
    check(box.hp === box.max && !box.down, 'crate did not reset');

    // Change only the class fixture. Each hit still goes through castSlot and the normal tick loop.
    const { chooseOrigin } = await import('/src/player/origins.js');
    const urn = find('urn', 120);
    D.act({ type: 'torch' });
    step();
    check(!urn.burn && urn.hp === urn.max, 'clay caught fire');
    for (const id of ['ranger', 'mage', 'necromancer', 'shadowstalker', 'hemomancer']) {
      player.originLocked = false;
      chooseOrigin(id, player.raceId, true);
      const o = find(id === 'ranger' ? 'urn' : 'cask', 210);
      primary(o);
      if (id !== 'hemomancer') {
        if (id === 'ranger') step(8);
        check(!o.down && projectiles.some((p) => p.site === o.id), id + ' must aim a moving projectile at the selected site');
      }
      step(52);
      check(o.down && !o.hp, id + ' missed ' + o.kind);
    }
  }, saved);
  assert.deepEqual(errors, []);
  console.log('Kindling solo passed: six primary attacks, torch, saved damage and burn timing, safe regrowth.');
} finally {
  await browser.close();
}
