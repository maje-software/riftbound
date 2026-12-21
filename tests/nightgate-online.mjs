// A remote player must see the passage, collapsed floor and personal rewards.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const i = process.argv.indexOf('--relay'),
  relay = i < 0 ? '' : '&relay=' + encodeURIComponent(process.argv[i + 1]);
const startBrowser = () =>
  puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1280, height: 800 },
    args: [
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  });
const errors = [];
const hostBrowser = await startBrowser(),
  guestBrowser = await startBrowser();
async function enter(b, mp) {
  const p = await b.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?mp=' + mp + '&seed=12345' + relay);
  await p.waitForSelector('#roomInfo .code');
  if (mp !== 'new') await p.click('[data-class=hemomancer]');
  await startCampaign(p);
  await p.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  return p;
}
try {
  const host = await enter(hostBrowser, 'new');
  const guest = await enter(guestBrowser, await host.$eval('#roomInfo .code', (e) => e.textContent));
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.classId === 'hemomancer'));
  await guest.waitForSelector('#sworn [data-ally="1"]', { visible: true });
  // Real rooms start with map jumps off. Exercise the same opt-in available to a host.
  await host.keyboard.press('o');
  await host.waitForSelector('[data-room-testing]', { visible: true });
  await host.click('[data-room-testing]');
  await guest.waitForFunction(async () => (await import('/src/core/session.js')).NET.testing);
  await host.keyboard.press('Escape');
  const from = await guest.evaluate(() => __riftboundDebug.peek().player.x);
  const hit = await guest.$eval('#mapFrame canvas', (c) => {
    const r = c.getBoundingClientRect();
    return [r.left + 0.73 * r.width, r.top + 0.51 * r.height];
  });
  await guest.keyboard.down('Shift');
  await guest.mouse.click(...hit);
  await guest.keyboard.up('Shift');
  await guest.waitForFunction((x) => __riftboundDebug.peek().player.x > x + 260, { timeout: 9500 }, from);
  assert.ok(
    await host.evaluate((x) => {
      const { player, slots } = __riftboundDebug.peek();
      return slots.some((s) => s.remote && s.avatar.x > x + 260) && player.x < x + 220;
    }, from),
  );
  console.log('A guest jumped safely while the host stayed put.');
  // Both travellers board the same ship. One kills the packs and both receive the reward.
  await host.evaluate(async () => {
    const { anchorage } = await import('/src/world/tide.js'),
      { shoreAction } = await import('/src/quests/shipwreck.js'),
      { asPlayer, slots } = await import('/src/core/state.js');
    for (const s of slots)
      asPlayer(s, () => {
        Object.assign(s.avatar, { x: anchorage.x, y: anchorage.y, max: 20000, hp: 20000 });
        shoreAction();
      });
  });
  for (const [i, n] of [4, 5, 1].entries()) {
    await guest.waitForFunction(
      async (i) => {
        const { sea } = await import('/src/world/tide.js');
        return sea.deck === i && sea.crossing === 'battle';
      },
      { timeout: 12000 },
      i,
    );
    assert.equal(
      await host.evaluate(async () => {
        const { defeatEnemy } = await import('/src/player/combat.js');
        const foes = __riftboundDebug.peek().enemies.filter((e) => e.mercy && e.hp > 0);
        for (const e of foes) {
          e.hp = 0;
          defeatEnemy(e);
        }
        return foes.length;
      }),
      n,
    );
    if (i < 2) {
      await guest.waitForFunction(async (i) => (await import('/src/world/tide.js')).sea.deck === i + 1, { timeout: 12000 }, i);
      await host.evaluate(async (i) => {
        const { slots, asPlayer } = await import('/src/core/state.js'),
          { decks } = await import('/src/world/tide.js'),
          { dungeonTeleport } = await import('/src/encounters/dungeon.js');
        for (const s of slots) asPlayer(s, () => dungeonTeleport(decks[i + 1].x, decks[i + 1].y));
      }, i);
    }
  }
  for (const p of [guest, host])
    await p.waitForFunction(() => __riftboundDebug.peek().bag.some((it) => it.name.includes('Compass')), { timeout: 12000 });
  console.log('Shared shipwreck doors and rewards passed');
  await host.evaluate(async () => {
    const { asPlayer, slots } = await import('/src/core/state.js'),
      { shoreAction } = await import('/src/quests/shipwreck.js');
    for (const s of slots) asPlayer(s, () => shoreAction());
    const { arch } = await import('/src/world/umbrage.js');
    const { dungeonTeleport } = await import('/src/encounters/dungeon.js');
    // Bring both travellers back to the mainland so the Vesperra beacon guards despawn.
    for (const s of slots) asPlayer(s, () => dungeonTeleport(arch.x, arch.y - 350));
  });
  await host.waitForFunction(() => __riftboundDebug.peek().enemies.filter((o) => o.kind === 'brine' && o.hp > 0).length === 5);
  await host.evaluate(async () => {
    const { defeatEnemy } = await import('/src/player/combat.js');
    for (const e of __riftboundDebug.peek().enemies.filter((o) => o.kind === 'brine')) {
      e.hp = 0;
      defeatEnemy(e);
    }
  });
  await guest.waitForFunction(
    async () => {
      const { arch, watch } = await import('/src/world/umbrage.js');
      const { collides } = await import('/src/world/collision.js');
      return watch.open && !collides(arch.x, arch.y, 16);
    },
    { timeout: 9000 },
  );
  await host.evaluate(async () => {
    const P = __riftboundDebug.peek(),
      { asPlayer } = await import('/src/core/state.js'),
      { warrenFight } = await import('/src/encounters/warren.js');
    for (const s of P.slots)
      asPlayer(s, () => {
        Object.assign(s.avatar, P.warrenGate, { max: 99999, hp: 99999 });
        warrenFight.start();
        const h = P.warrenHalls[0];
        Object.assign(s.avatar, { x: h.x + 245, y: h.y });
      });
  });
  await host.waitForFunction(() => __riftboundDebug.peek().enemies.some((e) => e.kind === 'lanternling'));
  await host.evaluate(async () => {
    const { defeatEnemy } = await import('/src/player/combat.js'),
      P = __riftboundDebug.peek();
    for (const e of P.enemies.filter((e) => e.kind === 'lanternling')) {
      e.hp = 0;
      defeatEnemy(e);
    }
  });
  await guest.waitForFunction(() => __riftboundDebug.peek().warren.stage === 1);
  await guest.keyboard.down('d');
  await guest.waitForFunction(
    () => {
      const p = __riftboundDebug.peek();
      return p.player.x > p.warrenHalls[0].x + 590;
    },
    { timeout: 9500 },
  );
  await guest.keyboard.up('d');
  console.log('Host killed the warden, guest walked the bridge.');
  await host.evaluate(async () => {
    const { slots, asPlayer } = await import('/src/core/state.js'),
      { throne } = await import('/src/world/umbrage.js'),
      { tideFight } = await import('/src/encounters/tide.js'),
      { warrenFight } = await import('/src/encounters/warren.js');
    warrenFight.reset();
    for (const s of slots)
      asPlayer(s, () => {
        Object.assign(s.avatar, throne);
        tideFight.start();
      });
  });
  for (let j = 0; j < 7; j++) {
    const mode = j < 6 && j % 2 === 0 ? 'guard' : 'battle';
    await guest.waitForFunction(async (mode) => (await import('/src/world/tide.js')).sea.mode === mode, { timeout: 14000 }, mode);
    if (j === 1) {
      await host.evaluate(() => {
        const boss = __riftboundDebug.peek().enemies.find((e) => e.kind === 'brine' && e.hp > 0 && e.x > 41000);
        boss.hp = 0.55 * boss.max;
      });
      await guest.waitForFunction(
        async () => {
          const { sea } = await import('/src/world/tide.js');
          return sea.oath === 'mooring' && sea.need === 2;
        },
        { timeout: 10000 },
      );
      await host.evaluate(async () => {
        const { slots, asPlayer } = await import('/src/core/state.js'),
          { sealSites } = await import('/src/encounters/oaths.js'),
          { dungeonTeleport } = await import('/src/encounters/dungeon.js'),
          pads = sealSites();
        slots.forEach((s, i) => asPlayer(s, () => dungeonTeleport(pads[i].x, pads[i].y)));
      });
      await guest.waitForFunction(async () => (await import('/src/world/tide.js')).sea.oath === 'exposed', { timeout: 10000 });
      console.log('The host and guest held the two seals and exposed the captain.');
    }
    const n = await host.evaluate(async (i) => {
      const { defeatEnemy } = await import('/src/player/combat.js'),
        P = __riftboundDebug.peek();
      const units = P.enemies.filter((e) => e.kind === 'brine' && e.hp > 0 && e.x > 41000);
      for (const e of units) {
        e.hp = 0;
        defeatEnemy(e);
      }
      if (i === 1 || i === 3) {
        const { rooms } = await import('/src/world/tide.js'),
          h = rooms[(i + 1) / 2];
        const { dungeonTeleport } = await import('/src/encounters/dungeon.js');
        dungeonTeleport(h.x - 280, h.y);
      }
      return units.length;
    }, j);
    assert.equal(n, [4, 1, 5, 1, 6, 1, 1][j]);
    if (j === 5)
      await guest.waitForFunction(async () => (await import('/src/world/tide.js')).sea.mode === 'break', {
        timeout: 7500,
      });
  }
  // The pearl is personal field loot. The guest must walk to it and pick it up.
  await guest.waitForFunction(async () =>
    (await import('/src/items/field.js')).fieldLoot().some((d) => d.item?.effect === 'eclipse'),
  );
  await host.evaluate(async () => {
    const { slots, asPlayer } = await import('/src/core/state.js');
    const { dungeonTeleport } = await import('/src/encounters/dungeon.js');
    const guest = slots.find((s) => s.remote);
    const pearl = guest.progress.unclaimed.find((d) => d.item?.effect === 'eclipse');
    asPlayer(guest, () => dungeonTeleport(pearl.x, pearl.y));
  });
  await guest.waitForFunction(async () => (await import('/src/items/field.js')).lootHint().includes('Hollow Pearl'));
  await guest.keyboard.press('e');
  await guest.waitForFunction(async () => (await import('/src/core/state.js')).bag.some((it) => it.effect === 'eclipse'), {
    timeout: 9000,
  });
  await guest.evaluate(async () => {
    const { queueAction } = await import('/src/core/actions.js');
    const { bag } = await import('/src/core/state.js');
    queueAction({ type: 'equip', index: bag.findIndex((it) => it.effect === 'eclipse'), other: true });
  });
  await guest.waitForFunction(async () => (await import('/src/core/state.js')).gear.trinket2?.effect === 'eclipse');
  await host.waitForFunction(() => __riftboundDebug.peek().slots.find((s) => s.remote).gear.trinket2?.effect === 'eclipse');
  assert.deepEqual(errors, []);
  console.log('All packs, collapse, hidden boss and guest loot passed.');
} finally {
  await Promise.all([hostBrowser.close(), guestBrowser.close()]);
}
