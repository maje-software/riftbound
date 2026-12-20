// Check every baked travel pose, then summon, ride, fly and land in a real Ranger campaign.
import browser, { startCampaign } from './browser.mjs';
import assert from 'node:assert/strict';
const b = await browser.launch({ headless: true, args: ['--disable-gpu'] });
try {
  const p = await b.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.stack));
  const base = process.argv.find((a) => a.startsWith('http')) || 'http://127.0.0.1:5173/';
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('#acceptOrigin', { visible: true });
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  console.log(
    await p.evaluate(async () => {
      const D = __riftboundDebug,
        { player, slots } = D.peek();
      const { input } = await import('/src/core/state.js');
      const { MOUNTS, learnMount } = await import('/src/player/mounts.js');
      const { canter, prepareTack, feather } = await import('/src/render/outriders.js');
      const { outriderFrames } = await import('/src/render/outriderFrames.js');
      const test = (v, m) => {
        if (!v) throw Error(m);
      };
      const step = (n = 1) => {
        D.step(1 / 60, n);
        D.render();
      };
      const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      g.canvas.width = 256;
      g.canvas.height = 180;
      // Verify the decoded route. The living-rig suite also exercises the live fallback.
      const identity = new Set();
      let count = 0;
      for (const [kind, rects] of Object.entries(outriderFrames)) {
        test(await prepareTack(kind), 'decode ' + kind);
        const wing = kind.startsWith('wing-');
        test(rects.length === (wing ? 24 : 40), kind + ' wrong frames');
        let last;
        for (const [i, r] of rects.entries()) {
          test(r.every(Number.isFinite), 'bad stamp ' + kind);
          g.clearRect(0, 0, 256, 180);
          g.save();
          g.translate(115, 100);
          const angle = ((i - 12) / 28) * Math.PI * 2;
          if (wing) feather(g, kind.slice(5), (i / 24) * Math.PI * 2);
          else
            test(Number.isFinite(canter(g, kind, ((i / 12) * Math.PI * 2) / 2.38, i < 12 ? 0 : 1, false, angle)), kind + ' rise');
          g.restore();
          const a = g.getImageData(0, 0, 256, 180).data;
          let h = 1,
            pixels = 0;
          for (let k = 3; k < a.length; k += 4)
            if (a[k] > 100) {
              pixels++;
              h = (Math.imul(h, 33) ^ a[k - 1] ^ a[k - 2] ^ k) >>> 0;
            }
          test(pixels > 340, kind + ' blank ' + i);
          test(h !== last, kind + ' static frame ' + i);
          last = h;
          if (!i) identity.add(h);
          count++;
        }
      }
      test(identity.size === Object.keys(outriderFrames).length, 'missing identities');
      // Wait out the combat lock, summon through the normal cast, and switch steeds in motion.
      step(321);
      learnMount('lynx');
      D.act({ type: 'mount' });
      step(10);
      test(player.mounting > 0, 'summon');
      step(60);
      test(player.mount === 'lynx', 'mount');
      input.keys.d = true;
      const x = player.x;
      step(13);
      step(15);
      test(player.x !== x, 'ride');
      for (const id of Object.keys(MOUNTS)) {
        learnMount(id);
        D.act({ type: 'chooseMount', id });
        step(2);
        test(player.mount === id, 'choose ' + id);
      }
      D.act({ type: 'mount' });
      step(3);
      test(!player.mount, 'dismount');
      slots[0].progress.skyborne = true;
      input.keys[' '] = true;
      step(31);
      step(45);
      test(player.alt > 0, 'lift');
      const z = player.alt;
      input.keys[' '] = false;
      input.keys.d = false;
      step(8);
      step(110);
      test(!player.alt, 'landing');
      return { count, identities: identity.size, ridden: Object.keys(MOUNTS).length, climbed: z };
    }),
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
