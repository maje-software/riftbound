// A host and a guest enter through the real Salt Cathedral door and each read one seal.
// Only the host moves the party between landmarks and advances boss HP. Inputs, eye damage,
// entrance, summons, wipe and rewards all go through the same paths as a live session.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const ri = process.argv.indexOf('--relay');
const relay = ri < 0 ? '' : '&relay=' + encodeURIComponent(process.argv[ri + 1]);
const errors = [];
const open = () =>
  puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1280, height: 800 },
    args: [
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  });
async function enter(browser, mp) {
  const page = await browser.newPage();
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await page.goto(base + '?manual&seed=12345&mp=' + mp + relay);
  await page.waitForSelector('#roomInfo .code');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  await page.evaluate(async () => {
    const { netFrame } = await import('/src/net/replication.js');
    const { asPlayer, player, state, slots, localSlot: me } = await import('/src/core/state.js');
    const {
      archiveDoor: door,
      archiveHall: room,
      archiveSeals: seals,
      archivePoint: pt,
      archiveWall,
      inArchive: inside,
    } = await import('/src/world/archive.js');
    const { archive: a, archiveFight: f, sheltered } = await import('/src/encounters/archive.js');
    const { dungeonTeleport } = await import('/src/encounters/dungeon.js');
    const { enemies } = await import('/src/world/map.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { hurtPlayer } = await import('/src/player/damage.js');
    const { respawnPlayer } = await import('/src/player/death.js');
    const boss = () => enemies.find((e) => e.kind === 'orryx' && e.hp > 0);
    const eye = () => a.marks.find((m) => m.type === 'eye');
    const remote = () => slots.find((s) => s.remote);
    const kill = () => {
      const b = boss();
      b.hp = 0;
      defeatEnemy(b);
    };
    const warp = (s, at) => asPlayer(s, () => dungeonTeleport(at.x, at.y));
    const near = (at) => Math.hypot(player.x - at.x, player.y - at.y) < 96;
    const hasAward = (s) =>
      s.progress.bosses.includes('orryx') &&
      s.progress.titles?.includes('Keeper of the Last Hour') &&
      (s.progress.unclaimed || []).filter(({item:i}) => i?.name === 'The Thirteenth Hour' && i.equipSlot === 'trinket' && i.rarity === 'Legendary').length === 1;
    const snapshot = () => ({
      mode: a.mode,
      phase: a.phase,
      seals: a.seals,
      party: a.partySize,
      marks: a.marks.map((m) => m.type),
      hint: f.hint(),
      text: a.text,
      here: [player.x, player.y],
      dead: state.dead,
      hp: player.hp,
      learned: me.progress.archiveOpened,
      boss: boss()?.phase,
      award: hasAward(me),
    });
    window.A = {
      player,
      state,
      slots,
      me,
      a,
      f,
      door,
      room,
      seals,
      pt,
      inside,
      near,
      archiveWall,
      boss,
      eye,
      remote,
      kill,
      warp,
      sheltered,
      hurtPlayer,
      respawnPlayer,
      hasAward,
      snapshot,
    };
    setInterval(() => {
      __riftboundDebug.step(0.03);
      netFrame(0.03);
    }, 28);
  });
  await page.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  return page;
}
const h = await open(),
  g = await open();
let host, guest;
try {
  host = await enter(h, 'new');
  guest = await enter(g, await host.$eval('#roomInfo .code', (el) => el.textContent));
  const both = (fn) => Promise.all([host, guest].map((p) => p.waitForFunction(fn)));
  const read = (p) => p.keyboard.press('e');
  const atDoor = async () => {
    await both(() => A.near(A.door) && A.f.hint().includes('ARCHIVE'));
    await read(host);
    await host.waitForFunction(() => A.inside(A.player) && A.a.mode === 'ready');
    await read(guest);
    await both(() => A.inside(A.player) && A.a.mode === 'ready');
  };
  const summon = async () => {
    await host.evaluate(() => A.warp(A.remote(), A.room));
    await guest.waitForFunction(() => A.f.hint().includes('SUMMON'));
    await read(guest);
    await both(() => A.a.mode === 'fight' && A.a.phase === 1 && A.a.partySize === 2 && A.boss()?.phase === 1);
    const fingerprint = () => [A.boss().max, A.boss().name, A.f.bar().title, A.archiveWall(A.room.x, A.room.y + 810, 14)];
    const data = await host.evaluate(fingerprint);
    assert.deepEqual(await guest.evaluate(fingerprint), data);
    assert(data[0] > 18500 && data[1].includes('Orryx') && data[2].includes('SCRIBE') && data[3]);
  };
  const turn = async (n) => {
    await host.evaluate(() => A.kill());
    await both(() => A.a.mode === 'fight' && A.boss()?.phase === A.a.phase && A.a.cast === 'eye' && !!A.eye());
    assert.equal(await guest.evaluate(() => A.a.phase), n);
  };
  await host.waitForFunction(() => A.remote()?.avatar.classId === 'ranger');
  await host.evaluate(() => {
    for (const s of A.slots) A.warp(s, A.door);
  });
  await atDoor();
  await host.evaluate(() => {
    A.warp(A.me, A.seals[0]);
    A.warp(A.remote(), A.seals[1]);
  });
  await guest.waitForFunction(() => A.f.hint().includes('LAST HOUR'));
  await read(host);
  await guest.waitForFunction(() => A.a.seals === 1);
  await read(guest);
  await both(() => A.a.seals === 3 && A.me.progress.archiveOpened);
  await summon();
  await turn(2);
  await host.evaluate(() => A.warp(A.me, A.pt(820, -358)));
  await host.waitForFunction(() => A.sheltered(A.eye(), A.player));
  assert.equal(await guest.evaluate(() => A.sheltered(A.eye(), A.player)), false);
  await guest.evaluate(() => __riftboundDebug.render());
  await guest.waitForFunction(() => A.state.dead && A.state.downed);
  assert.equal(
    await host.evaluate(
      () =>
        A.remote().sim.dead &&
        !A.state.dead &&
        A.player.hp === A.player.max &&
        A.remote().lastHits.at(-1).name === 'THE OPEN EYE',
    ),
    true,
  );
  // Complete a wipe and run the normal team respawn. Seals survive, boss and pending hits do not.
  await host.evaluate(() => A.hurtPlayer(A.player.max * 10, 0.4, 0, 'Wipe'));
  await both(() => A.a.mode === 'empty' && !A.a.marks.length && !A.boss());
  await host.evaluate(() => A.respawnPlayer());
  await both(() => !A.state.dead && A.near(A.door) && A.me.progress.archiveOpened && !A.me.progress.bosses.includes('orryx'));
  await atDoor();
  await both(() => A.a.seals === 3);
  await summon();
  await turn(2);
  await host.evaluate(() => {
    A.warp(A.me, A.pt(820, -358));
    A.warp(A.remote(), A.pt(-820, -358));
  });
  await both(() => A.eye() && A.sheltered(A.eye(), A.player));
  await both(() => !A.eye());
  assert.equal(await host.evaluate(() => A.slots.every((s) => !s.sim.dead && s.avatar.hp === s.avatar.max)), true);
  await turn(3);
  const gold = await host.evaluate(() => A.slots.map((s) => s.lootState.coins));
  await host.evaluate(() => A.kill());
  await both(() => A.a.mode === 'cleared' && !A.boss() && !A.a.marks.length && A.hasAward(A.me));
  assert.deepEqual(
    await host.evaluate(() => A.slots.map((s) => s.lootState.coins)),
    gold.map((n) => n + 160),
  );
  await host.evaluate(() => {
    for (const s of A.slots) A.warp(s, A.room);
  });
  await both(() => A.f.hint().includes('LEAVE'));
  await read(guest);
  await guest.waitForFunction(() => A.near(A.door));
  await read(host);
  await both(() => A.near(A.door) && A.a.mode === 'empty' && A.hasAward(A.me));
  assert.deepEqual(errors, []);
  console.log(
    'Hollow Archive two-peer entry, shared seals, guest summon, three chapters, pillar cover, lethal eye, reset, rewards and return passed.',
  );
} catch (e) {
  for (const p of [host, guest]) if (p) console.error(await p.evaluate(() => window.A?.snapshot()).catch(() => null));
  throw e;
} finally {
  await g.close();
  await h.close();
}
