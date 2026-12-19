// A remote player must see the passage, collapsed floor and personal rewards.
import assert from 'node:assert/strict';
import puppeteer from './browser.mjs';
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
  await p.click('#start');
  await p.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  return p;
}
try {
  const host = await enter(hostBrowser, 'new');
  const guest = await enter(guestBrowser, await host.$eval('#roomInfo .code', (e) => e.textContent));
  await host.waitForFunction(() =>
    __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.classId === 'hemomancer'),
  );
  await guest.waitForSelector('#sworn [data-ally="1"]', { visible: true });
  await host.evaluate(async () => {
    const { arch } = await import('/src/world/umbrage.js');
    const { dungeonTeleport } = await import('/src/encounters/dungeon.js');
    dungeonTeleport(arch.x, arch.y - 350);
  });
  await host.waitForFunction(
    () => __riftboundDebug.peek().enemies.filter((o) => o.kind === 'brine' && o.hp > 0).length === 5,
  );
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
    await guest.waitForFunction(
      async (mode) => (await import('/src/world/tide.js')).sea.mode === mode,
      { timeout: 14000 },
      mode,
    );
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
  await guest.waitForFunction(
    async () => (await import('/src/core/state.js')).bag.some((it) => it.effect === 'eclipse'),
    { timeout: 9000 },
  );
  assert.deepEqual(errors, []);
  console.log('All packs, collapse, hidden boss and guest loot passed.');
} finally {
  await Promise.all([hostBrowser.close(), guestBrowser.close()]);
}
