// Exercise live party abilities on both levels of one span, across a solid wall and along an open slope.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((arg) => arg.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await page.waitForSelector('[data-class=hemomancer]');
  await page.click('[data-class=hemomancer]');
  await startCampaign(page);
  await page.evaluate(async () => {
    const C = await import('/src/core/state.js');
    const H = await import('/src/player/abilities/hemomancer.js');
    const { eclipseActive, receiveHealing } = await import('/src/player/healing.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { updateDowned } = await import('/src/player/death.js');
    const { attractLoot } = await import('/src/items/loot.js');
    const { cast } = await import('/src/player/spells.js');
    const D = window.__riftboundDebug;
    const a = C.player;
    const check = (ok, message) => {
      if (!ok) throw Error(message);
    };
    const place = (p, x, y, id = '') => setSupport(Object.assign(p, { x, y }), id);
    const deck = (p) => place(p, 68060, 39400, 'bridge');
    const road = (p) => place(p, 68060, 39400);
    const ready = () => {
      C.state.skillCooldowns.fill(0);
      a.energy = 100;
    };
    const c = H.crimson();
    deck(a);
    H.resetCrimson();
    H.formParty();
    check(c.allies.length === 2 && c.allies.every((p) => p.z === 120 && p.surfaceId === 'bridge'), 'Sworn spawn floor');
    H.tickCrimson(1 / 60);
    check(
      c.allies.every((p) => p.z === 120),
      'Sworn lost the deck while moving',
    );

    const guest = C.addPlayer('Second');
    const b = guest.avatar;
    road(b);
    a.hp = b.hp = 15;
    H.formParty();
    H.focusAlly(1);
    for (const i of [0, 1, 2, 3]) {
      ready();
      cast(i);
      check(a.energy === 100 && !C.state.skillCooldowns[i], 'Blocked focus spent resources on cast ' + i);
    }
    check(!b.shell && !c.stream && !c.bond && !c.orbs.length, 'A cast crossed the bridge floor');
    check(H.healBlock(b) === 'Line blocked', 'Party HUD did not explain a blocked heal');
    H.focusAlly(-1);
    H.bloodArt('pulse');
    check(a.hp > 15 && b.hp === 15, 'Healing pulse leaked onto the lower road');
    H.startEclipse();
    H.tickCrimson(1 / 60);
    check(!eclipseActive(b) && b.hp === 15, 'Eclipse leaked onto the lower road');
    c.eclipse = 0;
    const dropped = road({ life: 20, type: 'coin', gold: 1 });
    const coins = C.lootState.coins;
    attractLoot(dropped, 1 / 60);
    check(dropped.life === 20 && coins === C.lootState.coins, 'An item was taken from below');
    road(a);
    attractLoot(dropped, 1 / 60);
    check(!dropped.life && C.lootState.coins === coins + 1, 'A reachable item was not collected');

    // Send the orb and start the stream. Breaking contact must stop both, including the bond echo.
    deck(a);
    place(b, a.x + 80, a.y, 'bridge');
    H.focusAlly(1);
    for (const i of [0, 1, 2, 3]) {
      ready();
      cast(i);
    }
    check(c.orbs.length === 1 && c.stream && c.bond && b.shell > 0, 'Casts on deck');
    check(H.writeMagic(C.curSlot).orbs[0].z === 120, 'Network orb lost height');
    road(b);
    const before = b.hp;
    receiveHealing(10);
    H.tickCrimson(1 / 60);
    check(!c.bond && !c.orbs.length && !c.stream && b.hp === before, 'Spells followed a floor change');
    Object.assign(C.mouseWorld, { known: true, x: a.x, y: a.y });
    ready();
    cast(4);
    check(c.bank?.surfaceId === 'bridge', 'Bank floor');
    cast(4);
    check(!c.bank && b.hp === before, 'Bank leaked through the span');

    // The central pier blocks a strand-level cast. The same ray above the pier is clear.
    for (const id of ['strand', 'bridge']) {
      place(a, 68130, 39400, id);
      place(b, 68230, 39400, id);
      check(!!H.healBlock(b) === (id === 'strand'), 'Pier height on ' + id);
    }
    place(a, 67100, 39400);
    place(b, 67260, 39400);
    ready();
    cast(0);
    for (let i = 0; i < 60; i++) H.tickCrimson(1 / 60);
    check(b.hp > before && !c.orbs.length, 'Orb did not heal uphill');
    // The wall is only 36 wide. Positions separated by 66 would allow a planar revive.
    place(a, 67820, 40185);
    place(b, 67820, 40251);
    guest.sim.dead = guest.sim.downed = true;
    guest.sim.reviveProgress = guest.sim.downedAge = b.hp = 0;
    C.asPlayer(guest, () => updateDowned(2.1));
    check(guest.sim.downed && !guest.sim.reviveProgress, 'Revived through a wall');
    place(a, 67850, 40251);
    C.asPlayer(guest, () => updateDowned(2.1));
    check(!guest.sim.downed && b.hp > 0, 'Same-side revive');
  });
  assert.deepEqual(errors, []);
  console.log('Healing, channel interruption, bonds, wards, companions, loot and revives respect actual support.');
} finally {
  await browser.close();
}
