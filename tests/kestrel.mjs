// Staged solo recovery, timber and rope approaches, lift and cues. The full adventure has a separate earned playthrough.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true }),
  errors = [];
try {
  const page = await openGame(browser, { classId: 'ranger', raceId: 'human', errors });
  const report = await page.evaluate(async () => {
    const { player, localSlot, state } = await import('/src/core/state.js');
    const { tower, landing, forge, kestrel, resonators, saveKestrel } = await import('/src/world/kestrel.js');
    const { bellDestination, bellDirection } = await import('/src/world/kestrelRoad.js');
    const { ROPE_TIME } = await import('/src/world/air.js');
    const { placeBell } = await import('/src/world/bellSite.js');
    const { preview, orderAt } = await import('/src/player/build.js');
    const { change, keyAt, tile, stores, deposit } = await import('/src/world/earthworks.js');
    const { answerBell, bellHere, bellHint, rewardChime } = await import('/src/player/kestrel.js');
    const { interactHint } = await import('/src/player/interact.js');
    const { queueAction } = await import('/src/core/actions.js');
    const { saveCampaign, restoreSavedCampaign, campaignData } = await import('/src/save/campaign.js');
    const { decodeCampaign } = await import('/src/save/archive.js');
    const { playFoley } = await import('/src/audio/foley.js');
    const { kestrelCues } = await import('/src/audio/kestrel.js');
    const { accept, questById, ready } = await import('/src/quests/journey.js');
    const D = __riftboundDebug;
    const check = (v, label) => {
      if (!v) throw Error(label);
    };
    const tick = (n = 2) => D.step(1 / 60, n);
    const use = (key, id) => queueAction({ type: 'kestrel', id, npc: 'kestrel-' + key });
    const go = (p) => {
      D.teleport(p.x, p.y);
      tick();
    };
    const leave = () => {
      tick();
      D.closeTalk();
      tick();
    };
    tick();
    player.godMode = true;
    const old = campaignData();
    delete old.kestrel;
    check(decodeCampaign(JSON.stringify(old)), 'can import a legacy world');
    old.kestrel = { ...saveKestrel(), lift: true };
    check(!decodeCampaign(JSON.stringify(old)), 'reject lift without support');
    const centre = tower.x,
      house = keyAt(tower.x, tower.y);
    change(house, { prop: 'wall' });
    placeBell();
    check(tower.x !== centre && tower.x === forge.x && tile(house)?.prop === 'wall', 'original build retained');
    change(house, { prop: '' });
    placeBell();
    check(tower.x === centre, 'restored default plot');
    go(landing);
    check(preview(orderAt('wall', landing.x, landing.y)).error, 'landing protected');
    deposit({ wood: 13, stone: 4, iron: 1 });
    check(!preview(orderAt('deck', landing.x, 15810)).error, 'first plank accessible');
    use('bell', 'repair');
    tick();
    check(!kestrel.bell && stores.wood === 13, 'remote repair rejected');

    // From the winch onwards use ordinary movement, construction and jumps. A preview alone misses unsupported gaps.
    const dist = (p) => Math.hypot(p.x - player.x, p.y - player.y);
    function walk(p, waypoint = () => p) {
      for (let i = 0; i < 120 && dist(p) > 12; i++) {
        const target = waypoint(),
          dx = target.x - player.x,
          dy = target.y - player.y;
        D.keys({ w: dy < -5, s: dy > 5, d: dx > 5, a: dx < -5 });
        tick(3);
      }
      D.keys({});
      check(dist(p) <= 12 && !player.fallT, 'walk to ' + JSON.stringify(p) + ' stalled at ' + [player.x, player.y]);
    }
    D.interact();
    leave();
    use('landing', 'deck');
    tick();
    const r = localSlot.progress.ringer;
    check(r.landing && r.route === 'deck' && bellDirection(player, tower, false, r)?.leg === 'planks', 'mark timber crossing');
    for (let y = 15810; y >= 15450; y -= 60) {
      const plank = orderAt('deck', landing.x, y),
        error = preview(plank).error;
      check(!error, 'plank ' + y + ' ' + error);
      queueAction({ type: 'build', ...plank });
      tick(8);
      check(tile(plank.k)?.base === 'deck', 'placed plank ' + y);
      walk({ x: landing.x, y });
    }
    walk(tower);
    check(bellHere() === 'bell' && stores.wood === 6, 'north bank after seven planks');
    check(bellDirection(player, landing, true)?.leg === 'deck', 'recognise a completed crossing without a route selection');
    walk(landing, () => bellDirection(player, landing, true).aim);
    check(bellHere() === 'landing', 'back over timber crossing');

    // A completed crossing must still allow choosing the rope and reaching the forge before repairing the bell.
    use('landing', 'rope');
    tick();
    const launch = bellDestination(player, r, false);
    check(r.route === 'rope' && launch.target, 'mark rope');
    walk(launch, () => bellDirection(player, launch, false, r).aim);
    check(interactHint().includes('ROPE'), 'rope jump prompt');
    queueAction({ type: 'jump' });
    tick(47);
    check(player.ropeRide === launch.name, 'caught the rope');
    tick(Math.ceil(ROPE_TIME * 60));
    check(!player.shaftUntil && bellDestination(player, r, false) === forge, 'rope to underroads');
    walk(forge);
    check(bellHere() === 'forge' && interactHint() === bellHint('forge'), 'reached forge below ground');
    use('forge', 'repair');
    use('forge', 'repair');
    leave();
    check(kestrel.forge && !kestrel.bell && stores.iron === 0 && stores.stone === 0, 'cave-first restore once');
    use('forge', 'ladder');
    tick();
    check(player.y === tower.y, 'ladder up');
    use('bell', 'repair');
    use('bell', 'repair');
    leave();
    check(kestrel.bell && stores.wood === 3, 'repeated repair does not draw stock');
    rewardChime();
    localSlot.progress.story.done.horse1 = 1;
    check(accept(questById('kestrel')) && ready(questById('kestrel')), 'credit an earlier clear');
    answerBell({ id: 'lift', npc: 'kestrel-bell' }, () => false);
    check(!kestrel.lift && !r.lift && resonators(r) === 1, 'failed save returns the resonator');
    use('bell', 'lift');
    tick();
    check(kestrel.lift && r.lift && resonators(r) === 0, 'built lift');
    use('bell', 'ride');
    tick(42);
    check(player.cable && player.cableRise > 45 && player.y > tower.y + 200 && player.y < landing.y - 200, 'car moving');
    tick(46);
    check(!player.cable && player.y === landing.y && !player.fallT, 'south exit');
    use('landing', 'ride');
    tick(90);
    check(!player.cable && player.y === tower.y && !player.fallT, 'north exit');
    rewardChime();
    check(saveCampaign(), 'save');
    placeBell();
    check(restoreSavedCampaign(true), 'restore');
    check(
      kestrel.lift && kestrel.forge && kestrel.bell && kestrel.depart < 0 && kestrel.rung < 0 && !player.cable,
      'restored the stations without timers',
    );
    check(localSlot.progress.ringer?.lift && resonators(localSlot.progress.ringer) === 1, 'second resonator survives');
    for (let y = 15810; y >= 15450; y -= 60) check(tile(keyAt(landing.x, y))?.base === 'deck', 'plank survives reload at ' + y);
    const ac = new OfflineAudioContext(2, 72000, 24000);
    const cues = new Set();
    for (const name of Object.keys(kestrelCues)) {
      const fx = ac.createGain(),
        rack = { ac, fx };
      fx.gain.value = 0;
      check(playFoley(rack, name) && !rack.foley, 'silenced ' + name);
      fx.gain.value = 1;
      check(playFoley(rack, name), 'missing ' + name);
      const clip = rack.foley.clips.get(kestrelCues[name]),
        samples = clip.getChannelData(0);
      let peak = 0,
        energy = 0;
      for (const v of samples) {
        peak = Math.max(peak, Math.abs(v));
        energy += v * v;
      }
      check(peak > 0.04 && peak < 0.95 && energy > 1, 'audio ' + name + ' ' + peak + ' ' + energy);
      cues.add(energy);
    }
    check(cues.size === Object.keys(kestrelCues).length, 'distinct sound effects');
    return { cues: cues.size, repairs: saveKestrel(), clock: state.time };
  });
  assert.deepEqual(errors, []);
  console.log('Kestrel Bell campaign and lift passed', report);
} finally {
  await browser.close();
}
