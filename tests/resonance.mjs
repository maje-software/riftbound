// Personal relay timing, buried bells and one-time exploration rewards.
import puppeteer, { startCampaign } from './browser.mjs';
import assert from 'node:assert/strict';
const base = process.argv.find((s) => s.startsWith('http')) || 'http://localhost:5173/';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1440, height: 860 } });
try {
  const p = await b.newPage(),
    errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await p.goto(base + '?manual&seed=12345');
  await p.waitForFunction(() => !!window.__riftboundDebug);
  await p.click('[data-class="ranger"]');
  await startCampaign(p);
  await p.evaluate(async () => {
    const D = __riftboundDebug,
      P = D.peek(),
      me = P.player;
    const { belfries, tune, inCave } = await import('/src/world/caves.js');
    const { launchPad, sailCourse } = await import('/src/world/sky.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { renderHud, setHudNextAt } = await import('/src/ui/hud.js');
    const { mapFrame } = await import('/src/ui/mapFrame.js');
    const pr = P.slots[0].progress;
    pr.skyborne = true;
    me.max = me.hp = 1e5;
    const tick = (n = 1) => D.step(1 / 60, n);
    const place = (q, dist = 0) => {
      D.keys({});
      D.teleport(q.x, q.y + dist);
      me.alt = me.holdFly = 0;
      D.zoomNow();
      tick(2);
    };
    const use = (q) => {
      place(q);
      D.interact();
      tick(1);
    };
    const draw = () => {
      D.zoomNow();
      tick(3);
      for (let i = 0; i < 42; i++) D.render();
      setHudNextAt(0);
      renderHud();
      mapFrame();
      mapFrame();
    };
    const gear = (name) => P.bag.filter((i) => i.name.endsWith(name)).length;
    window.j = { D, P, me, belfries, tune, inCave, launchPad, sailCourse, defeatEnemy, pr, tick, place, use, draw, gear };
  });
  if (process.env.FILM) {
    for (const name of [
      'sanctum',
      'storm',
      'ruin',
      'crystal',
      'meadow',
      'Bellfoundry',
      'The Ember Loom',
      'Pearl Ossuary',
      'Silkmoth Hollow',
      'Sunken Choir',
      'Inkheart Reservoir',
      'Hollowroot Descent',
      'Salt Cathedral',
    ]) {
      await p.evaluate((n) => {
        const { P, place, draw } = window.j;
        place(P.islands.find((q) => q.kind === n) || P.halls.find((q) => q.name === n), 80);
        draw();
      }, name);
      await p.screenshot({ path: '/tmp/realm-' + name.replaceAll(' ', '') + '.jpg', quality: 90 });
    }
  }
  const result = await p.evaluate(() => {
    const { D, P, me, belfries, tune, inCave, launchPad, sailCourse, defeatEnemy, pr, tick, place, use, draw, gear } = window.j;
    // Reachability is tested independently by tests/realms.mjs.
    for (const h of P.halls.filter((o) => o.style)) {
      place(h, 65);
      tick(5);
      D.render();
    }
    const lower = belfries.slice(0, 3),
      choir = belfries.slice(3);
    use(lower[0]);
    const locked = !pr.resonators?.length;
    const guards = P.enemies.filter((e) => e.bellNote != null && e.hp > 0);
    for (const e of guards) {
      e.hp = 0;
      defeatEnemy(e);
    }
    for (const q of lower) use(q);
    use(choir[0]);
    const rejected = pr.melody === 0;
    for (let i = 0; i < 2; i++) for (const n of tune) use(choir[n]);
    const flowers = P.islands.filter((q) => q.kind === 'meadow').slice(0, 3);
    for (const q of flowers) {
      use(q);
      use(q);
    }
    use(launchPad);
    me.sailUntil = 0.000001;
    tick();
    const timedOut = !me.sailUntil && !pr.relayBest;
    for (let k = 0; k < 2; k++) {
      use(launchPad);
      D.keys({ ' ': true });
      for (const [idx, q] of sailCourse.entries()) {
        for (let i = 0; i < 240 && me.sailLeg === idx; i++) {
          D.moveTo(q.x, q.y);
          tick();
        }
        D.render();
      }
      D.moveTo(null);
    }
    return {
      halls: P.halls.filter((h) => h.style).length,
      solid: belfries.every((q) => inCave(q.x, q.y, 20)),
      guards: guards.length,
      tones: pr.resonators?.length,
      flowers: pr.nectar?.length,
      relay: me.sailLeg,
      won: !!pr.relayBest,
      loot: ['Kestrel Band', 'Canticle of Glass', 'Star Lily Crown'].map(gear),
      timedOut,
      rejected,
      locked,
    };
  });
  console.log(result);
  assert.deepEqual(errors, []);
  assert.deepEqual(result, {
    halls: 5,
    solid: true,
    guards: 9,
    tones: 3,
    flowers: 3,
    relay: 8,
    won: true,
    loot: [1, 1, 1],
    timedOut: true,
    rejected: true,
    locked: true,
  });
} finally {
  await b.close();
}
