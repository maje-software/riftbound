// Real controls, replicated volleys and live ORISON warnings across two Chrome clients on a delayed relay.
import assert from 'node:assert/strict';
import { openPair, takePicture, wantsPictures } from './browser.mjs';

async function setup(page) {
  await page.evaluate(async () => {
    const { helix, roomAt } = await import('/src/world/helix.js');
    const { debugHelix } = await import('/src/encounters/helix.js');
    const { shapes } = await import('/src/combat/shapes.js');
    const { enemies } = await import('/src/world/map.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { hurtPlayer } = await import('/src/player/damage.js');
    const { shoot } = await import('/src/player/strike.js');
    const { asPlayer, slots, projectiles, state, localSlot } = await import('/src/core/state.js');
    const { netFrame } = await import('/src/net/replication.js');
    const { NET } = await import('/src/core/session.js');
    const { setZoom } = await import('/src/render/canvas.js');
    const { followPlayer } = await import('/src/core/camera.js');
    const { toastFrame } = await import('/src/ui/hud.js');
    const boss = () => enemies.find((e) => e.kind === 'helixMech' && e.model === 6 && e.hp > 0);
    const marks = () => shapes.filter((s) => s.helix);
    const each = (fn) => slots.forEach((s, i) => asPlayer(s, () => fn(s.avatar, i)));
    const wire = [],
      utf8 = new TextEncoder(),
      send = WebSocket.prototype.send;
    WebSocket.prototype.send = function (payload) {
      wire.push(utf8.encode(payload).length);
      return send.call(this, payload);
    };
    const shotIDs = () => projectiles.map((p) => [p.hid, p.pid, p.origin]);
    let inputAt;
    addEventListener(
      'keydown',
      (event) => {
        if (event.key === '1') inputAt = performance.now();
      },
      true,
    );
    // The manual clock omits presentation, including the transient message countdown.
    setInterval(() => toastFrame(0.03), 30);
    window.raid = {
      helix,
      boss,
      marks,
      shotIDs,
      state,
      enter() {
        debugHelix({ id: 'throne' });
        const c = roomAt();
        each((a, i) => {
          teleportTo(c.x + (2 * i - 1) * 120, c.y + 200);
          a.godMode = true;
        });
      },
      combine() {
        const b = boss();
        helix.phase = b.phase = 2;
        b.hp = b.max / 4;
      },
      casts: [],
      start() {
        wire.length = raid.casts.length = 0;
        inputAt = raid.delay = null;
        raid.startAt = performance.now();
      },
      stats() {
        return {
          role: NET.role,
          delayMs: Math.round(raid.delay),
          spanMs: Math.round(performance.now() - raid.startAt),
          bytesOut: wire.reduce((s, n) => s + n, 0),
          frames: wire.length,
          maxBytes: Math.max(...wire),
          casts: raid.casts,
        };
      },
      burst(count) {
        // Queue a real fan per player and send exactly one snapshot. The bigger sample crosses the relay chunk boundary.
        each((a, i) => {
          for (let j = 0; j < count; j++) {
            const angle = (i ? 0 : Math.PI) + (j / count - 0.5) * 1.8;
            shoot(angle, 530, { life: 1, r: 7, skill: 0, arrow: !i, damage: 1 }, { known: false });
          }
        });
        const offset = wire.length;
        netFrame(0.05);
        return { ids: shotIDs(), packets: wire.slice(offset) };
      },
      fly() {
        __riftboundDebug.step(1 / 60, 18);
        return projectiles.map(({ hid, x, y }) => [hid, x, y]);
      },
      wipe() {
        each((a) => {
          a.godMode = false;
          a.inv = 0;
          hurtPlayer(a.max * 10, 0.4, 0, 'Wipe');
        });
      },
      draw() {
        setZoom(0.62);
        followPlayer();
        __riftboundDebug.render();
      },
    };
    setInterval(() => {
      if (!inputAt) return;
      for (const [id, pid, origin] of shotIDs()) {
        if (pid === localSlot.id) raid.delay ??= performance.now() - inputAt;
        if (!raid.casts.some(([seen]) => id === seen)) raid.casts.push([id, pid, origin]);
      }
      if (raid.casts.length >= 2) inputAt = null;
    }, 8);
  });
}

const { host, guest, close, errors } = await openPair({
  classes: ['ranger', 'mage'],
  setup,
  driven: 26,
  query: '&seed=12345&lag=16&jitter=4',
});
const pages = [host, guest];
const both = (fn) => Promise.all(pages.map((p) => p.waitForFunction(fn)));
const pause = (v) => Promise.all(pages.map((p) => p.evaluate((value) => (window.pauseStep = value), v)));
async function photograph(label) {
  if (!wantsPictures) return;
  for (const [i, page] of pages.entries()) {
    await page.evaluate(() => raid.draw());
    await takePicture(page, label + (i ? '-guest' : '-host'));
  }
}
try {
  for (const count of [16, 256]) {
    await host.evaluate(() => raid.enter());
    if (count === 16) {
      await both(() => raid.helix.mode === 'throne' && raid.helix.timer > 1);
      await host.keyboard.press('e');
    }
    await both(() => raid.helix.mode === 'battle' && raid.boss());
    await host.evaluate(() => raid.combine());
    await both(() => raid.helix.phase === 3 && raid.helix.morph > 0);
    await Promise.all(pages.map((p, i) => p.mouse.move(i ? 1070 : 210, 555)));
    await Promise.all(pages.map((p) => p.evaluate(() => raid.start())));
    await Promise.all(pages.map((p) => p.keyboard.press('1')));
    await both(() => raid.delay > 0 && raid.casts.length >= 2);
    const stats = await Promise.all(pages.map((p) => p.evaluate(() => raid.stats())));
    console.log('casts', JSON.stringify(stats));
    assert.deepEqual(stats[0].casts, stats[1].casts);
    assert.deepEqual(stats[0].casts.map((c) => c[2]).sort(), ['mage', 'ranger']);
    assert.equal(new Set(stats[0].casts.map((c) => c[1])).size, 2);
    await both(() => !raid.shotIDs().length && !raid.helix.morph && raid.marks().some((m) => m.delay > m.age));
    await pause(true);
    await photograph('orison-' + count);
    const { ids, packets } = await host.evaluate((n) => raid.burst(n), count);
    assert.equal(ids.length, count * 2);
    assert.equal(new Set(ids.map(([id]) => id)).size, ids.length);
    assert(packets.every((n) => n <= 65536));
    if (count === 256) assert(packets.length > 1);
    await guest.waitForFunction((n) => raid.shotIDs().length === n, {}, ids.length);
    assert.deepEqual(await guest.evaluate(() => raid.shotIDs()), ids);
    // Keep the automatic timers paused. Compare equal flight times, allowing for two-decimal wire rounding.
    // The host may already have consumed a shot on impact. Guests hear about that on the next snapshot.
    const [active, predicted] = await Promise.all(pages.map((p) => p.evaluate(() => raid.fly())));
    const positions = new Map(predicted.map(([id, x, y]) => [id, { x, y }]));
    assert(active.length > 0);
    for (const [id, x, y] of active) {
      const point = positions.get(id);
      assert(point && Math.hypot(point.x - x, point.y - y) < 0.02, 'guest flight diverged for shot ' + id);
    }
    await photograph('fan-' + count);
    console.log('volley', JSON.stringify({ shots: ids.length, active: active.length, packets }));
    await pause(false);
    await both(() => !raid.shotIDs().length && raid.helix.mode === 'battle' && raid.marks().length);
    await host.evaluate(() => raid.wipe());
    await both(() => raid.state.dead);
    await both(() => !raid.state.dead && raid.helix.mode === 'ready' && !raid.boss() && !raid.marks().length);
    await both(() => !raid.shotIDs().length);
  }
  assert.deepEqual(errors, []);
} finally {
  await close();
}
