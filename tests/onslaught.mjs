// Lock-on, collision and impact timing of the Warrior's Charge, including a pier and two levels of the Skybreak arch.
import assert from 'node:assert/strict';
import puppeteer, { base as site, startCampaign } from './browser.mjs';
import fs from 'node:fs';

const browser = await puppeteer.launch({
  headless: true,
  args: ['--disable-gpu'],
  defaultViewport: { width: 1024, height: 640, deviceScaleFactor: 1.25 },
});
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => {
    console.error(e.stack);
    errors.push(e.message);
  });
  await page.goto(site + '?manual&seed=4882');
  await page.waitForSelector('[data-class=warrior]');
  await page.click('[data-class=warrior]');
  await page.click('[data-race=human]');
  await startCampaign(page);
  await page.evaluate(async () => {
    (await import('/tests/veteran.mjs')).veteranKit();
    const D = __riftboundDebug;
    const { player: a, state, skills, frostNovaFx } = await import('/src/core/state.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { enemies, cows } = await import('/src/world/map.js');
    const { charging } = await import('/src/player/onslaught.js');
    const { jump } = await import('/src/player/jump.js');
    const { jumpHeight } = await import('/src/world/air.js');
    const { rawCooldown, recoveryTime } = await import('/src/player/progress.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const { castPose } = await import('/src/render/performance.js');
    const { cast } = await import('/src/player/spells.js');
    const { frontSettings } = await import('/src/save/settings.js');
    const { canvas } = await import('/src/render/canvas.js');
    const { flushEvents } = await import('/src/ui/applyEvents.js');
    const check = (condition, message) => {
      if (!condition) throw new Error(message);
    };
    // Older solo and hosted characters retain gear, level and racial contributions through repeat saves.
    check(a.shotDamage === 25, 'level-one human Warrior attack');
    const current = heroData();
    const decode = (d) => readHero(JSON.stringify(d));
    check(decode(current)?.avatar.shotDamage === 25, 'new character lost attack on load');
    delete current.warriorBase;
    current.avatar.shotDamage = 73;
    const migrated = decode(current);
    check(migrated.avatar.shotDamage === 68 && decode(migrated).avatar.shotDamage === 68, 'legacy Warrior attack');
    check(decode({ ...current, avatar: { ...current.avatar, classId: 'mage' } }).avatar.shotDamage === 73, 'Mage attack');
    check(rawCooldown(2) === 20, 'War Banner base cooldown');
    const previous = skills[2].path;
    skills[2].path = 2;
    check(rawCooldown(2) === 15 && recoveryTime(2, 1.25) === 12, 'Quick Muster and haste');
    skills[2].path = previous;
    // Exercise the small inside arc on subframes between 60 Hz updates.
    const { ramStrike } = await import('/src/render/firebrand.js');
    const pen = document.createElement('canvas').getContext('2d');
    for (let i = 0; i < 180; i++) ramStrike(pen, { face: -0.37 }, i / 180);
    // Both the launch and the shield landing are real, non-silent clips in the same SFX mix as combat.
    const { playFoley } = await import('/src/audio/foley.js');
    for (const name of ['cast', 'ram']) {
      const ac = new OfflineAudioContext(1, 24000, 24000),
        fx = ac.createGain();
      fx.connect(ac.destination);
      check(playFoley({ ac, fx }, name, { slot: 4, classId: 'warrior' }), 'missing ' + name + ' sound');
      const out = await ac.startRendering();
      const peak = out.getChannelData(0).reduce((p, n) => Math.max(p, Math.abs(n)), 0);
      check(peak > 0.02 && peak < 1, 'unexpected ' + name + ' peak ' + peak);
    }
    const step = (n) => {
      D.step(1 / 60, n);
      D.render();
    };
    const add = (dx, floor, extra = {}) => {
      const target = setSupport(
        {
          x: a.x + dx,
          y: a.y,
          r: 15,
          hp: 1000,
          max: 1000,
          level: 1,
          kind: 'slime',
          practice: true,
          received: 0,
          hit: 0,
          ...extra,
        },
        floor,
      );
      enemies.push(target);
      return target;
    };
    step(3);
    enemies.length = cows.length = 0;
    frontSettings.cameraZoom = 1.7;
    D.zoomNow();
    D.teleport(68120, 39400);
    setSupport(a, 'strand');
    a.energy = 100;
    add(108, 'strand');
    cast(4);
    check(!charging() && a.energy === 100 && !state.skillCooldowns[4], 'rejected pier cast must be free');
    jump();
    step(15);
    const midair = a.jumpT;
    cast(4);
    check(midair && a.jumpT === midair && !charging() && a.energy === 100 && !state.skillCooldowns[4], 'jump bypassed pier');
    step(36);
    enemies.length = 0;
    D.teleport(68030, 39400);
    setSupport(a, 'bridge');
    const under = add(70, 'strand'),
      ally = add(42, 'bridge', { friend: true });
    cast(4);
    check(!charging() && a.energy === 100 && !state.skillCooldowns[4], 'selected friend or wrong floor');
    enemies.length = 0;
    const near = add(231, 'bridge'),
      far = add(269, 'bridge');
    D.aim(a.x - 350, a.y);
    step(5);
    D.cast(4);
    step(1);
    check(charging() && a.face === 0 && a.x === 68030 && a.energy < 100, 'must turn and plant before moving');
    window.chargeFrame = (n) => {
      step(n);
      return {
        x: a.x,
        hit: near.received,
        pose: castPose(a, state.time)?.impact,
        ram: !!frostNovaFx.find((f) => f.style === 'ram'),
        charging: charging(),
        combo: a.combo,
        stun: near.stun,
        other: ally.received + under.received + far.received,
      };
    };
    window.checkClose = () => {
      state.skillCooldowns[4] = 0;
      cast(4);
      flushEvents();
      step(10);
      return { distance: near.x - a.x, hit: near.received };
    };
    window.chargeFromJump = () => {
      // The first swing can be cast on the way up, at full height or just before touchdown.
      for (const frames of [5, 17, 32]) {
        enemies.length = 0;
        D.teleport(68030, 39400);
        setSupport(a, 'bridge');
        const victim = add(231, 'bridge');
        const lower = add(90, 'strand');
        a.energy = 100;
        state.skillCooldowns[4] = 0;
        jump();
        step(frames);
        const lift = jumpHeight(a);
        cast(4);
        check(lift > 0 && charging() && a.jumpT && Math.abs(jumpHeight(a) - lift) < 0.001, 'height discontinuity');
        check(state.skillCooldowns[4] > 0 && a.energy === 100 - skills[4].cost, 'charge cost');
        step(4);
        check(charging() && !victim.received && jumpHeight(a) < lift, 'charge should descend towards contact');
        step(13);
        check(!charging() && !a.jumpT && a.surfaceId === 'bridge' && a.z === 120 && a.x === 68224, 'airborne endpoint');
        check(victim.received && !lower.received && a.combo === 2, 'airborne contact on the correct floor');
        step(12);
      }
      state.skillCooldowns[4] = 0;
      a.energy = 100;
      // This bridge is inside a walking trial. Even a reported wing height cannot authorise a dive here.
      for (const condition of ['alt', 'fallT']) {
        a[condition] = 0.2;
        cast(4);
        check(!charging() && !state.skillCooldowns[4] && a.energy === 100, 'charge during ' + condition);
        a[condition] = 0;
      }
      cast(2);
      check(state.skillCooldowns[2] === 20, 'War Banner cast did not use the new cooldown');

      // On open ground, dive into shield range and remain aloft through recovery.
      enemies.length = 0;
      D.teleport(3232, 3200);
      D.peek().progress.skyborne = true;
      D.keys({ ' ': true });
      step(70);
      const height = a.alt;
      const victim = add(165, '');
      step(1);
      cast(4);
      check(height > 0.5 && charging() && state.skillCooldowns[4] > 0, 'winged charge did not start');
      step(6);
      check(a.alt > 0 && a.alt < height && !victim.received, 'dive must precede impact');
      step(12);
      check(!charging() && victim.received > 0 && a.flying && a.alt > 0, 'dive missed or folded the wings');
      D.keys({});
    };
    window.chargePhoto = () => canvas.toDataURL('image/jpeg', 0.95).split(',')[1];
  });
  let shot = 0;
  const frame = async (n) => {
    const f = await page.evaluate((i) => chargeFrame(i), n);
    if (process.env.CHARGE_PHOTOS) {
      fs.mkdirSync(process.env.CHARGE_PHOTOS, { recursive: true });
      fs.writeFileSync(
        process.env.CHARGE_PHOTOS + '/' + shot++ + '.jpg',
        Buffer.from(await page.evaluate(() => chargePhoto()), 'base64'),
      );
    }
    return f;
  };
  const begin = await frame(3),
    mid = await frame(5),
    arrive = await frame(5),
    hit = await frame(3),
    done = await frame(16);
  assert.ok(mid.x > begin.x && mid.x < arrive.x && mid.charging && !mid.hit);
  assert.ok(!arrive.charging && arrive.hit > 0 && arrive.combo === 2 && arrive.ram && arrive.pose && arrive.stun > 0);
  assert.equal(arrive.x, 68224);
  assert.equal(hit.other + done.other, 0);
  assert.equal(hit.hit, done.hit);
  const close = await page.evaluate(() => checkClose());
  assert.equal(close.distance, 37);
  assert.ok(close.hit > done.hit);
  await page.evaluate(() => chargeFromJump());
  assert.deepEqual(errors, []);
  console.log('Warrior attack, save migration, banner cooldown and grounded and jumping Charge checks passed.');
} finally {
  await browser.close();
}
