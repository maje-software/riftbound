// Concurrent starts, a guest interrupt and a fresh visitor to an active Scribe fight. Only the host stages damage.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
async function setup(page) {
  page.setDefaultTimeout(16500);
  await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { dispatch, dispatchFight: f } = await import('/src/encounters/dispatch.js');
    const { roadMarks } = await import('/src/encounters/dispatchMarks.js');
    const { dispatchSites } = await import('/src/world/dispatchSites.js');
    const { enemies } = await import('/src/world/map.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { worldTreasures } = await import('/src/items/worldTreasures.js');
    const { dealSpellDamage, defeatEnemy } = await import('/src/player/combat.js');
    const { protect } = await import('/src/player/damage.js');
    const { changeLevel } = await import('/src/player/progress.js');
    const { interactHint } = await import('/src/player/interact.js');
    const summons = () => enemies.filter((e) => e.hp > 0 && f.owns(e));
    const stage = (id, s = S.localSlot) =>
      S.asPlayer(s, () => {
        const o = dispatchSites[id];
        teleportTo(o.x + (s.remote ? 15 : -15), o.y + 58);
        changeLevel(o.level);
        protect(600);
      });
    const has = (id, s = S.localSlot) =>
      s.progress.bosses.includes(id) && s.bag.filter((it) => it.name === worldTreasures[id].item.name).length === 1;
    const finish = () => {
      const [e] = summons();
      if (!e || !dealSpellDamage(e, e.max * 12, 0)) throw Error('failed hit');
      defeatEnemy(e);
      f.kill(e);
    };
    window.road = { S, f, dispatch, roadMarks, summons, stage, has, finish, dispatchSites, interactHint, protect, teleportTo };
  });
}
const pair = await openPair({ classes: ['warrior', 'ranger'], setup, query: '&seed=12345&lag=25&jitter=8', driven: 25 });
let { host, guest } = pair;
const both = (fn) => Promise.all([host, guest].map(fn));
const press = (p) => p.keyboard.press('e');
const waitBoss = (id) =>
  both((p) =>
    p.waitForFunction(
      (id) => road.dispatch.id === id && road.summons().length === 1 && road.roadMarks.length > 0 && road.f.bar(),
      {},
      id,
    ),
  );
const waitPay = async (id) => {
  await host.evaluate(() => road.finish());
  await both((p) =>
    p.waitForFunction((id) => road.has(id) && !road.dispatch.id && !road.roadMarks.length && !road.summons().length, {}, id),
  );
};
try {
  await host.evaluate(() => road.S.slots.forEach((s) => road.stage('spool', s)));
  await both((p) => p.waitForFunction(() => road.interactHint().includes('winch')));
  await both(press);
  await waitBoss('spool');
  await host.evaluate(() => {
    const h = road.roadMarks.find((m) => m.kind === 'hook');
    road.S.asPlayer(road.S.slots[1], () => road.teleportTo(h.x2, h.y2));
  });
  await both((p) => p.waitForFunction(() => road.summons()[0]?.move === 'stagger' && !road.roadMarks.length));
  await waitPay('spool');
  await host.evaluate(() => road.S.slots.forEach((s) => road.stage('shutter', s)));
  await guest.waitForFunction(() => road.interactHint().includes('shutter'));
  await press(guest);
  await waitBoss('shutter');
  await waitPay('shutter');
  const fresh = await guest.browser().createBrowserContext();
  await guest.close();
  await host.waitForFunction(() => road.S.slots.length === 1);
  await host.evaluate(() => road.stage('inkwake'));
  await press(host);
  await host.waitForFunction(() => road.dispatch.id === 'inkwake' && road.roadMarks.length > 0);
  guest = await pair.enter(pair.code, 'mage', fresh);
  await guest.waitForFunction(() => road.S.player.originLocked && road.dispatch.id === 'inkwake');
  await host.evaluate(() => road.stage('inkwake', road.S.slots[1]));
  await waitBoss('inkwake');
  await waitPay('inkwake');
  assert.deepEqual(pair.errors, []);
  console.log('Road hunts online passed');
} finally {
  await pair.close();
}
