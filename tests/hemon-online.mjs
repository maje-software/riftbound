// A guest calls the King, both players break the pact and claim individual thrones.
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

    const { citadel } = await import('/src/world/citadel.js');
    const { ascent, hallAt, court: r, crown: c, atCourt, ruby, bridgeEnd } = await import('/src/world/bloodCourt.js');
    const { hemonFight: f } = await import('/src/encounters/hemon.js');
    const { dungeonTeleport } = await import('/src/encounters/dungeon.js');
    const { enemies } = await import('/src/world/map.js');
    const { hurtPlayer } = await import('/src/player/damage.js');
    const { respawnPlayer } = await import('/src/player/death.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const boss = (kind) => enemies.find((e) => e.hp > 0 && e.kind === kind);
    const kill = (kind) => {
      const e = boss(kind);
      e.hp = 0;
      defeatEnemy(e);
    };
    const warp = (s, at) => asPlayer(s, () => dungeonTeleport(at.x, at.y));
    window.A = {
      player,
      hurtPlayer,
      respawnPlayer,
      state,
      slots,
      me,
      citadel,
      c,
      r,
      f,
      ruby,
      atCourt,
      ascent,
      hallAt,
      boss,
      kill,
      warp,
      bridgeEnd,
      snapshot: () => [player.x, player.y, c.mode, c.phase, me.progress.bosses, f.hint(), c.marks.map((m) => m.type)],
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

  await host.waitForFunction(() => A.slots.length === 2 && A.slots.find((s) => s.remote)?.avatar.classId === 'ranger');
  // The guest prepares for the climb at the forge. A rejected non-ranged
  // request must not spend gold or disturb the next authorised recipe.
  await host.evaluate(async () => {
    const { waypoints } = await import('/src/world/waypoints.js');
    const ally = A.slots.find((s) => s.remote);
    const home = waypoints[0];
    if (!ally.progress.waypoints.includes(home.id)) ally.progress.waypoints.push(home.id);
    A.warp(ally, home);
    const { asPlayer } = await import('/src/core/state.js');
    const { grantCurrency } = await import('/src/items/loot.js');
    asPlayer(ally, () => grantCurrency('coin', 100 - ally.lootState.coins));
  });
  await guest.waitForFunction(() => A.me.lootState.coins === 100 && A.player.classId === 'ranger');
  await guest.evaluate(() => {
    for (const id of ['axe', 'gun']) __riftboundDebug.act({ type: 'frontAction', op: 'weapon', id });
  });
  await guest.waitForFunction(() => A.me.bag.some((it) => it.weapon === 'gun'));
  await guest.evaluate(() => __riftboundDebug.act({ type: 'equip', index: A.me.bag.findIndex((it) => it.weapon === 'gun') }));
  await guest.waitForFunction(() => A.me.gear.mainhand.weapon === 'gun' && A.player.look.mainhand.weapon === 'gun');
  assert.equal(await guest.evaluate(() => A.me.lootState.coins), 72);
  assert.equal(await host.evaluate(() => A.slots.find((s) => s.remote).gear.mainhand.weapon), 'gun');

  await host.evaluate(() => {
    for (const s of A.slots) {
      s.progress.blackwake = true;
      A.warp(s, A.citadel);
    }
  });
  let first = true;
  const summon = async () => {
    await both(() => A.f.hint().includes('ENTER THE BLOOD COURT'));
    await read(host);
    await read(guest);
    if (first)
      for (let i = 0; i < 3; i++) {
        await Promise.all(
          [host, guest].map((p) =>
            p.waitForFunction((i) => A.hallAt(A.player)?.index === i && A.c.mode === 'ascent' && A.boss('scarHound'), {}, i),
          ),
        );
        await host.evaluate(() => {
          for (const s of A.slots) A.warp(s, A.ascent[A.c.floor]);
        });
        await both(() => A.c.alert && A.c.marks.length > 0);
        await host.evaluate(() => {
          for (const k of ['oathblade', 'scarHound', 'redCantor', 'bellWarden']) while (A.boss(k)) A.kill(k);
          A.warp(
            A.slots.find((s) => s.remote),
            A.ascent[A.c.floor].stairs,
          );
        });
        await guest.waitForFunction(() => A.f.hint().includes('ASCEND'));
        await read(guest);
      }
    first = false;
    await both(() => A.atCourt(A.player) && A.c.mode === 'ready');
    await host.evaluate(() => {
      for (const s of A.slots) A.warp(s, A.r);
    });
    await both(() => A.f.hint().includes('CHALICE'));
    await read(guest);
    await both(() => A.c.mode === 'fight' && A.c.phase === 1 && A.boss('hemon'));
  };
  await summon();
  // One real guest runs over the edge. Neither a boss hit nor a revivable knockdown counts.
  await host.evaluate(() =>
    A.warp(
      A.slots.find((s) => s.remote),
      A.ruby(A.r.r - 25, 0),
    ),
  );
  await guest.waitForFunction(() => A.player.x > A.r.x + A.r.r - 40);
  await guest.keyboard.down('d');
  await guest.waitForFunction(() => A.player.fallT > 0);
  await guest.keyboard.up('d');
  await guest.waitForFunction(() => A.state.dead && !A.state.downed && A.player.hp === 0);
  assert(
    await host.evaluate(() => {
      const s = A.slots.find((s) => s.remote);
      return s.sim.dead && !s.sim.downed && !A.state.dead && s.lastHits.at(-1)?.name === 'Fell into the abyss';
    }),
  );
  await host.evaluate(() => A.hurtPlayer(A.player.max * 10, 0.4, 0, 'Wipe'));
  await both(() => A.state.dead);
  await host.evaluate(() => A.respawnPlayer());
  await both(() => !A.state.dead && !A.atCourt(A.player));
  await summon();
  const hp = await host.evaluate(() => A.boss('hemon').hp);
  assert(hp > 50000);
  assert.equal(hp, await guest.evaluate(() => A.boss('hemon').hp));
  await both(() => A.c.marks.some((m) => m.type === 'draw'));
  await host.evaluate(() => A.kill('hemon'));
  await both(() => A.c.phase === 2 && A.boss('redMarshal'));
  await host.evaluate(() => {
    A.kill('redMarshal');
    A.kill('hemon');
  });
  await both(() => A.c.phase === 3 && A.boss('heartAbbess') && A.boss('redMarshal'));
  await host.evaluate(() => {
    A.kill('heartAbbess');
    A.kill('redMarshal');
    A.kill('hemon');
  });
  await both(
    () =>
      A.c.mode === 'coronation' &&
      A.me.progress.bosses.includes('hemon') &&
      A.me.progress.unclaimed?.some((d) => d.item?.name === 'The Vein of Office'),
  );
  await both(() => A.c.mode === 'ready');
  await host.evaluate(() => {
    for (const s of A.slots) A.warp(s, A.bridgeEnd);
  });
  await both(() => A.f.hint().includes('RETURN TO BLACKWAKE'));
  await read(guest);
  await read(host);
  await both(() => !A.atCourt(A.player));
  await guest.keyboard.press('Home');
  await guest.waitForFunction(() => A.atCourt(A.player));
  assert(await host.evaluate(() => A.atCourt(A.slots.find((s) => s.remote).avatar)));
  assert.deepEqual(errors, []);
  console.log('Guest summon, replicated warnings, three hearts, both guards, personal rewards and guest recall passed');
} catch (e) {
  for (const p of [host, guest]) if (p) console.error(await p.evaluate(() => window.A?.snapshot()).catch(() => null));
  throw e;
} finally {
  await g.close();
  await h.close();
}
