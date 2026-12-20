// Lock-on, collision and impact timing of the Warrior's Charge, including a pier and two levels of the Skybreak arch.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
import fs from 'node:fs';

const site = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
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
  await startCampaign(page);
  await page.evaluate(async () => {
    const D = __riftboundDebug;
    const { player: a, state, frostNovaFx } = await import('/src/core/state.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { enemies, cows } = await import('/src/world/map.js');
    const { charging } = await import('/src/player/onslaught.js');
    const { castPose } = await import('/src/render/performance.js');
    const { cast } = await import('/src/player/spells.js');
    const { frontSettings } = await import('/src/ui/frontierPanel.js');
    const { canvas } = await import('/src/render/canvas.js');
    const { flushEvents } = await import('/src/ui/applyEvents.js');
    const check = (condition, message) => {
      if (!condition) throw new Error(message);
    };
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
  assert.deepEqual(errors, []);
  console.log('Charge passed the pier, layers, allegiance, steering, contact and follow-up checks.');
} finally {
  await browser.close();
}
