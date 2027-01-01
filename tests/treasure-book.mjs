// A real Sami kill with the hero one attempt from the guarantee. Search, restore, collect, store and recover it.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture } from './browser.mjs';
const errors = [];
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 800 } });
try {
  const page = await openGame(browser, { classId: 'ranger', raceId: 'human', errors });
  const pic = (name) => takePicture(page, 'treasure-' + name);
  await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const S = await import('/src/core/state.js');
    const { player, localSlot, bag, state, pickups } = S;
    const { heroData, restoreHero, readHero } = await import('/src/save/hero.js');
    const { BAG_LIMIT } = await import('/src/core/validation.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { guideAction } = await import('/src/player/firstFlight.js');
    const { enemies } = await import('/src/world/map.js');
    const { strike } = await import('/src/player/strike.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { fieldLoot, returnPrizes, takeNearby } = await import('/src/items/field.js');
    const { awardTreasure } = await import('/src/items/gear.js');
    const { treasures } = await import('/src/items/treasures.js');
    const { canSalvage } = await import('/src/items/forge.js');
    const { itemCard } = await import('/src/ui/itemCards.js');
    const { fieldSource } = await import('/src/items/fieldTreasures.js');
    const { fightOf } = await import('/src/encounters/fights.js');
    const check = (ok, name) => {
      if (!ok) throw Error(name);
    };
    guideAction({ op: 'hide' });
    D.step(1 / 60, 4);
    const unlabelled = new Set();
    for (const foe of enemies) {
      if (foe.friend || foe.practice || foe.bellNote != null || foe.blackwakeGuard || foe.kind === 'dogmonkey' || fightOf(foe))
        continue;
      if (!fieldSource({ ...foe, hp: 0 })) unlabelled.add(foe.kind);
    }
    check(!unlabelled.size, 'unclassified field enemies · ' + [...unlabelled].join(', '));
    check(
      enemies.some((e) => e.kind === 'covenantGuard'),
      'gate wardens missing',
    );
    const { x, y } = player;
    const legacy = JSON.parse(JSON.stringify(heroData()));
    delete legacy.progress.treasure;
    delete legacy.progress.hunts;
    check(readHero(JSON.stringify(legacy)), 'old hero refused');
    const p = localSlot.progress;
    p.hunts = { seed: 12345, counts: {}, found: {} };
    p.treasure = { sami: { n: treasures.sami.pity - 1 } };
    const e = enemies.find((e) => e.sami && e.hp > 0);
    check(e, 'missing bandit chief');
    teleportTo(e.x - 46, e.y);
    const total = bag.length;
    for (let i = total; i < BAG_LIMIT; i++) bag.push({ id: 'full-' + i, name: 'Full' });
    const count = pickups.length;
    strike(e, 500000, 0, 'cast');
    defeatEnemy(e);
    check(e.rewarded && p.treasure.sami.won && Object.keys(p.treasure).length === 1, 'chief credit');
    check(
      pickups.slice(count).reduce((s, d) => s + d.gold, 0) === 36 && fieldLoot().some((d) => d.item?.id === 'item_potion_001'),
      'guaranteed supplies',
    );
    const it = fieldLoot().find((d) => d.item?.treasureId === 'sami')?.item;
    check(it?.bound === player.classId && it.stats.agility === 3 && !canSalvage(it), 'attunement');
    check(!takeNearby() && bag.length === BAG_LIMIT, 'full');
    bag.length = total;
    const raw = JSON.stringify(heroData());
    const saved = readHero(raw);
    check(saved?.earnedDrops?.length === 1 && saved.earnedDrops[0].id === it.id, 'permanent pickup');
    for (const bad of [{ n: -1 }, { n: 3, won: 1 }, { n: 1.5 }, { n: 3, extra: true }]) {
      const d = JSON.parse(raw);
      d.progress.treasure.sami = bad;
      check(!readHero(JSON.stringify(d)), 'invalid count accepted');
    }
    const wrong = JSON.parse(raw);
    wrong.progress.treasure.unknown = { n: 3 };
    check(!readHero(JSON.stringify(wrong)), 'unknown table');
    teleportTo(x, y);
    restoreHero(saved);
    returnPrizes(saved.earnedDrops);
    returnPrizes(saved.earnedDrops);
    check(fieldLoot().length === 1 && !awardTreasure('sami'), 'repeated reward');
    state.dead = true;
    check(!takeNearby(), 'dead pickup');
    state.dead = false;
    const before = JSON.stringify(heroData().progress.treasure);
    window.dropTest = { D, S, it, check, heroData, itemCard, before, takeNearby, fieldLoot, awardTreasure };
    D.render();
  });
  const key = async (k) => {
    await page.keyboard.press(k);
    await page.evaluate(() => dropTest.D.step(1 / 60, 2));
  };
  await key('q');
  await page.click('[data-treasure-book]');
  await pic('book');
  await page.click('[data-source="nightKite"]');
  assert.match(await page.$eval('.sourceFocus', (e) => e.innerText), /Mantle of the Night Kite/);
  await pic('kite');
  assert.equal(
    await page.$$eval('[data-source]', (rows) => rows.length),
    await page.evaluate(async () => Object.keys((await import('/src/items/treasures.js')).treasures).length),
  );
  const query = async (word) => {
    await page.focus('#sourceQuery');
    await page.keyboard.down('Control');
    await page.keyboard.press('a');
    await page.keyboard.up('Control');
    await page.keyboard.type(word);
    return page.$eval('.sourceFocus', (el) => el.innerText);
  };
  assert.ok((await query('Starfang')).includes('Demon Core 19.2%, draught 19.2%, 1 gold 57.6%'));
  assert.match(await query('Covenant Wardens'), /Hedgekeeper/);
  assert.match(await query('sami'), /Personal drop/);
  await pic('sami');
  assert.match(await query('Vaelrath'), /cooling scales/);
  assert.match(await page.$eval('.chanceBox', (e) => e.innerText), /unlock the drop/);
  await page.evaluate(async () => {
    const p = dropTest.S.localSlot.progress;
    p.bosses.push('vaelrath');
    p.treasure.vaelrath = { n: 4 };
    const { refreshTreasures } = await import('/src/ui/treasureBook.js');
    refreshTreasures();
  });
  assert.match(await page.$eval('.chanceBox', (e) => e.innerText), /100% next roll/);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'sourceQuery', 'lost search on party update');
  await pic('vaelrath');
  await page.evaluate(() => {
    const p = dropTest.S.localSlot.progress;
    p.bosses.pop();
    delete p.treasure.vaelrath;
  });
  await page.select('#sourceFilter', 'Dungeon');
  assert.equal(await page.$$eval('[data-source]', (rows) => rows.length), 0);
  await page.select('#sourceFilter', 'Raid');
  assert.match(await query('orison'), /ORISON/i);
  await pic('orison');
  await page.setViewport({ width: 390, height: 844 });
  await pic('phone');
  assert.ok(
    await page.evaluate(() =>
      ['.sourceShelf', '.sourceFocus', '#frontPanel .panel', '.sourceChoices'].every((s) => {
        const e = document.querySelector(s);
        return e.scrollWidth <= e.clientWidth + 1;
      }),
    ),
    'mobile overflow',
  );
  await key('Escape');
  await page.setViewport({ width: 1366, height: 800 });
  await page.evaluate(async () => {
    const { S, it, check, heroData, itemCard, before, takeNearby, fieldLoot, awardTreasure } = dropTest;
    const { player, bag } = S;
    check(JSON.stringify(heroData().progress.treasure) === before, 'search rolled');
    check(takeNearby() && !takeNearby() && !fieldLoot().length && bag.at(-1).id === it.id, 'pickup');
    itemCard({ item: bag.at(-1), mode: 'bag' });
    check(document.getElementById('itemHoverTip').innerText.includes('Sami'), 'lost source');
    const { keyAt, change, tile } = await import('/src/world/earthworks.js');
    const { chestAt, saveChests, validChests } = await import('/src/world/coffers.js');
    const { townAction, openStation } = await import('/src/player/settle.js');
    const k = keyAt(player.x, player.y);
    change(k, { prop: 'coffer' });
    openStation(tile(k));
    const box = chestAt(k);
    check(box, 'shared chest');
    const a = { k, prop: 'coffer', version: box.version, op: 'store', id: it.id, name: it.name, index: bag.length - 1, qty: 1 };
    townAction(a, () => false);
    check(!box.items.length && bag.at(-1).id === it.id, 'failed transfer rollback');
    townAction(a, () => true);
    townAction(a, () => true);
    check(
      box.items.length === 1 &&
        box.items[0].treasureId === 'sami' &&
        validChests(saveChests(), new Set([k])) &&
        !awardTreasure('sami'),
      'store',
    );
    townAction({ ...a, op: 'takeAll', version: box.version }, () => true);
    check(!box.items.length && bag.at(-1).id === it.id && bag.at(-1).treasureId === 'sami', 'lost identity');
  });
  assert.deepEqual(errors, []);
  console.log('Sami supplies, full bag, save, search, tooltip, duplicate guard, coffer rollback and retrieval passed');
} finally {
  await browser.close();
}
