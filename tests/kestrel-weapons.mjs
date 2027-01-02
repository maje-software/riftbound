// Kestrel Bell rewards use each smith’s own backpack, hand rules, hit counters and save record.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true });
const errors = [];
try {
  const page = await openGame(browser, { query: '?manual&seed=12345', classId: 'ranger', errors });
  const names = await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { BAG_LIMIT } = await import('/src/core/validation.js');
    const { CLASS_DEFS, chooseOrigin } = await import('/src/player/origins.js');
    const { heroData, readHero, restoreHero } = await import('/src/save/hero.js');
    const { kestrelWeapon, grantKestrelWeapon } = await import('/src/items/kestrel.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { answerBell, bellHere } = await import('/src/player/kestrel.js');
    const { forge, kestrel, resonators } = await import('/src/world/kestrel.js');
    const { simEvents } = await import('/src/core/events.js');
    const { equipRelic } = await import('/src/items/gear.js');
    const { itemCard, itemHoverTip } = await import('/src/ui/itemCards.js');
    const { itemPower } = await import('/src/items/powers.js');
    const { dealSpellDamage } = await import('/src/player/combat.js');
    const { fitsPicker } = await import('/src/items/loadout.js');
    const { debugItems } = await import('/src/items/debug.js');
    const { equipmentModel } = await import('/src/render/catalogue.js');
    const { relicIcon } = await import('/src/render/relicArt.js');
    const ids = Object.keys(CLASS_DEFS);
    const check = (ok, text) => {
      if (!ok) throw new Error(S.player.classId + ' · ' + text);
    };
    const icons = new Set();
    const names = [];
    const ownerBag = S.bag.length;
    // Stage each smith at the repaired anvil with a victory record. Tempering and charged hits run through game logic.
    kestrel.bell = kestrel.forge = true;
    const strike = (...choices) => choices.forEach((id) => answerBell({ npc: 'kestrel-forge', id }));
    const craft = () => strike('temper', 'tip', 'heel', 'tip');
    check(!kestrelWeapon('unknown'), 'unknown hero received a preview');
    for (const id of ids) {
      const slot = S.addPlayer(id);
      S.asPlayer(slot, () => {
        chooseOrigin(id, 'human', true);
        const { player, state, gear, bag } = S;
        const before = bag.length,
          serial = state.expansionItemId,
          expected = kestrelWeapon(id);
        teleportTo(forge.x, forge.y);
        check(bellHere() === 'forge', 'at anvil');
        const record = (slot.progress.ringer = { wins: 0, bell: true, forge: true, landing: true, lift: false, weapon: false });
        craft();
        check(!record.weapon && bag.length === before, 'free weapon');
        record.wins = 2;
        strike('temper', 'tip', 'tip');
        const heard = (name) => simEvents.some((e) => e.type === 'sfx' && e.name === name && e.pid === slot.id);
        check(heard('forgeMiss') && !record.weapon && bag.length === before && resonators(record) === 2, 'wrong strike');
        bag.length = BAG_LIMIT;
        craft();
        check(
          !record.weapon && resonators(record) === 2 && state.expansionItemId === serial && !slot.progress.pendingItems?.length,
          'full bag',
        );
        bag.length = before;
        craft();
        check(record.weapon && resonators(record) === 1 && bag.length === before + 1, 'craft');
        craft();
        check(resonators(record) === 1 && bag.length === before + 1, 'duplicate craft');
        const it = bag[before];
        check(it.name === expected.name && it.bound === id && it.rarity === 'Rare', 'identity');
        check(
          ids.every((other) => fitsPicker(other, it, 'mainhand', {}) === (other === id)),
          'binding',
        );
        check([...debugItems().values()].filter((d) => d.item.name === it.name).length === 1, 'debug catalogue');
        const power = itemPower(it);
        itemCard({ item: it, mode: 'bag' });
        check(itemHoverTip.textContent.includes(power.text) && itemHoverTip.textContent.includes(it.lore), 'tooltip');
        icons.add(relicIcon(equipmentModel(it, 'mainhand', id)));
        names.push(it.name);
        equipRelic(before);
        check(gear.mainhand?.id === it.id && player.look.mainhand.name === it.name, 'equip');
        if (id === 'warrior') check(!gear.offhand && it.twoHanded, 'two hands');
        if (id === 'shadowstalker') {
          // A second copy of the blade must share the equipped weapon’s charge counter.
          check(grantKestrelWeapon(), 'second blade');
          equipRelic(bag.length - 1, false, 'offhand');
          check(gear.offhand.name === it.name && gear.offhand.id !== it.id, 'paired knives');
        }
        const saved = readHero(JSON.stringify(heroData()));
        check(saved?.gear.mainhand.id === it.id && itemPower(saved.gear.mainhand) === power, 'save');
        gear.mainhand = null;
        restoreHero(saved);
        check(
          gear.mainhand.id === it.id &&
            player.look.mainhand.name === it.name &&
            slot.progress.ringer.weapon &&
            resonators(slot.progress.ringer) === 1,
          'restore',
        );
        const target = { x: player.x + 18, y: player.y, hp: 100000, max: 100000, r: 14 };
        const flashes = () => S.frostNovaFx.filter((f) => f.emblem === 'kestrel' && f.pid === slot.id).length;
        state.skillCooldowns[2] = 3;
        player.energy = 50;
        player.hp = player.max / 2;
        const dead = { pid: slot.id, source: 'dead', life: 0 };
        const skeleton = { ...dead, life: 19 };
        const other = { ...skeleton, pid: S.localSlot.id };
        if (id === 'necromancer') S.minions.push(dead, skeleton, other);
        dealSpellDamage({ ...target, practice: true, received: 0 }, 2, 0);
        dealSpellDamage(target, 2, 0, 'dot');
        for (let n = 1; n < power.every; n++) dealSpellDamage(target, 2, 0);
        check(!flashes(), 'early charge');
        dealSpellDamage(target, 2, 0);
        check(flashes() === 1 && heard('kestrelHit'), 'first charge');
        if (id === 'warrior') check(state.skillCooldowns[2] === 1.5, 'banner');
        if (id === 'ranger') check(target.slow === 1.5, 'snare');
        if (id === 'mage') check(player.energy === 55, 'ember');
        if (id === 'necromancer') check(skeleton.life === 20.5 && !dead.life && other.life === 19, 'minion ownership');
        if (id === 'shadowstalker') check(player.edges === 1, 'edge');
        if (id === 'hemomancer') check(player.hp > player.max / 2, 'pulse');
        for (let n = 0; n < power.every; n++) dealSpellDamage(target, 2, 0);
        check(flashes() === 1, 'cooldown');
      });
    }
    check(icons.size === ids.length && S.bag.length === ownerBag, 'icons or local bag');
    return names;
  });
  assert.equal(new Set(names).size, 6);
  assert.deepEqual(errors, []);
  console.log('Kestrel Bell crafting, binding, tooltip, icon, charge and save checks passed for', names.join(', '));
} finally {
  await browser.close();
}
