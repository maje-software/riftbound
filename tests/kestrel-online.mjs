// Two browsers share the repairs and the cage. A late visitor keeps a personal resonator and anvil reward.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

async function setup(page) {
  await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { queueAction } = await import('/src/core/actions.js');
    const { chime } = await import('/src/encounters/chime.js');
    const { tower, forge, landing, kestrel, resonators } = await import('/src/world/kestrel.js');
    const { stores, deposit } = await import('/src/world/earthworks.js');
    const { enemies } = await import('/src/world/map.js');
    const { protect } = await import('/src/player/damage.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { dealSpellDamage, defeatEnemy } = await import('/src/player/combat.js');
    const { readSlot } = await import('/src/save/archive.js');
    const { readHero } = await import('/src/save/hero.js');
    const { closeDialogue, dialogueFrame, talking } = await import('/src/ui/dialogue.js');
    const { kestrelWeapon } = await import('/src/items/kestrel.js');
    const bird = () => enemies.find((o) => o.kind === 'hollowChime' && o.hp > 0);
    const bow = kestrelWeapon('ranger').name;
    const earned = (s = S.localSlot) => {
      const r = s.progress.ringer;
      return {
        lift: r.lift,
        weapon: r.weapon,
        wins: r.wins,
        left: resonators(r),
        bows: s.bag.filter((it) => it.name === bow).length,
      };
    };
    const drive = (s) =>
      S.asPlayer(s, () => {
        teleportTo(tower.x + (s.remote ? 18 : -18), tower.y + 12);
        protect(180);
      });
    const finish = () => {
      // The encounter suite plays the patterns. Stage only the finishing blow through combat here.
      const boss = bird();
      if (!boss || !dealSpellDamage(boss, boss.max * 10, 0)) throw Error('The active boss did not take damage');
      defeatEnemy(boss);
    };
    const at = (p) => Math.hypot(S.player.x - p.x, S.player.y - p.y) < 45;
    const stock = () => [stores.wood, stores.stone, stores.iron];
    window.bell = {
      S,
      queueAction,
      chime,
      kestrel,
      tower,
      forge,
      landing,
      deposit,
      bird,
      earned,
      drive,
      finish,
      at,
      stock,
      readHero,
      readSlot,
      closeDialogue,
      talking,
    };
    // Manual stepping runs simulation and networking. Advance the same dialogue dismissal clock as the visual loop.
    setInterval(() => dialogueFrame(performance.now()), 30);
  });
}
const pair = await openPair({ classes: ['warrior', 'ranger'], setup, query: '&seed=12345&lag=25&jitter=8', driven: 25 });
const { host, errors } = pair;
let { guest } = pair;
const both = (fn) => Promise.all([host, guest].map(fn));
const option = (id) => '#dialogue [data-op="kestrel"][data-quest="' + id + '"]';
const visible = { visible: true, timeout: 12000 };
const press = (p) => p.keyboard.press('e');
const close = (p) => p.evaluate(() => bell.closeDialogue());
const stock = (p) => p.evaluate(() => bell.stock());
const party = () => host.evaluate(() => bell.S.slots.map((s) => bell.earned(s)));
async function choose(page, id) {
  await page.waitForSelector(option(id), visible);
  await page.click(option(id));
}
async function settle(page) {
  await page.waitForFunction(() => !bell.talking() && !bell.S.state.talentsPaused);
}
async function race(id) {
  await both(press);
  await both((p) => p.waitForSelector(option(id), visible));
  // Guarantee that neither answer has been applied when its competitor arrives on the host.
  await host.evaluate(() => (window.pauseStep = true));
  try {
    await guest.click(option(id));
    await host.waitForFunction((id) => bell.S.slots[1].actions.some((a) => a.type === 'kestrel' && a.id === id), {}, id);
    // The host cannot accept a choice until its menu closes. A race still appears to succeed
    // if jitter reverses these packets, because the host can pay for the repair alone.
    assert.deepEqual(await host.evaluate(() => bell.S.slots[1].actions.slice(-2).map((a) => [a.type, a.open ?? a.id])), [
      ['menuPause', false],
      ['kestrel', id],
    ]);
    await host.click(option(id));
    await host.waitForFunction((id) => bell.S.localSlot.actions.some((a) => a.type === 'kestrel' && a.id === id), {}, id);
  } finally {
    await host.evaluate(() => (window.pauseStep = false));
  }
}
async function ladder(page, target) {
  await press(page);
  await choose(page, 'ladder');
  await page.waitForFunction((place) => bell.at(bell[place]), {}, target);
  await settle(page);
}
async function ride(target) {
  const tp = await guest.evaluate(() => bell.S.player.tp);
  await press(guest);
  await choose(guest, 'ride');
  await guest.waitForFunction(() => bell.S.player.cable && bell.S.player.cableRise > 18);
  await guest.waitForFunction(
    (target, tp) => bell.at(bell[target]) && !bell.S.player.cable && bell.S.player.tp === tp + 2,
    {},
    target,
    tp,
  );
  assert.ok(
    await host.evaluate((target) => {
      const s = bell.S.slots[1],
        p = bell[target];
      return bell.at(bell.tower) && !s.avatar.cable && !s.avatar.fallT && Math.hypot(s.avatar.x - p.x, s.avatar.y - p.y) < 45;
    }, target),
  );
  await settle(guest);
}
try {
  await guest.waitForFunction(() => bell.S.player.originLocked);
  const former = await host.evaluate(() => {
    bell.deposit({ wood: 8, iron: 3, stone: 9 });
    bell.S.slots.forEach(bell.drive);
    return bell.S.slots[1].visitor;
  });
  await guest.waitForFunction(() => bell.at(bell.tower) && bell.stock()[0] >= 8);
  const [wood, stone, iron] = await stock(host);
  await race('repair');
  await guest.waitForFunction(() => bell.kestrel.bell);
  assert.deepEqual(await both(stock), Array(2).fill([wood - 3, stone, iron]));
  await both(close);
  await both(settle);
  await both((p) => ladder(p, 'forge'));
  await race('repair');
  await guest.waitForFunction(() => bell.kestrel.forge);
  const paid = [wood - 3, stone - 4, iron - 1];
  assert.deepEqual(await both(stock), Array(2).fill(paid));
  await both(close);
  await both(settle);
  await both((p) => ladder(p, 'tower'));

  // A fresh profile, not the departing visitor's reconnect seat, joins after the host rang the bell.
  const fresh = await guest.browser().createBrowserContext();
  await guest.close();
  await host.waitForFunction(() => bell.S.slots.length === 1);
  await host.evaluate(() => bell.drive(bell.S.localSlot));
  await press(host);
  await choose(host, 'ring');
  await host.waitForFunction(() => bell.chime.active && bell.bird());
  guest = await pair.enter(pair.code, 'ranger', fresh);
  await guest.waitForFunction(() => bell.S.player.originLocked && bell.kestrel.bell && bell.kestrel.forge && bell.chime.active);
  const visitor = await host.evaluate(() => {
    const s = bell.S.slots[1];
    bell.drive(s);
    return s.visitor;
  });
  assert.ok(visitor && visitor !== former, 'the late join must use a new seat');
  await guest.waitForFunction(() => bell.at(bell.tower) && bell.bird() && bell.chime.marks.length);
  assert.deepEqual(await stock(guest), paid);
  await host.evaluate(() => bell.finish());
  await guest.waitForFunction(
    () => !bell.chime.active && !bell.bird() && !bell.chime.marks.length && bell.S.localSlot.progress.ringer?.wins === 1,
  );
  const reward = { wins: 1, weapon: false, lift: false, left: 1, bows: 0 };
  assert.deepEqual(await party(), [reward, reward]);
  await race('lift');
  await guest.waitForFunction(() => bell.kestrel.lift);
  const donor = { ...reward, lift: true, left: 0 };
  assert.deepEqual(await party(), [donor, reward], 'only one player should pay for the shared lift');
  assert.deepEqual(await guest.evaluate(() => bell.earned()), reward);
  assert.ok(
    await host.evaluate(() => {
      const save = bell.readSlot();
      return save.kestrel.lift && save.progress.ringer.lift;
    }),
    'the permanent cable and donation must save together',
  );
  await both(settle);

  // Old anvil inputs sent from the wrong floor must not spend the visitor's resonator.
  await guest.evaluate(() => {
    for (const id of ['temper', 'tip', 'heel', 'tip']) {
      bell.queueAction({ type: 'kestrel', npc: 'kestrel-forge', id });
    }
  });
  await ride('landing');
  assert.deepEqual(await party(), [donor, reward]);
  await ride('tower');
  await ladder(guest, 'forge');
  await press(guest);
  // The anvil offers the same two buttons after each stroke. Wait for each host reply.
  for (const id of ['temper', 'tip', 'heel', 'tip']) {
    const button = await guest.waitForSelector(option(id), visible);
    await button.click();
    assert.ok(await button.evaluate((old) => old.disabled), 'old strokes should be disabled while awaiting the host');
    await guest.waitForFunction((old) => !old.isConnected, {}, button);
    await button.dispose();
  }
  await guest.waitForFunction(() => bell.earned().weapon && bell.earned().bows === 1);
  const smith = { ...reward, weapon: true, left: 0, bows: 1 };
  assert.deepEqual(await party(), [donor, smith]);
  const key = await host.evaluate(() => {
    const s = bell.S.slots[1];
    return 'riftbound.visitor.v1.' + s.visitor + '.' + s.heroId;
  });
  await guest.close();
  await host.waitForFunction(() => bell.S.slots.length === 1);
  assert.deepEqual(
    await host.evaluate((key) => {
      const saved = bell.readHero(localStorage.getItem(key));
      if (!saved || Object.hasOwn(saved, 'kestrel')) throw Error('Visitor lost or carrying world state');
      return bell.earned(saved);
    }, key),
    smith,
  );
  guest = await pair.enter(pair.code, undefined, fresh);
  await guest.waitForFunction(() => bell.S.player.originLocked && bell.kestrel.lift && bell.S.localSlot.progress.ringer?.weapon);
  assert.deepEqual(await guest.evaluate(() => bell.earned()), smith);
  assert.deepEqual(await party(), [donor, smith]);
  assert.deepEqual(errors, []);
  console.log('Kestrel Bell co-op repairs, mid-fight arrival, hazards, personal loot, lift, forging and visitor restore passed.');
} finally {
  await pair.close();
}
