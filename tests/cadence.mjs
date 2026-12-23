// Hold primary attack in the actual simulation. Compare the time between casts with the character sheet and spellbook.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await page.waitForSelector('[data-class=warrior]');
  await page.click('[data-class=warrior]');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const D = window.__riftboundDebug,
      dt = 1 / 60;
    const { player: a, state, gear, skills } = await import('/src/core/state.js');
    const { chooseOrigin } = await import('/src/player/origins.js');
    const { rawCooldown, recoveryTime, gainXp } = await import('/src/player/progress.js');
    const { renderGear } = await import('/src/ui/panels.js');
    const { spellbook } = await import('/src/ui/spellbook.js');
    const check = (ok, label) => {
      if (!ok) throw Error(a.classId + ' · ' + label);
    };
    const near = (x, y) => Math.abs(x - y) < 1e-6;
    D.teleport(68040, 39400);
    D.step(dt, 3);
    const samples = {};
    function measure(label, expected) {
      const interval = recoveryTime(0);
      check(near(interval, expected), label + ' computed ' + interval + ' expected ' + expected);
      state.skillCooldowns.fill(0);
      a.energy = 100;
      D.aim(a.x + 230, a.y);
      D.hold(true);
      const attacks = [];
      for (let i = 0; i < 120 && attacks.length < 3; i++) {
        const side = a.swingSide;
        D.step(dt);
        if (side !== a.swingSide) attacks.push(i);
      }
      D.hold(false);
      check(attacks.length === 3 && attacks[0] === 0, label + ' missing immediate/repeating attacks ' + attacks);
      for (let i = 1; i < 3; i++) {
        const gap = (attacks[i] - attacks[i - 1]) * dt;
        check(gap >= interval - 1e-6 && gap <= interval + dt + 1e-6, label + ' actual gap ' + gap);
      }
      renderGear();
      const display = document.querySelector('[data-stat="interval"] b').textContent;
      check(display === expected.toFixed(2) + ' s', label + ' display ' + display);
      check(spellbook().includes('Ember · ' + Math.round(100 * expected) / 100 + 's'), label + ' spellbook');
      samples[label] = attacks[1];
    }
    for (const [id, seconds] of Object.entries({
      mage: 0.74 / 1.08,
      ranger: 0.6 / 1.05,
      necromancer: 0.9 / 1.04,
      hemomancer: 0.92 / 1.02,
      shadowstalker: 0.62 / 1.05,
      warrior: 0.84,
    })) {
      a.originLocked = false;
      chooseOrigin(id, 'human');
      measure(id, seconds);
      if (id === 'ranger') {
        for (const [weapon, base, floor] of [
          ['bow', 0.6, 0.24],
          ['gun', 0.5, 0.2],
          ['crossbow', 0.75, 0.3],
        ]) {
          gear.mainhand.weapon = weapon;
          measure(weapon, base / 1.05);
          a.level = 60;
          gear.neck = { stats: { haste: 65 } };
          measure(weapon + ' capped', floor);
          check(samples[weapon + ' capped'] === Math.ceil(floor / dt), 'late reload ' + weapon);
          a.level = 1;
          gear.neck = null;
        }
      }
    }
    const normal = rawCooldown(1);
    gainXp(a.nextXp - a.xp);
    check(a.level === 2 && near(recoveryTime(0), 0.84 / 1.01), 'first level');
    a.level = 30;
    measure('trained', 0.84 / 1.29);
    check(near(rawCooldown(1), normal), 'level changed spell cooldown');
    D.act({ type: 'talent', id: 'warrior.fury.battle-trance' });
    D.step(dt);
    check(D.talentGives('haste') === 2, 'haste talent');
    measure('talent', 0.84 / 1.29 / 1.02);
    gear.ring = { name: 'Test band', stats: { haste: 20 } };
    measure('gear', 0.84 / 1.29 / 1.22);
    check(near(recoveryTime(1), skills[1].cd / 1.22), 'haste applied twice');
    a.level = 60;
    gear.ring.stats.haste = 90;
    a.frenzyUntil = state.time + 5;
    measure('maximum', 0.24);
    a.frenzyUntil = 0;
    a.level = 200;
    check(near(recoveryTime(0), 0.84 / 1.59 / 1.65), 'speed beyond level 60');
    return samples;
  });
  assert.deepEqual(errors, []);
  console.log('Held attacks, primary interval in frames', result);
} finally {
  await browser.close();
}
