// Sweep the rendered model at fixed time. A tiny turn should never exchange the whole face or cloak in one frame.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true });
try {
  const errors = [];
  const page = await openGame(browser, { classId: 'warrior', raceId: 'human', errors });
  const results = await page.evaluate(async () => {
    const { player } = await import('/src/core/state.js');
    const { paintHero } = await import('/src/render/hero.js');
    const { enclosed } = await import('/src/render/headTurn.js');
    const { attire } = await import('/src/render/livery.js');
    const { onSurface } = await import('/src/render/canvas.js');
    const { debugGrant } = await import('/src/items/debug.js');
    const { UNBURNT } = await import('/src/items/sets.js');
    const canvas = document.createElement('canvas');
    canvas.width = 184;
    canvas.height = 160;
    const g = canvas.getContext('2d', { willReadFrequently: true });

    // Count socket marks separately from the gems painted into the plate artwork.
    for (const name of ['Crown of the Unburnt', 'Suspicious Cow Mask']) {
      const { head } = attire('warrior', { head: { name, rarity: 'Legendary', gem: 'Wind Emerald' } });
      for (const degree of [-90, -60, -15, 0, 15, 60, 90]) {
        const depth = Math.sin((degree * Math.PI) / 180);
        let count = 0;
        enclosed(g, { jewel: () => count++ }, { depth, side: 1 - depth * depth, t: 6, rig: { focus: 0 } }, head);
        if (count !== 1) throw Error(name + ' drew ' + count + ' sockets at ' + degree);
      }
    }

    function sweep() {
      let worst = 0,
        at = 0,
        previous;
      // Compare against a dark midtone to count disappearing shapes as well as material and colour changes.
      const normal = (r, g, b) => Math.abs(r - 37) + Math.abs(g - 52) + Math.abs(b - 68);
      let total = 0;
      for (let degree = -90; degree <= 90; degree++) {
        const hero = { ...player, face: (degree * Math.PI) / 180, walkCycle: 0, walkBlend: 0 };
        g.fillStyle = '#253444';
        g.fillRect(0, 0, canvas.width, canvas.height);
        g.save();
        g.translate(92, 104);
        g.scale(1.5, 1.5);
        onSurface(g, () => paintHero(g, hero, 6, 0.64, false));
        g.restore();
        if (!g.getTransform().isIdentity || g.globalAlpha !== 1) throw Error('Leaking pose');
        const pixels = g.getImageData(0, 0, canvas.width, canvas.height).data;
        let changed = 0,
          ink = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (normal(pixels[i], pixels[i + 1], pixels[i + 2]) > 30) ink++;
          if (
            previous &&
            Math.abs(pixels[i] - previous[i]) +
              Math.abs(pixels[i + 1] - previous[i + 1]) +
              Math.abs(pixels[i + 2] - previous[i + 2]) >
              114
          )
            changed++;
        }
        if (ink < 1400) throw Error('Incomplete hero at ' + degree);
        total += changed;
        if (changed / ink > worst) {
          worst = changed / ink;
          at = degree;
        }
        previous = pixels;
      }
      return { head: player.look.head?.name || 'bare', worst, at, total };
    }
    const starter = sweep();
    debugGrant({ id: 'setLevel', level: 65 });
    debugGrant({ id: 'equipSet', set: UNBURNT });
    return [starter, sweep()];
  });
  console.log(results);
  assert.equal(results[0].head, 'bare');
  assert.equal(results[1].head, 'Crown of the Unburnt');
  for (const row of results) {
    assert.ok(row.total > 5000, 'Turn should change throughout the arc');
    assert.ok(row.worst < 0.18, row.head + ' swapped too much of the drawing at ' + row.at);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
