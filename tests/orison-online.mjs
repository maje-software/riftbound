// Each listener owns the sound clock. A replicated movement origin lets a guest join a warning in progress.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

const setup = (page) =>
  page.evaluate(async () => {
    const a = await import('/src/audio/audio.js');
    const { helix: h, roomAt, checkpoint } = await import('/src/world/helix.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { asPlayer, player, slots, state } = await import('/src/core/state.js');
    const { enemies } = await import('/src/world/map.js');
    const { debugHelix } = await import('/src/encounters/helix.js');
    const { frontSettings } = await import('/src/save/settings.js');
    a.initAudio();
    setInterval(a.updateAudio, 24);
    const starts = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (a.audio.orisonLibrary?.get('phase3') === this.buffer) starts.push(args);
      return start.apply(this, args);
    };
    window.O = {
      h,
      a,
      state,
      slots,
      debugHelix,
      roomAt,
      checkpoint,
      starts,
      frontSettings,
      move(p) {
        for (const s of slots)
          asPlayer(s, () => {
            teleportTo(p.x, p.y);
            player.godMode = true;
          });
      },
      transform() {
        const b = enemies.find((e) => e.kind === 'helixMech' && e.model === 6 && e.hp > 0);
        h.phase = b.phase = 2;
        b.hp = b.max / 4;
      },
      hear: (id) => a.audio.orison?.playing.has(id),
    };
  });
const { host, guest, errors, close } = await openPair({ driven: 30, setup, classes: ['warrior', 'ranger'] });
const both = (fn) => Promise.all([host, guest].map((p) => p.waitForFunction(fn, { timeout: 60000 })));
try {
  await host.waitForFunction(() => O.slots.length === 2 && O.slots.every((s) => s.avatar.originLocked));
  await host.evaluate(() => {
    O.debugHelix({ id: 'throne' });
    O.move(O.checkpoint());
  });
  await both(() => O.h.step === 20 && O.h.mode === 'ready');
  await both(() => O.a.audio.orisonLibrary?.ready());
  await host.evaluate(() => O.move(O.roomAt()));
  await both(() => O.h.mode === 'throne' && O.h.timer > 1 && O.hear('knock@48.94'));
  await guest.keyboard.press('e');
  await host.waitForFunction(() => O.h.timer > 1.55);
  assert.equal(await host.evaluate(() => O.h.mode), 'throne');
  await host.keyboard.press('e');
  await both(() => O.h.mode === 'battle' && O.hear('calculation@64.6') && !O.hear('knock@48.94'));
  await guest.evaluate(() => O.a.toggleGameAudio());
  await guest.waitForFunction(() => !O.a.audio.orison);
  await host.evaluate(() => O.transform());
  await host.waitForFunction(() => O.hear('phase3@0') && O.h.morph < 3.6);
  await guest.waitForFunction(() => O.h.phase === 3 && O.h.morph < 3.6);
  await guest.evaluate(() => O.a.toggleGameAudio());
  await both(() => O.hear('annihilation@4.35') && O.hear('phase3@0') && !O.hear('calculation@64.6'));
  assert.ok(await guest.evaluate(() => O.starts[0][1] > 0.6), 'Late warning restarted');
  await both(() => O.h.morph === 0 && !O.hear('phase3@0') && O.hear('annihilation@4.35'));
  for (const page of [host, guest]) assert.equal(await page.evaluate(() => O.starts.length), 1);
  await host.evaluate(() => O.debugHelix({ id: 'ending' }));
  await both(() => O.h.mode === 'fall' && !O.a.audio.orison && !O.a.audio.orisonLibrary);
  assert.deepEqual(errors, []);
  console.log('Host and guest audience, skip authority, late warning offset, uninterrupted loop and cleanup passed');
} finally {
  await close();
}
