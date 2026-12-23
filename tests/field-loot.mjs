// Check real inventory transfers, personal quest progress, pulse counterplay and the baked attack sounds.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('[data-class=ranger]');
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  const result = await p.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { state, player, asPlayer, localSlot, slots } = await import('/src/core/state.js');
    const { fieldLoot, leaveEquipment, leaveDraught, findEvidence, lootHint, takeNearby, returnSceptre, tendDrops } =
      await import('/src/items/field.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const { questById, available, story } = await import('/src/quests/journey.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { auraStep, tickPulses, frostRate, vulnerability, emberRate } = await import('/src/enemies/auras.js');
    const { bossCues } = await import('/src/audio/encounterCues.js');
    const { playFoley } = await import('/src/audio/foley.js');
    const check = (ok, why) => {
      if (!ok) throw new Error(why);
    };
    const step = (n) => D.step(1 / 60, n);
    step(7);
    const n = localSlot.bag.length;
    const victim = { kind: 'stalker', x: player.x, y: player.y, z: player.z, surfaceId: player.surfaceId, hp: 0, max: 10 };
    const q = questById('redCollar');
    check(!available(q), 'item quest available before drop');
    defeatEnemy(victim);
    defeatEnemy(victim);
    findEvidence(victim);
    leaveDraught(victim);
    step(35);
    const stash = fieldLoot();
    D.render();
    check(
      stash.some((d) => d.item?.equipSlot) && stash.filter((d) => d.quest === q.id).length === 1,
      'missing first loot or duplicated quest',
    );
    check(
      !story().on[q.id] && localSlot.bag.length === n && lootHint().includes('Chewed Collar'),
      'walking picked something up or no hint',
    );
    D.addPlayer('Second hunter');
    asPlayer(slots[1], () => check(!takeNearby() && !fieldLoot().length, 'second player took the first player’s items'));
    const count = stash.length - 1;
    player.jumpT = 0.29;
    check(!takeNearby(), 'picked up in midair');
    player.jumpT = 0;
    D.interact();
    step(3);
    check(story().on[q.id] && localSlot.bag.length === n + count && !fieldLoot().length, 'did not start quest or add items');
    findEvidence(victim);
    check(!takeNearby(), 'quest dropped twice');
    leaveEquipment(player, { equipSlot: 'neck', name: 'Recovered token' });
    leaveDraught(player);
    for (const d of fieldLoot()) if (d.expires) d.expires = state.time - 0.5;
    tendDrops();
    check(fieldLoot().length === 1, 'expiration did not preserve unique loot');
    fieldLoot()[0].x += 400;
    check(!takeNearby(), 'pickup out of range');
    fieldLoot()[0].x -= 400;
    const saved = JSON.parse(JSON.stringify(heroData()));
    check(!('unclaimed' in saved.progress) && fieldLoot().length === 1, 'saved what lies on the ground, or took it away');
    saved.progress.unclaimed = fieldLoot();
    check(!readHero(JSON.stringify(saved)).progress.unclaimed, 'an older save brought its drops back');
    check(takeNearby() && localSlot.bag.at(-1).name === 'Recovered token' && !takeNearby(), 'loot missing or duplicated');
    returnSceptre();
    check(!fieldLoot().length, 'a sceptre before the Blood God fell');
    localSlot.progress.bosses.push('blood');
    returnSceptre();
    returnSceptre();
    check(fieldLoot().length === 1 && fieldLoot()[0].sceptre, 'the sceptre is missing or lies there twice');
    localSlot.progress.bosses.pop();
    fieldLoot().length = 0;
    player.inv = 0;
    player.godMode = false;
    const foe = { ...victim, kind: 'elite', type: 'snowblind', x: player.x, y: player.y, hp: 50, ai: { state: 'combat' } };
    function pulse(id, evade) {
      foe.nextPulse = state.time - 0.01;
      auraStep(foe);
      check(foe.pulse?.at > state.time + 1 && foe.pulse.id === id, 'missing warning ' + id);
      state.time = foe.pulse.at + 0.01;
      if (evade === 'jump') player.jumpT = 0.29;
      if (evade === 'step') foe.pulse.x += 230;
      if (evade === 'stun') foe.stun = 2;
      auraStep(foe);
      tickPulses();
      player.jumpT = foe.stun = 0;
      check(!foe.pulse && !!(player[id] > state.time) === !evade, 'bad pulse outcome ' + id + ' ' + evade);
    }
    for (const avoid of ['jump', 'step', 'stun']) pulse('whiteout', avoid);
    pulse('whiteout');
    check(frostRate(player, state.time) === 0.8, 'Hoarfrost slow');
    foe.type = 'goldhorn';
    pulse('sunder');
    check(vulnerability(player, state.time) === 1.1, 'armour reduction');
    foe.kind = 'demonArcher';
    const { costFactor } = await import('/src/player/talents.js');
    const baseCost = costFactor(1),
      basic = costFactor(0);
    pulse('scorch');
    check(costFactor(0) === basic && costFactor(1) === 1.25 * baseCost, 'archer burn');
    foe.kind = 'elite';
    foe.type = 'oldspore';
    pulse('blight');
    check(emberRate(player, state.time) === 0.65, 'spores should reduce regen');
    D.render();
    state.time += 5;
    check(
      costFactor(1) === baseCost &&
        emberRate(player, state.time) === 1 &&
        frostRate(player, state.time) === 1 &&
        vulnerability(player, state.time) === 1,
      'expired effects',
    );
    const ac = new OfflineAudioContext(2, 24000 * 3, 24000);
    const samples = new Set();
    for (const cue of Object.keys(bossCues)) {
      const mix = { ac, fx: ac.createGain() };
      check(playFoley(mix, cue), 'unregistered sound ' + cue);
      playFoley(mix, cue);
      check(mix.foley.active === 1, 'same-tick overlap ' + cue);
      const data = [...mix.foley.clips.values()][0].getChannelData(0);
      const rms = Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length);
      check(rms > 0.009 && rms < 0.16 && data.every((v) => Math.abs(v) <= 1), cue + ' invalid signal ' + rms);
      samples.add(rms);
    }
    check(samples.size === Object.keys(bossCues).length, 'duplicate cues');
    return { drops: count, quest: q.title, effects: 4, sounds: samples.size };
  });
  assert.deepEqual(errors, []);
  console.log(result);
} finally {
  await browser.close();
}
