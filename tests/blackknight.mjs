// The Black Court. Play through two acts, check warnings, avoidable strikes, arena-only rewards and a clean retreat.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await page.waitForSelector('[data-class=warrior]');
  assert.equal(await page.$('[data-class=deathknight]'), null);
  await page.click('[data-class=warrior]');
  await startCampaign(page);
  const data = await page.evaluate(async () => {
    const d = window.__riftboundDebug,
      P = d.peek(),
      area = P.arena;
    const { shapes, touches } = await import('/src/combat/shapes.js');
    const { arenaFight } = await import('/src/encounters/arena.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { fieldLoot, takeNearby } = await import('/src/items/field.js');
    const { bag } = await import('/src/core/state.js');
    const foes = () => P.enemies.filter((e) => e.hp > 0 && e.arenaMob);
    const signs = () => shapes.filter((s) => s.court);
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const step = (n) => d.step(1 / 60, n);
    d.teleport(area.x, area.y);
    d.act({ type: 'godMode' });
    d.interact();
    step(2);
    const faced = new Set(),
      duel = new Set(),
      waves = [];
    for (let w = 1; w <= 10; w++) {
      check(area.state === 'rest', 'No rest before wave ' + w);
      area.wait = 0;
      step(1);
      check(area.state === 'fighting' && area.wave === w, 'Missing wave ' + w);
      const pack = foes(),
        boss = pack.find((e) => e.boss);
      waves.push(pack.length);
      check(!!boss === (w % 5 === 0), 'Wrong champion schedule');
      for (const e of pack) faced.add(e.name);
      d.render();
      if (w === 5) {
        check(pack.length === 1 && boss.r <= 22 && boss.max > 700, 'Not a hero-sized duel');
        check(arenaFight.bar().title.includes('DEATH KNIGHT'), 'Missing boss bar');
        for (let i = 0; i < 4; i++) {
          d.teleport(area.x, area.y);
          Object.assign(boss, {
            x: area.x - 112,
            y: area.y,
            arrival: 0,
            attackIn: 0,
            turn: i,
            windup: 0,
            recoil: 0,
            lunge: 0,
          });
          if (i === 2) boss.hp = boss.max * 0.45;
          step(1);
          d.render();
          duel.add(boss.move);
          const f = signs().filter((h) => h.age < 0.05);
          check(f.length >= 2 && f.every((h) => h.delay >= 0.5 && h.damage > 0), 'No advance warning for ' + boss.move);
          if (i === 0) {
            check(touches(f[0], area.x, area.y, 16) && !touches(f[0], area.x, area.y + 100, 16), 'Cannot sidestep');
          }
          if (i === 2) {
            const ice = f.find((h) => h.kind === 'donut');
            check(
              boss.enraged && ice && !touches(ice, boss.x, boss.y, 16) && touches(ice, boss.x + 163, boss.y, 16),
              'Missing frost eye',
            );
          }
          step(Math.ceil(60 * boss.cast) + 2);
          d.render();
        }
      } else if (w < 5) {
        step(186);
        d.render();
        check(signs().length > 0, 'No attacks on wave ' + w);
      }
      if (w === 10) {
        check(pack.length > 1, 'No escort in act two');
        step(174);
        check(signs().length > 0, 'No marks to clear before retreat');
        d.teleport(area.x + area.r + 135, area.y);
        step(3);
        break;
      }
      for (const e of pack) {
        e.hp = 0;
        defeatEnemy(e);
      }
      step(2);
      check(!signs().length, 'Leaking hazards');
      if (w === 5) {
        const drop = fieldLoot().find((d) => d.item?.name.includes('Veyr’s Signet'));
        check(drop && !bag.some((i) => i.name.includes('Veyr’s Signet')), 'Champion prize must land on the floor');
        d.teleport(drop.x, drop.y);
        check(takeNearby(), 'Champion prize inaccessible');
      }
    }
    check(area.state === 'idle' && area.best === 9 && foes().length === 0 && !signs().length, 'Retreat failed');
    check(
      bag.some((i) => i.name.includes('Veyr’s Signet')),
      'No champion prize',
    );
    return { faced: [...faced], duel: [...duel], waves };
  });
  console.log(data);
  assert.equal(data.faced.length, 6);
  assert.equal(data.duel.length, 4);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
