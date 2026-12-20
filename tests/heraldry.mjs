// Exercise the real field renderer with paired body types, class sets and single-slot changes.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=1731');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const { RACE_DEFS, CLASS_DEFS, equippedLook } = await import('/src/player/origins.js');
    const { pattern, patternSlots, orders } = await import('/src/items/regalia.js');
    const { gear } = await import('/src/core/state.js');
    const { paintHero } = await import('/src/render/hero.js');
    const { attire } = await import('/src/render/livery.js');
    const { equipmentBases } = await import('/src/items/gear.js');
    const canvas = document.createElement('canvas');
    canvas.width = 208;
    canvas.height = 144;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    const check = (x, message) => {
      if (!x) throw new Error(message);
    };
    function draw(a, back = false) {
      g.clearRect(0, 0, 208, 144);
      g.save();
      g.translate(98, 91);
      paintHero(g, { ...a, walkCycle: 0, walkBlend: 0, posedForPortrait: true, face: back ? -1.32 : 1.32 }, 0.61, -0.12);
      g.restore();
      check(g.getTransform().isIdentity && g.globalAlpha === 1, 'Leaked canvas state');
      return g.getImageData(0, 0, 208, 144).data;
    }
    function differs(a, b, outline = false) {
      let n = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (
          outline
            ? a[i + 3] > 128 !== b[i + 3] > 128
            : Math.abs(a[i] - b[i]) +
                Math.abs(a[i + 1] - b[i + 1]) +
                Math.abs(a[i + 2] - b[i + 2]) +
                Math.abs(a[i + 3] - b[i + 3]) >
              42
        )
          n++;
      }
      return n;
    }
    const races = Object.keys(RACE_DEFS),
      classes = Object.keys(CLASS_DEFS);
    let pairs = 0,
      views = 0,
      smallestOutline = Infinity;
    check(races.length === 5 && classes.length === 6, 'Unexpected player roster');
    for (const classId of classes) {
      const worn = structuredClone(gear);
      for (const slot of patternSlots) worn[slot] = pattern(classId, slot);
      worn.mainhand = { name: 'Moonwright', weapon: orders[classId].weapon, rarity: 'Legendary' };
      worn.shoulders = { name: 'Keelguard', rarity: 'Epic' };
      for (const look of [equippedLook(gear), equippedLook(worn)]) {
        for (const back of [false, true]) {
          const males = [];
          const females = [];
          for (const raceId of races) {
            const a = { classId, raceId, look };
            const m = draw({ ...a, bodyId: 'male' }, back),
              f = draw({ ...a, bodyId: 'female' }, back);
            const outline = differs(m, f, true);
            smallestOutline = Math.min(smallestOutline, outline);
            check(outline > 120, 'Silhouettes too similar ' + raceId + '/' + classId);
            for (const other of males) check(differs(other, m, true) > 85, 'Male silhouette collision ' + raceId + '/' + classId);
            for (const other of females)
              check(differs(other, f, true) > 85, 'Female silhouette collision ' + raceId + '/' + classId);
            males.push(m);
            females.push(f);
            pairs++;
            views += 2;
          }
        }
      }
    }
    // The actor's public look is sufficient. Never fall back to local gear for a guest.
    const actor = { raceId: 'human', classId: 'warrior', bodyId: 'male', look: equippedLook(gear) };
    const changed = {};
    for (const slot of Object.keys(gear)) {
      const baseline = draw(actor, slot === 'cloak');
      const item = equipmentBases.find((x) => x.equipSlot === slot);
      check(item, 'Missing equipment test fixture ' + slot);
      const candidate = { ...item, rarity: 'Epic' };
      if (slot === 'mainhand') candidate.weapon = 'hammer';
      const look = { ...actor.look, [slot]: candidate };
      const diff = differs(baseline, draw({ ...actor, look }, slot === 'cloak'));
      check(diff >= 4, 'Invisible item ' + slot + ' (' + diff + ')');
      changed[slot] = diff;
    }
    const blade = { name: 'Galestring', rarity: 'Rare', weapon: 'bow' };
    const archer = { ...actor, classId: 'ranger', look: { mainhand: blade } };
    const bow = draw(archer);
    blade.awakened = true;
    blade.rarity = 'Legendary';
    check(differs(bow, draw(archer)) > 32, 'Stale weapon finish');
    const head = { id: 'gear_helm', name: 'Rimeplate', rarity: 'Rare' };
    const look = { head };
    const original = attire('warrior', look).head;
    head.gem = 'Topaz Eye';
    check(attire('warrior', look).head.gem !== original.gem, 'Socket colour did not refresh');
    const pieces = ['Keelguard', 'Ramhide Mantle', 'Pauldrons of the Widow', 'Cairnstone Pauldrons'].map((name) =>
      draw({ ...actor, look: { shoulders: { name, rarity: 'Epic' } } }),
    );
    for (let i = 0; i < pieces.length; i++)
      for (let j = 0; j < i; j++) check(differs(pieces[i], pieces[j]) > 120, 'Identical pauldrons');
    return { views, pairs, smallestOutline, changed };
  });
  assert.deepEqual(errors, []);
  console.log('Heraldry passed', result);
} finally {
  await browser.close();
}
