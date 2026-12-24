// Debug gear must round-trip through saves with the same identities and respect every class.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 820 } }),
  errors = [];
try {
  const p = await openGame(b, { classId: 'warrior', errors });
  console.log(
    await p.evaluate(async () => {
      __riftboundDebug.step(1 / 60, 3);
      const S = await import('/src/core/state.js'),
        { debugItems, debugSets, debugGrant } = await import('/src/items/debug.js');
      const { CLASS_DEFS, chooseOrigin } = await import('/src/player/origins.js');
      const { setPieces, statTotals, xpToNext } = await import('/src/player/progress.js');
      const { myTrees, spentTotal, learnTalent, unspent } = await import('/src/player/talents.js');
      const { heroData, readHero, migrateHero } = await import('/src/save/hero.js');
      const check = (ok, msg) => {
        if (!ok) throw new Error(msg);
      };
      const entries = [...debugItems().values()].filter((e) => e.item.equipSlot);
      check(new Set(entries.map((e) => e.item.name)).size === entries.length, 'same name');
      for (const id of Object.keys(CLASS_DEFS)) {
        const slot = S.addPlayer(id);
        S.asPlayer(slot, () => {
          chooseOrigin(id, 'human', true);
          const { player, gear, bag } = S;
          const initial = { hp: player.max, atk: player.shotDamage };
          for (const bad of [0, 1.2, -99, '10', 1000, Infinity, NaN, null]) debugGrant({ id: 'setLevel', level: bad });
          check(player.level === 1, 'bad level accepted');
          debugGrant({ id: 'setLevel', level: 60 });
          check(
            player.max === initial.hp + 8 * 59 && player.shotDamage === initial.atk + 4 * 59 && player.nextXp === xpToNext(60),
            'bad level stats',
          );
          const tr = myTrees()[0];
          for (const t of tr.talents.slice(0, 4)) for (let i = 0; i < t.ranks; i++) learnTalent(t.id);
          check(spentTotal() >= 6, 'talents');
          debugGrant({ id: 'setLevel', level: 4 });
          check(spentTotal() === 4 && !unspent(), 'talent budget');
          debugGrant({ id: 'setLevel', level: 1 });
          check(
            spentTotal() === 1 && player.max - (player.talentHp || 0) === initial.hp && player.shotDamage === initial.atk,
            'round trip ' + id,
          );
          for (const [set, n] of debugSets()) {
            const old = Object.values(gear)
              .filter(Boolean)
              .map((it) => it.id);
            debugGrant({ id: 'equipSet', set });
            check(setPieces(set) === n, id + ' missing ' + set);
            const all = [...bag, ...Object.values(gear).filter(Boolean)];
            check(
              old.every((oldId) => all.some((it) => it.id === oldId)),
              'lost old gear',
            );
            check(new Set(all.map((it) => it.id)).size === all.length, 'duplicate IDs');
            const saved = readHero(JSON.stringify(heroData()));
            check(saved && setPieces(set, saved.gear) === n, 'save ' + set);
            if (set === 'The Hollow') {
              check(gear.head.name === 'Veil of the Hollow', 'veil');
              const without = statTotals({ ...gear.head, set: null }),
                full = statTotals();
              check(Math.abs(full.damage - without.damage - 10) < 1e-6, 'missing 13 bonus');
            }
          }
          for (const e of entries) {
            debugGrant({ id: e.id });
            const item = bag.at(-1);
            check(
              item.name === e.item.name && item.rarity === e.item.rarity && item.equipSlot === e.item.equipSlot,
              'wrong item ' + e.id + ' ' + item.name,
            );
          }
          const saved = readHero(JSON.stringify(heroData()));
          check(saved.bag.length === bag.length, 'save all');
          check(
            saved.bag.every((it, i) => it.name === bag[i].name),
            'names changed after loading',
          );
          const sample = saved.bag.find((it) => it.name === 'Veil of the Hollow');
          Object.assign(sample, {
            name: 'Epic Veil of the Hollow',
            set: null,
            rarity: 'Epic',
            equipSlot: 'head',
            enchant: 4,
            gem: 'Topaz Eye',
          });
          migrateHero(saved);
          migrateHero(saved);
          const legacy = saved.bag.find((it) => it.name === 'Mask of the Moor');
          legacy.name = 'Rare Veil of the Hollow';
          migrateHero(saved);
          check(legacy.name === 'Mask of the Moor' && !legacy.set, 'rare veil migration');
          check(
            sample.set === 'The Hollow' &&
              sample.name === 'Veil of the Hollow' &&
              sample.enchant === 4 &&
              sample.gem === 'Topaz Eye',
            'migration',
          );
        });
      }
      return entries.length + ' gear names, class sets, level changes and migrations passed.';
    }),
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
