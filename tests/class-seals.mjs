// Both talent cuts of all six personal seals. Stage the trial results and cast through real signature and inventory rules.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
const errors = [];
try {
  const page = await openGame(browser, { query: '?manual&seed=12345', classId: 'warrior', raceId: 'human', errors });
  const checks = await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { BAG_LIMIT } = await import('/src/core/validation.js');
    const { CLASS_DEFS, chooseOrigin } = await import('/src/player/origins.js');
    const { learnSeal, chooseSeal, ownedSeal, wornSeal, sealItem } = await import('/src/items/classSeals.js');
    const { applyTalents, myTrees } = await import('/src/player/talents.js');
    const { heroData, readHero, restoreHero } = await import('/src/save/hero.js');
    const { itemCard, itemHoverTip } = await import('/src/ui/itemCards.js');
    const { grantPattern, equipRelic, removeAccessory } = await import('/src/items/gear.js');
    const { tendDrops } = await import('/src/items/field.js');
    const { canSalvage } = await import('/src/items/forge.js');
    const { storable } = await import('/src/world/coffers.js');
    const { debugItems } = await import('/src/items/debug.js');
    const { equipmentModel } = await import('/src/render/catalogue.js');
    const { relicIcon } = await import('/src/render/relicArt.js');
    const { unleash, signature } = await import('/src/player/signatures.js');
    const { crimson } = await import('/src/player/abilities/hemomancer.js');
    const { queueAction, applyActions } = await import('/src/core/actions.js');
    const { sealDesk } = await import('/src/ui/sealDesk.js');
    const icons = new Set();
    const initial = S.bag.length;
    const check = (ok, description) => {
      if (!ok) throw Error(S.player.classId + ' · ' + description);
    };
    for (const id of Object.keys(CLASS_DEFS)) {
      const slot = S.addPlayer(id);
      S.asPlayer(slot, () => {
        chooseOrigin(id, 'human', true);
        const { player, bag, gear, state } = S;
        player.level = 27;
        state.started = true;
        const activate = (i) => {
          player.talentRanks = { [myTrees()[i].talents[0].id]: 1 };
          applyTalents();
        };
        activate(1);
        const bagStart = bag.length;
        check(!sealDesk() && !ownedSeal() && !learnSeal(4), 'fresh hero');
        const first = learnSeal(1);
        const serial = first.id;
        const inspect = (it) => {
          icons.add(relicIcon(equipmentModel(it, 'trinket', id)));
          check(!canSalvage(it) && !storable(it), 'personal ownership');
          check([...debugItems().values()].filter((d) => d.item.name === it.name).length === 1, 'debug entry');
          itemCard({ item: it, mode: 'bag' });
          check(itemHoverTip.textContent.includes('On signature') && itemHoverTip.textContent.includes(it.lore), 'tooltip');
        };
        inspect(first);
        check(first.classSeal === id && first.bound === id && learnSeal(1) === first && bag.length === bagStart + 1, 'one grant');
        state.talentsPaused = true;
        chooseSeal(1);
        check(slot.progress.classSeal.cut === 0 && sealDesk().includes('Trial II'), 'reverse locked');
        const fx = () => S.frostNovaFx.filter((f) => f.style === 'sealCut' && f.pid === slot.id);
        const cast = () => {
          state.talentsPaused = false;
          player.sigReady = 0;
          player.energy = 100;
          Object.assign(S.mouseWorld, { known: true, x: player.x + 25, y: player.y });
          unleash();
          check(player.sigReady > state.time, 'valid cast ' + signature().id);
        };
        cast();
        check(!fx().length, 'unequipped');
        equipRelic(bag.indexOf(first), false, 'trinket2');
        check(gear.trinket2 === first && wornSeal() === first, 'second socket');
        state.skillCooldowns[4] = 8;
        cast();
        check(fx().length === 1 && !fx()[0].reverse && !fx()[0].tempered, 'first cut');
        unleash();
        check(fx().length === 1, 'rejected cast');
        const myZone = (style) => S.stormZones.find((z) => z.pid === slot.id && z.style === style);
        if (id === 'warrior') check(player.riposteUntil === state.time + 3, 'riposte');
        if (id === 'ranger') check(myZone('arrows')?.duration === 1.6, 'rain');
        if (id === 'mage') check(Math.abs(myZone('meteor')?.damage - player.shotDamage * 0.8) < 1e-8, 'meteor');
        if (id === 'shadowstalker') check(player.edges === 2 && state.skillCooldowns[4] === 6, 'edges');
        if (id === 'necromancer')
          check(
            S.minions.some((m) => m.pid === slot.id && m.source === 'reliquary' && m.life === 5),
            'ghost',
          );
        if (id === 'hemomancer') check(crimson().casts === 2, 'mastery');
        learnSeal(2);
        state.talentsPaused = true;
        chooseSeal(1);
        check(!slot.progress.classSeal.cut, 'combat lock');
        player.foughtAt = -99;
        chooseSeal('1');
        check(!slot.progress.classSeal.cut, 'malformed input');
        queueAction({ type: 'chooseSeal', cut: 1 }, slot);
        applyActions();
        check(slot.progress.classSeal.cut === 1, 'second cut');
        first.stats.haste = (first.stats.haste || 0) + 1;
        first.gem = 'Test jewel';
        first.enchant = 2;
        const haste = first.stats.haste;
        const before = player.shotDamage;
        const forged = learnSeal(3);
        check(
          forged === first &&
            player.look.trinket2.name === forged.name &&
            forged.id === serial &&
            forged.name === sealItem(id, 3).name &&
            forged.rarity === 'Epic',
          'same item',
        );
        inspect(forged);
        check(
          forged.stats[forged.primary] === 5 &&
            forged.stats.haste === haste &&
            forged.gem === 'Test jewel' &&
            forged.enchant === 2 &&
            before === player.shotDamage,
          'tempering',
        );
        learnSeal(2);
        check(forged.stats[forged.primary] === 5 && slot.progress.classSeal.stage === 3, 'stale grant');
        const data = heroData(),
          raw = JSON.stringify(data),
          decoded = readHero(raw);
        check(decoded, 'save rejected');
        const bad = JSON.parse(raw);
        bad.progress.classSeal.cut = 7;
        check(!readHero(JSON.stringify(bad)), 'invalid cut accepted');
        restoreHero(decoded);
        check(wornSeal()?.id === serial && slot.progress.classSeal.cut === 1, 'reloaded choice');
        activate(2);
        state.skillCooldowns[4] = 7;
        const witness = { kind: 'wolf', life: 20, pid: slot.id };
        const other = { ...witness, pid: S.localSlot.id };
        if (id === 'ranger') S.minions.push(witness, other);
        if (id === 'hemomancer') player.hp = player.max / 2;
        cast();
        check(fx().at(-1).reverse && fx().at(-1).tempered, 'tempered reverse');
        if (id === 'warrior') check(player.parryUntil === state.time + 2.5, 'parry');
        if (id === 'ranger')
          check(witness.hunt === 5 && !other.hunt && player.instinctUntil === state.time + 5, 'pack ownership');
        if (id === 'mage') check(player.barrier > 0 && !state.skillCooldowns[4], 'shield and Blink');
        if (id === 'shadowstalker') check(myZone('smoke')?.duration === 3 && player.smokeRush === state.time + 3, 'smoke');
        if (id === 'necromancer') check(player.leechUntil === state.time + 6 && player.barrier > 0, 'drain');
        if (id === 'hemomancer') check(player.shell > 0, 'lifeline');
        removeAccessory('trinket2');
        check(!wornSeal() && ownedSeal()?.id === serial, 'stowed');
        equipRelic(bag.indexOf(ownedSeal()), false, 'trinket');
        check(gear.trinket?.id === serial, 'first socket');
      });
    }
    check(!S.localSlot.progress.classSeal && S.bag.length === initial, 'bystander');
    check(icons.size === 12, 'distinct seal portraits');
    const old = readHero(JSON.stringify(heroData()));
    check(old && !old.progress.classSeal, 'legacy record');
    while (S.bag.length < BAG_LIMIT) grantPattern({ name: 'Filler', equipSlot: 'head', stats: {} }, 'Common');
    const item = learnSeal(1);
    check(item && S.localSlot.progress.pendingItems?.includes(item), 'held');
    learnSeal(2);
    learnSeal(3);
    const saved = readHero(JSON.stringify(heroData()));
    check(saved?.progress.pendingItems?.length === 1, 'held once');
    restoreHero(saved);
    S.bag.pop();
    tendDrops();
    check(ownedSeal()?.id === item.id && ownedSeal().rarity === 'Epic', 'held after reload');
    S.bag.splice(S.bag.indexOf(ownedSeal()), 1);
    S.state.talentsPaused = true;
    chooseSeal('recover');
    chooseSeal('recover');
    check(S.bag.filter((it) => it.classSeal).length === 1 && ownedSeal()?.rarity === 'Epic', 'recovery');
    return icons.size;
  });
  assert.equal(checks, 12);
  assert.deepEqual(errors, []);
  console.log('Six personal seals, both cuts, gear swaps, full bags, recovery, hero saves and all twelve portraits passed');
} finally {
  await browser.close();
}
