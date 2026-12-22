// Real casts on stacked bridge floors, behind cover and across a natural hillside.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((x) => x.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=2902');
  await page.waitForSelector('[data-class=warrior]');
  await page.click('[data-class=warrior]');
  await startCampaign(page);
  await page.evaluate(async () => {
    const D = window.__riftboundDebug,
      { player: p, state, mouseWorld, stormZones, projectiles, minions, curSlot, gear } = await import('/src/core/state.js'),
      { enemies, cows } = await import('/src/world/map.js'),
      { setSupport } = await import('/src/world/elevation.js'),
      { canReach, spaceDistance } = await import('/src/combat/altitude.js'),
      { updateBladeContact } = await import('/src/player/combat.js'),
      { shotHeight, aimPoint } = await import('/src/player/strike.js'),
      { shotView } = await import('/src/render/bolts.js'),
      { cast, updateProjectile, stepProjectiles } = await import('/src/player/spells.js'),
      { updateZones } = await import('/src/player/zones.js'),
      { summon, updateMinions } = await import('/src/player/minions.js'),
      { useArt } = await import('/src/player/armory.js'),
      { ultimate, tickUltimate } = await import('/src/player/ultimates.js');
    const dt = 1 / 60;
    D.step(dt, 3);
    cows.length = 0;
    const check = (condition, what) => {
      if (!condition) throw Error(what);
    };
    function stand(x, y, floor = '') {
      setSupport(Object.assign(p, { x, y }), floor);
    }
    function setup(id, x, y, floor) {
      enemies.length = minions.length = projectiles.length = stormZones.length = 0;
      curSlot.ultimateField = curSlot.minionFocus = null;
      Object.assign(p, { classId: id, energy: 100, ultReady: 0, artReady: 0, bladeTick: 0, swordSwing: 0, combo: 0 });
      stand(x, y, floor);
      state.skillCooldowns.fill(0);
    }
    function mock(x, y, floor) {
      const e = setSupport({ x, y, kind: 'stalker', hp: 5000, max: 5000, r: 14 }, floor);
      enemies.push(e);
      return e;
    }
    const hurt = (e) => e.hp < e.max;
    function aim(target) {
      Object.assign(mouseWorld, { x: target.x, y: target.y, known: true });
      p.face = Math.atan2(target.y - p.y, target.x - p.x);
    }
    function shootAt(e) {
      aim(e);
      cast(0);
      const shot = projectiles[0];
      check(shot, 'missing shot');
      for (let n = 0; n < 120 && shot.life > 0; n++) {
        const at = shotView(shot);
        check(Math.abs(at.y - (shot.y - shotHeight(shot))) < 0.01, 'drawn ray differs from collision ray');
        updateProjectile(shot, dt);
      }
      check(shot.life <= 0, 'projectile never ended');
    }

    // Two overlapping target circles. Only one is standing on the attacker's floor.
    setup('warrior', 68020, 39400, 'bridge');
    const under = mock(68057, 39388, 'strand'),
      on = mock(68057, 39388, 'bridge');
    p.face = 0.48;
    updateBladeContact(dt);
    check(hurt(on) && !hurt(under), 'contact damage crossed floors');
    on.hp = on.max;
    aim(on);
    cast(0);
    check(hurt(on) && !hurt(under), 'cleave crossed floors');
    on.hp = on.max;
    gear.mainhand = { rarity: 'Legendary', weapon: 'hammer' };
    useArt();
    check(hurt(on) && !hurt(under), 'legendary slam crossed floors');
    on.hp = on.max;
    cast(2);
    stand(68020, 39400, 'strand');
    p.bannerUntil = 0;
    updateZones(dt);
    check(hurt(on) && !hurt(under) && !p.bannerUntil, 'banner followed its caster off the deck');

    for (const [from, other] of [
      ['bridge', 'strand'],
      ['strand', 'bridge'],
    ]) {
      setup('mage', 67960, 39400, from);
      const hidden = mock(68090, 39400, other),
        victim = mock(68090, 39400, from);
      shootAt(victim);
      check(hurt(victim) && !hurt(hidden), 'bolt or splash leaked from ' + from);
      victim.hp = victim.max;
      cast(2);
      ultimate();
      stand(67960, 39400, other);
      updateZones(0.9);
      check(hurt(victim) && !hurt(hidden), 'meteor changed level');
      victim.hp = victim.max;
      tickUltimate();
      check(hurt(victim) && !hurt(hidden), 'ultimate changed level');
    }

    // A volley must keep the first valid target in source order and ignore the floor below.
    setup('mage', 67960, 39400, 'bridge');
    const below = mock(68090, 39400, 'strand'),
      first = mock(68090, 39400, 'bridge'),
      second = mock(68090, 39400, 'bridge');
    aim(first);
    cast(0);
    const bolt = projectiles[0];
    bolt.splash = 0;
    projectiles.push({ ...bolt });
    for (let i = 0; i < 120 && projectiles.some((q) => q.life > 0); i++) stepProjectiles(dt);
    check(hurt(first) && !hurt(second) && !hurt(below) && projectiles.every((q) => q.life <= 0), 'volley target order or floor');

    // A pier obstructs shots below, but not the same shot flying over it.
    for (const floor of ['strand', 'bridge']) {
      setup('mage', 68090, 39400, floor);
      const target = mock(68250, 39400, floor);
      shootAt(target);
      check(hurt(target) === (floor === 'bridge'), 'pier height ignored');
      if (floor === 'strand') {
        const before = p.energy;
        cast(2);
        ultimate();
        check(!stormZones.length && !curSlot.ultimateField && !p.ultReady, 'placed spell through pier');
        check(p.energy === before && state.skillCooldowns[2] === 0, 'blocked cast spent Ember or cooldown');
      }
    }
    setup('warrior', 68120, 39400, 'strand');
    const protectedTarget = mock(68230, 39400, 'strand');
    aim(protectedTarget);
    cast(1);
    updateZones(0.65);
    cast(4);
    check(!hurt(protectedTarget) && p.x < 68160, 'quake or charge passed through pier');

    setup('necromancer', 67960, 39400, 'bridge');
    const wrong = mock(68020, 39400, 'strand'),
      right = mock(68100, 39400, 'bridge');
    shootAt(right);
    check(hurt(right) && !hurt(wrong), 'homing bolt selected a lower target');
    right.hp = right.max;
    summon('wolf', 1, 15, 20, 1);
    check(minions[0].surfaceId === 'bridge' && minions[0].z === 120, 'wolf summoned under bridge');
    for (let n = 0; n < 90; n++) updateMinions(dt);
    check(hurt(right) && !hurt(wrong), 'pet hit a lower target or failed to follow deck');

    // Check both rising and falling rays with enough height change to miss a planar shot.
    for (const [x, tx] of [
      [67010, 67290],
      [67290, 67010],
    ]) {
      setup('mage', x, 39400);
      const target = mock(tx, 39400);
      shootAt(target);
      check(hurt(target), 'missed on ramp ' + x);
      const end = aimPoint(180);
      check(spaceDistance(p, end) <= 180.01 && Math.abs(p.x - end.x) < 176, 'cast reach ignored grade');
    }
    let hillside = false;
    for (let y = 4000; y < 9000 && !hillside; y += 180) {
      for (let x = 4200; x < 8700; x += 180) {
        setup('mage', x, y);
        const t = mock(x + 340, y);
        if (t.z < p.z + 35 || !canReach(p, t) || D.collides(p.x, p.y, 15) || D.collides(t.x, t.y, 15)) continue;
        shootAt(t);
        check(hurt(t), 'missed visible uphill target');
        hillside = true;
        break;
      }
    }
    check(hillside, 'no mainland rise to test');
  });
  assert.deepEqual(errors, []);
  console.log('Height-aware combat passed for contact, abilities, projectiles, summons, cover and persistent effects.');
} finally {
  await browser.close();
}
