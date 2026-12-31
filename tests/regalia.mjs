// Forge prices, gates, all 18 build bonuses and awakened casts on six independent classes.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual&seed=12345');
  await page.waitForSelector('[data-class=ranger]');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  const step = () =>
    page.evaluate(() => {
      __riftboundDebug.step(1 / 60, 2);
      __riftboundDebug.render();
    });
  await step();
  await page.evaluate(() => {
    __riftboundDebug.peek().slots[0].lootState.coins = 200;
  });
  await page.keyboard.press('f');
  await step();
  await page.waitForSelector('[data-shelf=order]', { visible: true, timeout: 5000 });
  await page.click('[data-op=order][data-id=hands]');
  await step();
  assert.ok(await page.evaluate(() => __riftboundDebug.peek().bag.some((i) => i.order === 'ranger')));
  for (const shelf of ['weapon', 'legacy', 'craft', 'enchant', 'salvage', 'order']) {
    await page.click('[data-shelf=' + shelf + ']');
    await step();
    const content = await page.$eval('.forgeBook', (e) => e.textContent);
    assert.ok(content.length > 100 && !/undefined|NaN/.test(content), shelf);
  }
  await page.keyboard.press('Escape');
  await step();
  const summary = await page.evaluate(async () => {
    const load = (s) => import('/src/' + s + '.js'),
      C = await load('core/state'),
      G = await load('player/progress'),
      O = await load('player/origins'),
      R = await load('items/regalia'),
      T = await load('player/talents'),
      M = await load('items/gear'),
      F = await load('items/forge'),
      A = await load('player/armory'),
      V = await load('items/vendors'),
      { ROSTER } = await load('enemies/roster'),
      D = await load('player/movement'),
      J = await load('items/tonics');
    const a = C.player,
      p = G.progress(),
      inv = C.bag,
      purse = C.lootState,
      equip = C.gear;
    const check = (b, t) => {
      if (!b) throw Error(t);
    };
    const buy = (op, id) => F.frontAction({ op, id });
    const start = purse.coins;
    buy('order', 'hands');
    buy('order', 'chest');
    buy('order', 'head');
    buy('order', 'out-of-bounds');
    check(start === 182 && purse.coins === start, 'missing price or invalid recipe');
    check(V.VENDORS.maw.wares[0].can(), 'locked Unburnt');
    check(V.VENDORS.hunter.wares[4].can(), 'locked guild');
    const gloves = inv.findIndex((it) => it.order === 'ranger');
    a.classId = 'warrior';
    M.equipRelic(gloves);
    check(!equip.hands, 'class restriction');
    p.bosses.push('warren', 'belfry');
    (p.story ??= { done: {} }).done.secondmoon = 1;
    let sets = 0,
      trees = 0;
    for (const id of Object.keys(O.CLASS_DEFS)) {
      a.originLocked = false;
      O.chooseOrigin(id, 'human', true);
      a.level = 9;
      a.talentRanks = {};
      purse.coins = 10000;
      for (const slot of R.patternSlots) {
        if (!F.hasPattern(slot)) buy('order', slot);
        const index = inv.findIndex((it) => it.order === id && it.equipSlot === slot);
        check(index >= 0, id + ' ' + slot + ' acquisition');
        const predicted = G.statTotals(inv[index]);
        M.equipRelic(index);
        const actual = G.statTotals();
        for (const key in actual) check(predicted[key] === actual[key], id + ' ' + slot + ' preview ' + key);
      }
      check(R.pieceCount(equip, id) === 4, 'piece count');
      const empty = G.statTotals();
      for (const tr of T.myTrees()) {
        const skill = tr.talents.find((x) => x.tier === 0);
        a.talentRanks = { [skill.id]: 1 };
        T.applyTalents();
        const now = G.statTotals();
        const bonus = R.attunements[tr.id];
        check(T.specOf()?.id === tr.id && bonus, id + ' ' + tr.id + ' affinity');
        for (const [key, b] of Object.entries(bonus))
          check(now[key] >= empty[key] + b - 0.01, id + ' ' + tr.id + ' missing ' + key);
        trees++;
      }
      a.sigReady = C.state.time + 13;
      for (let j = 0; j < 4; j++) A.primaryEcho();
      check(Math.abs(a.sigReady - C.state.time - 11) < 1e-4, '4pc echo');
      const weapon = R.orders[id].weapon;
      buy('masterwork', weapon);
      M.equipRelic(inv.findIndex((it) => it.name === R.awakenings[weapon][0]));
      const w = equip.mainhand;
      check(w.stats[w.primary] === 7, id + ' masterwork affinity');
      p.bosses = p.bosses.filter((k) => !['pearlVault', 'nhal'].includes(k));
      const g = purse.coins;
      buy('awaken', w.id);
      check(!w.awakened && purse.coins === g, 'awakening premature');
      p.bosses.push('pearlVault', 'nhal');
      buy('awaken', w.id);
      buy('awaken', w.id);
      check(w.awakened && purse.coins === g - 320, 'awakening price');
      a.energy = 1;
      a.hp = a.max * 0.5;
      a.barrier = 0;
      const proj = C.projectiles.length,
        minions = C.minions.length;
      for (let j = 0; j < 5; j++) A.primaryEcho();
      check(
        {
          bow: C.projectiles.length === proj + 3,
          staff: a.energy === 7,
          axe: a.barrier > 0,
          knives: C.projectiles.length === proj + 3,
          skull: C.minions.length === minions + 1,
          chalice: a.hp > a.max * 0.5,
        }[weapon],
        id + ' awakening effect',
      );
      sets++;
    }
    const ready = C.state.time + 10;
    a.ultReady = a.artReady = a.sigReady = ready;
    J.giveTonic('swift');
    J.drink(inv.findIndex((i) => i.tonic === 'swift'));
    const gain = G.statTotals().haste / 100;
    D.tickPlayerTimers(0.2);
    check(gain > 0 && [a.ultReady, a.artReady, a.sigReady].every((x) => Math.abs(x - ready + 0.2 * gain) < 0.0001), 'haste');
    for (let lvl = 2; lvl <= 60; lvl++) check(G.xpToNext(lvl) > G.xpToNext(lvl - 1), 'xp curve');
    const late = { kind: 'elite', type: Object.keys(ROSTER).find((t) => ROSTER[t].level >= 40) };
    check(G.huntXp(late, 20, 10) === 20 && G.huntXp(late, 20, 55) === 40 && G.huntXp(late, 20, 90) === 40, 'late XP pacing');
    check(G.huntXp({ kind: 'elite', type: 'glassmoth' }, 6, 55) === 6 && G.huntXp({ kind: 'cow' }, 2, 55) === 2, 'starter XP');
    a.energy = 10;
    J.giveTonic('apple');
    J.giveTonic('apple');
    const snack = inv.findIndex((i) => i.tonic === 'apple');
    J.drink(snack);
    J.drink(snack);
    check(a.energy === 35 && inv[snack]?.qty === 1, 'apple cooldown');
    return { sets, trees };
  });
  assert.deepEqual(summary, { sets: 6, trees: 18 });
  // The shared chest can bring in a second player's relic with the same serial.
  // A double click on the second row must leave both its neighbours in the bag.
  const coins = await page.evaluate(async () => {
    const { bag, lootState } = await import('/src/core/state.js');
    const ring = { id: 'shadow_relic_20000', name: 'Thorn Band', rarity: 'Common', equipSlot: 'ring' };
    for (const attack of [7, 4, 4]) bag.push({ ...ring, stats: { attack } });
    return lootState.coins;
  });
  await page.keyboard.press('f');
  await step();
  await page.click('[data-shelf=salvage]');
  await step();
  await page.$$eval('[data-op=salvage][data-id=shadow_relic_20000]', (rows) => {
    rows[1].click();
    rows[1].click();
  });
  await step();
  const sold = await page.evaluate(async () => {
    const { bag, lootState } = await import('/src/core/state.js');
    return { coins: lootState.coins, attacks: bag.filter((it) => it.id === 'shadow_relic_20000').map((it) => it.stats.attack) };
  });
  assert.deepEqual(sold, { coins: coins + 2, attacks: [7, 4] });
  assert.deepEqual(errors, []);
  console.log('Class sets, all 18 specialisations, weapon awakenings, haste, vendor gates and forge tabs passed.');
} finally {
  await browser.close();
}
