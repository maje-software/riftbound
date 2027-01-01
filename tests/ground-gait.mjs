// Project the soles back onto a flat world plane through two strides, including opposite-facing strafes.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true });
try {
  const errors = [];
  const page = await openGame(browser, { errors });
  const result = await page.evaluate(async () => {
    const { STRIDE, GAIT } = await import('/src/core/constants.js');
    const { bodies } = await import('/src/render/ancestry.js');
    const { gesture } = await import('/src/render/gesture.js');
    const { legChain } = await import('/src/render/kinematics.js');
    const beat = Math.PI / (STRIDE * GAIT);
    const samples = 24;
    let paths = 0,
      maxSlip = 0,
      maxMotion = 0;
    for (const [raceId, [breadth, height]] of Object.entries(bodies))
      for (const fem of [false, true])
        for (const heading of [0, Math.PI / 4, Math.PI / 2, -Math.PI / 2, Math.PI, -Math.PI / 4]) {
          // No terrain elevation on this virtual runway. Move continuously, keeping the aim due east.
          const a = { raceId, bodyId: fem ? 'female' : 'male', face: 0, hp: 100, walkBlend: 1 };
          const last = new Map();
          const contacts = new Map();
          for (let i = 0; i < 6 * samples; i++) {
            const t = i / 120;
            const distance = (beat * (i + 0.5)) / samples;
            a.x = distance * Math.cos(heading);
            a.y = distance * Math.sin(heading);
            a.walkCycle = distance * STRIDE;
            const rig = gesture(a, t, 0, false, null);
            if (i < 2 * samples) continue; // Settle the initial turn away from the aim vector.
            const step = Math.floor(i / samples);
            for (const side of [1, -1]) {
              const leg = legChain({ a, t, rig, fem, turn: 1, breadth, height }, side);
              const prev = last.get(side);
              if (prev) maxMotion = Math.max(maxMotion, Math.hypot(leg.dx - prev.dx, leg.dy - prev.dy));
              last.set(side, leg);
              if (leg.swing > 0) continue;
              if (side !== (step % 2 ? -1 : 1)) throw Error('Wrong foot on the footfall beat');
              const x = a.x + rig.dir * leg.dx;
              const y = a.y + height * leg.dy;
              if (!contacts.has(step)) contacts.set(step, { x, y, frames: 0 });
              const start = contacts.get(step);
              start.frames++;
              maxSlip = Math.max(maxSlip, Math.hypot(x - start.x, y - start.y));
            }
          }
          if (contacts.size !== 4 || [...contacts.values()].some((c) => c.frames < 7 || c.frames > 18))
            throw Error('Missing planted or airborne interval for ' + raceId + ' at ' + heading);
          paths++;
        }
    return { paths, maxSlip, maxMotion };
  });
  assert.deepEqual(errors, []);
  assert.ok(result.paths >= 60);
  assert.ok(result.maxSlip < 0.2, 'Grounded boot drifted by ' + result.maxSlip);
  assert.ok(result.maxMotion < 3, 'Discontinuous boot movement of ' + result.maxMotion);
  console.log('Grounded hero strides', result);
} finally {
  await browser.close();
}
