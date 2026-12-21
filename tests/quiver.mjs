// Ranger forge permissions, ranged rigs, ammo, legendary arts and dual accessory saves.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await b.newPage(),
    errors = [];
  page.on('pageerror', (err) => errors.push(err.stack));
  await page.goto(base + '?manual&seed=12345');
  await page.waitForSelector('[data-class=ranger]');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  const detail = await page.evaluate(async () => {
    const D = window.__riftboundDebug,
      P = D.peek();
    const { bag, gear, player, state, lootState, projectiles, stormZones, curSlot } = await import('/src/core/state.js');
    const { ranger, releaseArrow } = await import('/src/player/abilities/ranger.js');
    const { equipRelic, removeAccessory, grantPattern } = await import('/src/items/gear.js');
    const { frontAction } = await import('/src/items/forge.js');
    const { weapons, weaponBase, useArt, weaponArt } = await import('/src/player/armory.js');
    const { grantCurrency } = await import('/src/items/loot.js');
    const { heroData } = await import('/src/save/hero.js');
    const { decodeCampaign } = await import('/src/save/archive.js');
    const { waypoints, atForge } = await import('/src/world/waypoints.js');
    const { ranged, wears } = await import('/src/items/loadout.js');
    const { spellbook } = await import('/src/ui/spellbook.js');
    const { itemArt } = await import('/src/ui/icons.js');
    function check(q, msg) {
      if (!q) throw Error(msg);
    }
    const p = P.progress,
      w = waypoints[0];
    if (!p.waypoints.includes(w.id)) p.waypoints.push(w.id);
    D.teleport(w.x, w.y);
    D.step(1 / 60, 2);
    check(atForge() && gear.mainhand.weapon === 'bow', 'Ranger starter at forge');
    grantCurrency('coin', 50000);
    p.story ??= {};
    p.story.done ??= {};
    p.story.done.secondmoon = true;
    const coins = lootState.coins,
      size = bag.length;
    for (const id of ['axe', 'staff', 'knives', 'sword', 'skull', 'chalice']) {
      for (const op of ['weapon', 'masterwork']) frontAction({ op, id });
    }
    check(coins === lootState.coins && size === bag.length, 'Incompatible forge request charged');
    const axe = grantPattern(weaponBase(weapons.find((w) => w.id === 'axe')), 'Rare');
    equipRelic(bag.length - 1);
    check(gear.mainhand.weapon === 'bow' && bag.includes(axe), 'Axe bypassed class restriction');
    const result = [],
      icons = new Set();
    for (const [id, ammo, speed, n] of [
      ['bow', 'arrow', 820, 5],
      ['crossbow', 'bolt', 970, 3],
      ['gun', 'bullet', 1160, 7],
    ]) {
      for (const op of ['weapon', 'masterwork']) {
        const size = bag.length;
        frontAction({ op, id });
        check(bag.length === size + 1 && bag.at(-1).weapon === id, 'Forge ' + op + ' ' + id);
        equipRelic(size);
        check(gear.mainhand.weapon === id && player.look.mainhand.weapon === id, 'Equipped ' + id);
        if (op === 'weapon') {
          const manual = spellbook();
          check(
            manual.includes({ bow: 'Rain of Arrows', crossbow: 'Bolt Storm', gun: 'Lead Rain' }[id]) && manual.includes(ammo),
            'Ammunition tooltip ' + id,
          );
          icons.add(itemArt(gear.mainhand, 'mainhand'));
          player.face = 0;
          const tal = [0, 0, 0];
          ranger[0]({ tal });
          check(curSlot.drawnArrow?.shot.ammo === ammo, 'Loaded ' + ammo);
          state.time += 0.037;
          D.render();
          state.time += 0.11;
          releaseArrow();
          const shot = projectiles.at(-1);
          check(shot?.ammo === ammo && shot.vx === speed, 'Released ' + ammo);
          ranger[1]({ tal, power: 1, at: { x: player.x + 100, y: player.y } });
          check(stormZones.at(-1)?.ammo === ammo, 'Volley ' + ammo);
          stormZones.at(-1).age = 0.25;
          D.render();
        } else {
          const before = projectiles.length;
          player.artReady = 0;
          player.energy = 100;
          useArt();
          const fired = projectiles.slice(before);
          check(fired.length === n && fired.every((s) => (s.ammo || 'arrow') === ammo), 'Legendary ' + id + ' ' + fired.length);
          D.render();
          result.push([id, gear.mainhand.name, weaponArt()[0]]);
        }
      }
    }
    check(icons.size === 3, 'Weapon icons');
    for (let i = 0; i < 65; i++) {
      frontAction({ op: 'craft', tier: 0 });
      const it = bag.at(-1);
      check(it.equipSlot !== 'mainhand' || ranged(it.weapon), 'Random craft ' + it.name);
    }
    for (const slot of ['ring', 'trinket']) {
      removeAccessory(slot);
      removeAccessory(slot + '2');
      const base = player.max;
      for (let n = 1; n <= 3; n++) {
        grantPattern({ equipSlot: slot, name: 'Jewellery ' + n, effect: 'test' + n, stats: { vitality: n * 5 } }, 'Rare');
        equipRelic(bag.length - 1, n === 3);
        if (n === 2) check(player.max === base + 15 && wears(gear, slot, 'test2'), 'Stack ' + slot);
      }
      check(
        gear[slot].effect === 'test1' && gear[slot + '2'].effect === 'test3' && player.max === base + 20,
        'Alternative ' + slot,
      );
      const restored = decodeCampaign(JSON.stringify(heroData()));
      check(restored?.gear[slot + '2'].effect === 'test3', 'Save ' + slot);
      removeAccessory(slot + '2');
      check(bag.at(-1).equipSlot === slot && player.max === base + 5, 'Removal ' + slot);
    }
    const save = JSON.parse(JSON.stringify(heroData()));
    save.gear.mainhand = { ...axe, gem: 'ruby', enchant: 2 };
    const old = decodeCampaign(JSON.stringify(save));
    check(
      ranged(old?.gear.mainhand.weapon) && old.bag.some((it) => it.weapon === 'axe' && it.gem === 'ruby' && it.enchant === 2),
      'Legacy gear lost',
    );
    save.bag = [];
    check(decodeCampaign(JSON.stringify(save))?.gear.mainhand.weapon === 'bow', 'No fallback');
    return result;
  });
  assert.deepEqual(errors, []);
  console.log('Ranger weapons and accessories', detail);
} finally {
  await b.close();
}
