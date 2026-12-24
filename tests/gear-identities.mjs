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
      const { greatLock } = await import('/src/items/forge.js');
      const { tierSets } = await import('/src/items/sets.js');
      const { equipRelic } = await import('/src/items/gear.js');
      const { fitsPicker } = await import('/src/items/loadout.js');
      const { setPowers } = await import('/src/items/powers.js');
      const { dealSpellDamage } = await import('/src/player/combat.js');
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
          check(debugSets().size === 6, 'five shared sets plus own class');
          for (const [set, n] of debugSets()) {
            check(n === 13, 'incomplete set ' + set);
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
            if (id === 'shadowstalker') {
              check(gear.mainhand.weapon === 'knives' && gear.offhand.weapon === 'knives', 'two weapons ' + set);
              check(setPieces(set, { ...gear, offhand: { ...gear.mainhand } }) === 12, 'duplicate blade bonus');
            }
            const { style } = tierSets.get(set);
            const power = setPowers[style];
            const target = { x: player.x + 18, y: player.y, hp: 100000, max: 100000, r: 14 };
            const flashes = () =>
              S.frostNovaFx.filter((f) => f.style === 'insignia' && f.emblem === style && f.pid === slot.id).length;
            const before = flashes();
            if (style === 'mage') S.state.skillCooldowns[1] = 1.5;
            // Practice and periodic damage never bank progress.
            dealSpellDamage({ ...target, practice: true, received: 0 }, 1, 0);
            dealSpellDamage(target, 1, 2, 'dot');
            for (let i = 1; i < power.every; i++) dealSpellDamage(target, 1, 0);
            check(flashes() === before, 'early proc ' + set);
            dealSpellDamage(target, 1, 0);
            check(flashes() === before + 1, 'proc ' + set);
            if (style === 'warrior') check(player.barrier > 0, 'barrier');
            if (style === 'shadowstalker') check(player.edges === 2, 'extra edges');
            if (style === 'mage') check(S.state.skillCooldowns[1] === 0, 'recovery');
            if (style === 'ranger') check(target.slow === 3, 'slow');
            if (style === 'hollow' || style === 'unburnt') check(target.poison?.pid === slot.id, 'owned damage');
            for (let i = 0; i < power.every; i++) dealSpellDamage(target, 1, 0);
            check(flashes() === before + 1, 'cooldown ' + set);
            if (set === 'The Hollow') {
              check(gear.head.name === 'Veil of the Hollow', 'veil');
              const without = statTotals({ ...gear.head, set: null }),
                full = statTotals();
              check(Math.abs(full.damage - without.damage - 10) < 1e-6, 'missing 13 bonus');
            }
          }
          for (const [set] of debugSets()) {
            check(!greatLock(set), id + ' missing recipe ' + set);
            debugGrant({ id: 'equipGreatSet', set });
            check(gear.mainhand.twoHanded && !gear.offhand && setPieces(set) === 13, id + ' 2H ' + set);
            check(setPieces(set, { ...gear, mainhand: { ...gear.mainhand, set: null } }) === 11, 'unrelated weapon credit');
            const restored = readHero(JSON.stringify(heroData()));
            check(setPieces(set, restored.gear) === 13 && !restored.gear.offhand, id + ' restored ' + set);
            if (set === 'The Hollow') {
              const without = statTotals({ ...gear.head, set: null });
              check(Math.abs(statTotals().damage - without.damage - 10) < 1e-6, '2H 13 bonus');
            }
          }
          debugGrant({ id: 'equipSet', set: 'The Hollow' });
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
          if (id === 'shadowstalker') {
            const shield = saved.bag.find((it) => it.name === 'Ember-Iron Shield');
            const prev = saved.gear.offhand;
            saved.gear.offhand = shield;
            saved.bag.splice(saved.bag.indexOf(shield), 1, prev);
            shield.enchant = 2;
            shield.gem = 'Star Diamond';
            const base = saved.avatar.max - shield.stats.vitality;
            migrateHero(saved);
            migrateHero(saved);
            check(saved.bag.includes(shield) && shield.enchant === 2 && shield.gem === 'Star Diamond', 'shield lost');
            check(
              saved.gear.offhand?.weapon === 'knives' && saved.avatar.max === base + (saved.gear.offhand.stats.vitality || 0),
              'legacy offhand',
            );
          }
          const item = (name) => bag.find((it) => it.name === name);
          const allows = (name, slot) => fitsPicker(id, item(name), slot, gear);
          const caster = ['mage', 'necromancer', 'hemomancer'].includes(id);
          check(allows('Emberwatch Buckler', 'offhand') === (id === 'warrior'), id + ' shield');
          check(allows('Glasswing Quiver', 'offhand') === (id === 'ranger'), id + ' quiver');
          check(allows('Dewweaver Lens', 'offhand') === caster, id + ' focus');
          check(allows('Tideglass Spire', 'mainhand') === caster, id + ' two-handed staff');
          check(allows('Emberwatch Sabre', 'offhand') === (id === 'warrior' || id === 'shadowstalker'), id + ' dual wield');
          if (caster || id === 'warrior') {
            const heavy = item(caster ? 'Tideglass Spire' : 'Foundry Maul');
            const off = gear.offhand,
              main = gear.mainhand;
            const predicted = statTotals(heavy);
            equipRelic(bag.indexOf(heavy));
            check(gear.mainhand === heavy && !gear.offhand, id + ' heavy grip');
            const actual = statTotals();
            for (const key in actual) check(predicted[key] === actual[key], id + ' two-hand preview ' + key);
            for (const prev of [main, off])
              check(bag.filter((it) => it.id === prev.id).length === 1, id + ' stowed ' + prev.name);
            equipRelic(
              bag.findIndex((it) => it.id === off.id),
              false,
              'offhand',
            );
            check(!gear.offhand, id + ' offhand bypass');
            const record = readHero(JSON.stringify(heroData()));
            check(!record.gear.offhand && record.gear.mainhand.id === heavy.id, id + ' saved heavy');
            const [old] = record.bag.splice(
              record.bag.findIndex((it) => it.id === off.id),
              1,
            );
            record.gear.offhand = old;
            record.avatar.max += old.stats.vitality || 0;
            record.avatar.shotDamage += old.stats.attack || 0;
            migrateHero(record);
            migrateHero(record);
            check(
              !record.gear.offhand &&
                record.bag.includes(old) &&
                record.avatar.max === player.max &&
                record.avatar.shotDamage === player.shotDamage,
              id + ' legacy heavy migration',
            );
          }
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
