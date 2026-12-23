// Game keys, jump movement, folded wings over holes, and synthesised audio envelopes.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1200, height: 760 } });
try {
  const p = await browser.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual=1&seed=12345');
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  const energy = await p.evaluate(async () => {
    const D = window.__riftboundDebug,
      { state, player: a, localSlot } = await import('/src/core/state.js'),
      { heightOf } = await import('/src/combat/altitude.js'),
      { chasms, inChasm } = await import('/src/world/chasms.js'),
      { fault } = await import('/src/world/faults.js'),
      { progress } = await import('/src/player/progress.js');
    D.peek().enemies.length = 0;
    window.queuedDashes = () => localSlot.actions.filter((a) => a.type === 'dash').length;
    window.tick = (n) => {
      D.step(1 / 60, n);
      D.render();
      return {
        jump: a.jumpT || 0, lift: heightOf(a) - a.z, alt: a.alt || 0, fall: a.fallT || 0, flip: a.flipAt || 0,
        dash: a.dash || 0, dashX: a.dashX, energy: a.energy, dead: state.dead, hp: a.hp, gap: !!inChasm(a.x, a.y),
      };
    };
    window.cross = () => {
      // The next moment at which the planks of a crumbling bridge are gone (world/faults.js knows its clock).
      const b = chasms.find((v) => v.x === 15630);
      while (!fault(b, state.time).active) state.time += 0.1;
      D.teleport(b.x, b.y - 58);
      D.keys({ s: true });
      D.act({ type: 'jump' });
      const over = tick(17), far = tick(19);
      D.keys({});
      return { over, far, across: a.y - b.y };
    };
    window.wings = () => { progress().skyborne = true; };
    window.aboveHole = () => {
      const c = chasms.find((v) => v.pit && !v.bridge);
      D.teleport(c.x, c.y);
    };
    return tick(2).energy;
  });
  const step = (n) => p.evaluate((n) => tick(n), n);
  // Exercise a successful cosmetic roll on both dash bindings.
  const flipStep = (n) => p.evaluate((n) => {
    const random = Math.random;
    try {
      Math.random = () => 0.2;
      return tick(n);
    } finally {
      Math.random = random;
    }
  }, n);
  await p.keyboard.press('Space');
  const apex = await step(17);
  assert(apex.jump && apex.lift > 40 && !apex.dash && apex.energy >= energy, JSON.stringify(apex));
  assert.equal((await step(39)).lift, 0);
  await p.keyboard.press('Shift');
  const dash = await step(2);
  assert(dash.dash && !dash.jump && dash.energy < energy, JSON.stringify(dash));
  await step(60);
  await p.keyboard.down('Shift');
  await p.keyboard.down('d');
  const combo = await step(1);
  await p.keyboard.up('d');
  await p.keyboard.up('Shift');
  assert(combo.dash && combo.dashX === 1, JSON.stringify(combo));
  const pending = () => p.evaluate(() => queuedDashes());
  assert.equal(await pending(), 0, 'Shift release after movement queued another dash');
  await step(60);
  // Hold a direction first. Dash must start without a key repeat or a Shift release.
  await p.keyboard.down('d');
  await step(3);
  await p.keyboard.down('Shift');
  assert.equal(await pending(), 1);
  const running = await step(1);
  assert(running.dash && running.dashX === 1, JSON.stringify(running));
  await p.keyboard.down('d');
  await p.keyboard.down('Shift');
  assert.equal(await pending(), 0, 'key repeats queued another dash');
  await step(60);
  await p.keyboard.up('Shift');
  assert.equal(await pending(), 0, 'held movement and Shift repeats must not dash again');
  // Both keys of a chord arriving before the movement tick take priority.
  await p.keyboard.down('Shift');
  await p.keyboard.press('m');
  await p.keyboard.up('Shift');
  await p.keyboard.up('d');
  assert.equal(await pending(), 0, 'reveal must consume Shift');
  const revealed = () => p.evaluate(async () => (await import('/src/core/scout.js')).survey.debug);
  assert(await revealed());
  await p.keyboard.down('Shift');
  await p.keyboard.press('m');
  await p.keyboard.up('Shift');
  assert(!(await revealed()));
  assert.equal(await pending(), 0);
  // Rebound movement still triggers a dash. A matching modifier chord wins over a movement key.
  await p.evaluate(async () => {
    const { bindings } = (await import('/src/save/settings.js')).frontSettings;
    bindings.a = 'w';
    bindings.w = 'a';
    bindings.reveal = 'shift+w';
  });
  await p.keyboard.down('Shift');
  await p.keyboard.press('w');
  await p.keyboard.up('Shift');
  assert.equal(await pending(), 0);
  assert(await revealed());
  await p.keyboard.down('w');
  await p.keyboard.down('Shift');
  const left = await step(1);
  await p.keyboard.up('Shift');
  await p.keyboard.up('w');
  assert(left.dash && left.dashX === -1, JSON.stringify(left));
  await step(60);
  await p.evaluate(async () => {
    const { bindings } = (await import('/src/save/settings.js')).frontSettings;
    bindings.a = 'a';
    bindings.w = 'w';
    bindings.reveal = 'shift+m';
    (await import('/src/core/scout.js')).survey.debug = false;
    const { mapFrame } = await import('/src/ui/mapFrame.js');
    mapFrame();
    mapFrame();
  });
  // The map owns Shift + click, even after a running tick and keyboard repeat.
  await p.hover('#mapFrame canvas');
  await p.keyboard.down('d');
  await step(1);
  await p.keyboard.down('Shift');
  await p.keyboard.down('d');
  assert.equal(await pending(), 0, 'Shift over the minimap stole the debug click');
  await p.mouse.down();
  await p.mouse.up();
  await p.keyboard.up('Shift');
  await p.keyboard.up('d');
  assert.equal(await pending(), 0, 'map click also queued a dash');
  assert(await p.evaluate(async () => (await import('/src/core/state.js')).localSlot.actions.some((a) => a.type === 'mapJump')));
  await step(2);
  await p.mouse.move(625, 372);
  await p.evaluate(() => {
    for (let i = 0; i < 2; i++)
      for (const type of ['keydown', 'keyup'])
        document.body.dispatchEvent(new KeyboardEvent(type, { key: ' ', code: 'Space', bubbles: true }));
  });
  const flip = await flipStep(7);
  assert(flip.flip && flip.dash && flip.lift > 0, JSON.stringify(flip));
  await step(10);
  assert.equal((await step(48)).flip, 0);
  const cross = await p.evaluate(() => window.cross());
  assert(cross.over.lift > 40 && !cross.far.fall && cross.across > 47, JSON.stringify(cross));
  await step(16);
  await p.evaluate(() => window.wings());
  await p.keyboard.down('Space');
  const rising = await step(14), gliding = await step(47);
  assert(rising.lift > 35 && !rising.alt && gliding.alt > 0.6 && !gliding.jump, JSON.stringify({ rising, gliding }));
  await p.evaluate(() => window.aboveHole());
  await p.keyboard.up('Space');
  const descent = await step(69);
  assert(descent.fall && descent.gap && !descent.dead && !descent.alt, JSON.stringify(descent));
  await p.keyboard.down('Space');
  const tumble = await step(31);
  assert(tumble.lift < descent.lift && !tumble.dead && !tumble.alt, JSON.stringify(tumble));
  await p.keyboard.up('Space');
  assert((await step(51)).dead);
  const reset = await step(460);
  assert(reset.hp > 0 && !reset.dead && !reset.gap && !reset.fall && !reset.jump, JSON.stringify(reset));

  await p.evaluate(async () => {
    const { frontSettings } = await import('/src/save/settings.js');
    frontSettings.bindings[' '] = ',';
    frontSettings.bindings.shift = '.';
    const { mapFrame } = await import('/src/ui/mapFrame.js');
    mapFrame();
    mapFrame();
  });
  assert((await p.$eval('[data-atlas]', (el) => el.title)).endsWith(', return'));
  await p.keyboard.press('Space');
  assert.equal((await step(2)).jump, 0);
  await p.keyboard.press(',');
  assert((await step(6)).jump);
  await p.keyboard.press('.');
  assert((await flipStep(2)).flip);
  const checks = await p.evaluate(async () => {
    const { descentPCM } = await import('/src/audio/descent.js');
    const rms = (a) => Math.sqrt(a.reduce((sum, v) => sum + v * v, 0) / a.length);
    return ['alto', 'tenor', 'wind', 'abyssFloor'].map((key) => {
      const a = descentPCM(key);
      return a.every(Number.isFinite) && rms(a.subarray(0, a.length / 2)) > 2 * rms(a.slice(-1200));
    });
  });
  assert(checks.every(Boolean), JSON.stringify(checks));
  assert.deepEqual(errors, []);
  console.log('Jump, Shift, double tap, plank crossing, flight, fatal landing, respawn and sound envelopes passed.');
} finally {
  await browser.close();
}
