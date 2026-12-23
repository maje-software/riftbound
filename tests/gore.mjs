// A guest lands killing blows on the host. Both browsers should paint the right debris at the projected height.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

const setup = (page) =>
  page.evaluate(async () => {
    const { state, damageNumbers } = await import('/src/core/state.js');
    const { NET } = await import('/src/core/session.js');
    const { drawGore } = await import('/src/render/gore.js');
    const { onSurface, stillCanvas } = await import('/src/render/canvas.js');
    const { frontSettings } = await import('/src/save/settings.js');
    const { applyEvents } = await import('/src/ui/applyEvents.js');
    const ctx = stillCanvas(800, 120).getContext('2d', { willReadFrequently: true });
    window.effects = {
      frontSettings,
      applyEvents,
      ready() {
        const pending = (e) => e.n?.kind === 'practice';
        return damageNumbers.some((n) => n.kind === 'practice') && !NET.outEvents.some(pending) && !NET.held.some(pending);
      },
      pixels({ x, y, z }, after = 0.7) {
        const now = state.time;
        try {
          state.time += after;
          ctx.clearRect(0, 0, 800, 120);
          ctx.save();
          ctx.translate(80 - x, 60 - y + z);
          onSurface(ctx, () => drawGore(() => true, true));
          ctx.restore();
          return Array.from({ length: 5 }, (_, i) => {
            const data = ctx.getImageData(160 * i, 0, 160, 120).data;
            let marked = 0,
              red = 0;
            for (let j = 0; j < data.length; j += 4) {
              // Ignore nearly transparent edges whose colours are rounded by the browser.
              if (data[j + 3] < 40) continue;
              marked++;
              if (data[j] > 2 * data[j + 1] && data[j] > data[j + 2]) red++;
            }
            return { marked, red };
          });
        } finally {
          state.time = now;
        }
      },
    };
  });
const { host, guest, errors, close } = await openPair({ driven: 40, setup });
try {
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote));
  const origin = await host.evaluate(async () => {
    const { asPlayer, slots, player } = await import('/src/core/state.js');
    const { dealSpellDamage } = await import('/src/player/combat.js');
    const x = Math.round(player.x) - 320,
      y = Math.round(player.y),
      z = 105;
    asPlayer(
      slots.find((s) => s.remote),
      () => {
        for (const [i, kind] of ['bandit', 'stalker', 'skeletonArcher', 'crystalGolem', 'practice'].entries()) {
          const e = { kind, x: x + i * 160, y, z, hp: 15, max: 15, r: 16, practice: kind === 'practice', received: 0 };
          dealSpellDamage(e, 100, 0);
        }
      },
    );
    return { x, y, z };
  });
  // Let the host send its snapshot before pausing its simulation.
  for (const p of [host, guest]) {
    await p.waitForFunction(() => {
      if (!effects.ready()) return false;
      window.pauseStep = true;
      return true;
    });
    const [bandit, wolf, bone, crystal, dummy] = await p.evaluate((o) => effects.pixels(o), origin);
    assert(bandit.red && wolf.red, 'missing blood on living creatures');
    assert(bone.marked && !bone.red && crystal.marked && !crystal.red, 'wrong material for shards');
    assert.equal(dummy.marked, 0, 'practice target left gore');
    assert(await p.evaluate((o) => effects.pixels(o, 4).every((d) => !d.marked), origin), 'lingering debris');
  }
  await guest.evaluate(async () => {
    (await import('/src/ui/frontierPanel.js')).openPausedOptions();
    document.querySelector('[data-setting="gore"]').click();
  });
  assert(await guest.evaluate((o) => !effects.frontSettings.gore && effects.pixels(o).every((d) => !d.marked), origin));
  assert(await host.evaluate((o) => effects.pixels(o)[0].red > 0, origin), 'guest setting changed host rendering');
  await host.evaluate(() => effects.applyEvents([{ type: 'respawn' }]));
  assert(await host.evaluate((o) => effects.pixels(o).every((d) => !d.marked), origin), 'debris survived respawn');
  assert.deepEqual(errors, []);
  console.log('Combat debris and local gore options passed on host and guest');
} finally {
  await close();
}
