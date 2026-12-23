// Run, jump and sample the actual body transform. Then compare two independent pickup owners.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1160, height: 720 } });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&seed=12345');
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  const result = await p.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { player, localSlot, addPlayer, asPlayer } = await import('/src/core/state.js');
    const { simEvents } = await import('/src/core/events.js');
    const { rooms } = await import('/src/world/tide.js');
    const { CLASS_DEFS } = await import('/src/player/origins.js');
    const { drawInFlight } = await import('/src/render/flight.js');
    const { ctx } = await import('/src/render/canvas.js');
    const { attractLoot } = await import('/src/items/loot.js');
    const { firstCoin } = await import('/src/audio/firstCoin.js');
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const tick = (n) => D.step(1 / 60, n);
    const angles = [];
    const withRoll = (roll, n) => {
      const original = Math.random;
      try {
        Math.random = () => roll;
        tick(n);
      } finally {
        Math.random = original;
      }
    };
    // An empty, level stretch of stone, free of slopes, hazards and incidental enemies.
    const pad = rooms[0];
    const reset = () => D.teleport(pad.x, pad.y);
    for (const id of Object.keys(CLASS_DEFS)) {
      player.classId = id;
      for (const dir of [0, -1, 1]) {
        reset();
        D.keys(dir < 0 ? { a: true } : dir ? { d: true } : {});
        tick(4);
        const x = player.x;
        D.act({ type: 'jump' });
        withRoll(0.29999, 9);
        check(player.jumpT > 0 && Math.sign(player.x - x) === dir, id + ' did not jump as intended');
        D.aim(player.x - dir * 300, player.y);
        tick(2);
        const expected = id === 'ranger' || id === 'shadowstalker' ? dir : 0;
        check(!!player.flipAt === !!expected, id + ' flip flag for ' + dir);
        // Canvas y increases downwards, so clockwise rotation is a rightward frontflip.
        ctx.save();
        ctx.resetTransform();
        let angle;
        drawInFlight(() => {
          const m = ctx.getTransform();
          angle = Math.atan2(m.b, m.a);
        });
        ctx.restore();
        check(expected ? expected * angle > 0.45 : angle === 0, id + ' body angle ' + angle + ' moving ' + dir);
        if (expected) angles.push([id, dir, +angle.toFixed(2)]);
        D.keys({});
        tick(40);
        check(!player.jumpT && !player.flipAt, id + ' did not land');
        if (expected) {
          reset();
          D.keys(dir < 0 ? { a: true } : { d: true });
          D.act({ type: 'jump' });
          withRoll(0.3, 3);
          check(player.jumpT && !player.flipAt && player.flipRolled, id + ' should miss at 30%');
          D.act({ type: 'dash' });
          withRoll(0.01, 6);
          check(player.dash && !player.flipAt, id + ' rerolled during movement or dash');
          D.keys({});
          tick(52);
        }
      }
    }
    reset();
    const pickup = (type, dist) => {
      const x = player.x + dist;
      const item = { type, x, y: player.y, z: player.z, r: 4, life: 18 };
      attractLoot(item, 1 / 60);
      return item.life === 0 ? 'collected' : item.x < x ? 'moved' : 'idle';
    };
    for (const [kind, r] of [
      ['coin', 1.3],
      ['potion', 1],
      ['ember', 1],
      ['demonCore', 1],
    ]) {
      check(pickup(kind, 115 * r + 0.1) === 'idle', kind + ' attracted too far');
      check(pickup(kind, 115 * r - 0.1) === 'moved', kind + ' missed inner edge');
      check(pickup(kind, 22 * r + 0.1) === 'moved', kind + ' collected too early');
    }
    const start = simEvents.length;
    const other = addPlayer('Second hero');
    for (const slot of [localSlot, other]) {
      asPlayer(slot, () => {
        const before = slot.lootState.coins;
        Object.assign(slot.avatar, { x: pad.x, y: pad.y, z: player.z });
        check(pickup('potion', 21.9) === 'collected' && !slot.progress.firstCoin, 'potion used first coin bonus');
        check(pickup('coin', 28.5) === 'collected' && slot.progress.firstCoin, 'first coin missed');
        check(pickup('coin', 18) === 'collected' && slot.lootState.coins === before + 2, 'coin balance mismatch');
      });
    }
    const cues = simEvents
      .slice(start)
      .filter((e) => e.type === 'sfx')
      .map((e) => [e.pid, e.name]);
    const expected = [localSlot, other].flatMap(({ id }) => [
      [id, 'loot'],
      [id, 'firstCoin'],
      [id, 'loot'],
    ]);
    check(JSON.stringify(cues) === JSON.stringify(expected), 'unexpected pickup cues ' + JSON.stringify(cues));
    const ac = new OfflineAudioContext(1, 4 * 24000, 24000);
    firstCoin({ ac, fx: ac.destination });
    const audio = (await ac.startRendering()).getChannelData(0);
    const peak = audio.reduce((p, v) => Math.max(Math.abs(v), p), 0);
    check(peak > 0.01 && peak < 1, 'silent or clipped pickup audio');
    return { classes: Object.keys(CLASS_DEFS).length, angles, owners: 2, peak: +peak.toFixed(3) };
  });
  assert.deepEqual(errors, []);
  console.log('Class jumps, coin reach and first pickup audio passed', result);
} finally {
  await browser.close();
}
