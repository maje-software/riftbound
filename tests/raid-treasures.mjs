// Browser check. Use host-owned campaign slots to check eligibility and production combat callbacks to award everything.
import assert from 'node:assert/strict';
import puppeteer, { openGame, base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
const errors = [];
try {
  const page = await openGame(browser, { classId: 'ranger', query: '?manual&seed=12345', errors });
  const serial = await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { state, player, localSlot, bag, lootState } = await import('/src/core/state.js');
    const { strike } = await import('/src/player/strike.js');
    const { canHit } = await import('/src/player/combat.js');
    const { dens, aerie: w, denAt } = await import('/src/world/bellCaves.js');
    const { wyrmFight } = await import('/src/encounters/wyrm.js');
    const { fieldLoot } = await import('/src/items/field.js');
    const { newHunts } = await import('/src/items/heirlooms.js');
    const { saveCampaign } = await import('/src/save/campaign.js');
    const { collect } = await import('/tests/collect.mjs');
    const d = dens[2],
      p = localSlot.progress;
    const check = (ok, why) => {
      if (!ok)
        throw Error(
          why +
            ' @ ' +
            JSON.stringify({
              x: player.x,
              y: player.y,
              phase: w.mode,
              n: state.time,
              coins: lootState.coins,
              history: p.treasure,
            }),
        );
    };
    const step = (n = 1) => D.step(1 / 60, n);
    const move = (place, x = 0, y = 0) => {
      D.teleport(place.x + x, place.y + y);
      D.zoomNow();
      step(3);
    };
    const dragon = () => D.peek().enemies.find((e) => e.kind === 'hearthwyrm' && e.hp > 0);
    const win = (id, gold) => {
      const e = dragon(),
        before = lootState.coins;
      check(e && canHit(e), id + ' not in combat');
      strike(e, 999999, 0);
      check(e.rewarded && p.bosses.includes(id) && lootState.coins === before + gold, id + ' missing credit');
    };
    const enter = () => {
      move(d.gate, 0, 52);
      D.interact();
      step(6);
      check(denAt(player.x, player.y) === d && w.mode === 'ready', 'gate did not open');
      move(d, -126, 129);
      check(dragon() && w.mode === 'hunt' && !canHit(dragon()), 'missing dragon warmup');
      step(189);
      win('vaelrath', 96);
      check(w.mode === 'dead', 'no seal break');
    };
    const lower = () => {
      for (let i = 0; i < 900 && w.mode !== 'hydra'; i++) wyrmFight.update(1 / 60);
      check(w.mode === 'hydra', 'no landing');
      win('vorrakai', 188);
      step(130);
      check(w.mode === 'clear', 'return seal still locked');
    };
    const leave = () => {
      move(d.start);
      // The south stair exits automatically. At the central seal E would first collect the unclaimed roll.
      step(6);
      check(w.mode === 'idle' && denAt(player.x, player.y) !== d, 'could not leave den');
    };
    const signature = () => fieldLoot().find((d) => d.item?.treasureId === 'vaelrath');
    const take = (name) => {
      check(
        fieldLoot().some((d) => d.item?.name === name),
        'missing ' + name,
      );
      collect(localSlot, (d) => d.item?.name === name);
      check(
        bag.some((it) => it.name === name),
        'pickup failed ' + name,
      );
    };
    step(6);
    player.godMode = true;
    player.inv = 1e5;
    // This personal stream wins the first Vaelrath roll and misses the first Vorrakai roll.
    (p.hunts ??= newHunts()).seed = 3;
    enter();
    check(!p.treasure?.vaelrath && !signature(), 'first clear spent a repeat bonus');
    take('Wyrmheart Mantle');
    lower();
    check(!p.treasure?.vorrakai, 'first hydra spent a repeat bonus');
    take('Heart of Three Throats');
    leave();
    enter();
    const drop = signature();
    check(drop && !drop.expires && drop.item.flourish === 'cinderscale', 'missing permanent signature');
    check(p.treasure.vaelrath.won && p.treasure.vaelrath.n === 1, 'personal draw absent');
    lower();
    check(!p.treasure.vorrakai.won && p.treasure.vorrakai.n === 1, 'Vorrakai miss');
    leave();
    enter();
    check(
      fieldLoot().filter((d) => d.item?.treasureId === 'vaelrath').length === 1 && p.treasure.vaelrath.n === 1,
      'duplicate draw',
    );
    check(
      bag.filter((it) => it.name === 'Wyrmheart Mantle').length === 1 &&
        !fieldLoot().some((d) => d.item?.name === 'Wyrmheart Mantle'),
      'duplicate mantle',
    );
    check(saveCampaign(), 'save failed');
    return drop.item.id;
  });
  await page.goto(base + '?manual&resume=1', { waitUntil: 'load' });
  await startCampaign(page, { resume: true });
  const result = await page.evaluate(async (serial) => {
    const D = window.__riftboundDebug;
    const { localSlot, addPlayer, bag, asPlayer } = await import('/src/core/state.js');
    const { strike } = await import('/src/player/strike.js');
    const { canHit } = await import('/src/player/combat.js');
    const { enemies } = await import('/src/world/map.js');
    const { newHunts } = await import('/src/items/heirlooms.js');
    const { helix: h, roomAt, zone } = await import('/src/world/helix.js');
    const { helixFight: raid, debugHelix } = await import('/src/encounters/helix.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { collect } = await import('/tests/collect.mjs');
    const p = localSlot.progress,
      active = () => enemies.filter((e) => raid.owns(e) && e.hp > 0);
    const check = (ok, why) => {
      if (!ok)
        throw Error(
          why +
            ' @ ' +
            JSON.stringify({
              step: h.step,
              mode: h.mode,
              hits: h.hits,
              locks: h.locks,
              history: p.treasure,
              alive: active().map((e) => [e.model, e.hp]),
            }),
        );
    };
    const signature = (s, id) => (s.progress.unclaimed || []).find((d) => d.item?.treasureId === id);
    D.step(1 / 60, 6);
    const back = signature(localSlot, 'vaelrath');
    check(
      p.treasure?.vaelrath?.won &&
        p.treasure.vorrakai.n === 1 &&
        back?.item.id === serial &&
        back.item.flourish === 'cinderscale',
      'reload lost a prize',
    );
    collect(localSlot, (d) => d === back);
    check(bag.some((it) => it.id === serial) && !signature(localSlot, 'vaelrath'), 'claim failed after reload');
    const crew = addPlayer('Second crew'),
      outside = addPlayer('Outside');
    for (const s of [localSlot, crew]) s.progress.skyborne = s.progress.orisonHeard = true;
    // The host wins Refraction, the Twins and Meridian. The second hero wins Molt.
    p.hunts.seed = 197;
    (crew.progress.hunts ??= newHunts()).seed = 5;
    const enter = (step) => {
      Object.assign(h, { mode: 'ready', step, shields: 0, locks: 0, caches: 0, route: 0 });
      const c = roomAt();
      for (const s of [localSlot, crew]) asPlayer(s, () => teleportTo(c.x, c.y));
      raid.update(1 / 60);
      return c;
    };
    const kill = (e) => {
      check(e && canHit(e), 'not hittable');
      strike(e, 999999, 0);
      check(e.rewarded || e.hp <= 0, 'no kill');
    };
    enter(0);
    kill(active()[0]);
    check(!p.treasure.launchCrew, 'award paid for an add');
    debugHelix({ id: 'cycle' });
    check(h.step === 1 && !p.treasure.launchCrew, 'award paid for debug skip');
    const c = enter(6);
    const relays = active().filter((e) => e.relay);
    check(c.task === 'mirror' && relays.length === 4, 'mirror objective missing');
    for (const e of relays) kill(e);
    check(!p.treasure.mirrorCrew, 'awarded prior to checkpoint');
    raid.update(1 / 60);
    check(h.step === 7 && p.treasure.mirrorCrew?.n === 1 && signature(localSlot, 'mirrorCrew'), 'mirror objective');
    check(crew.progress.treasure?.mirrorCrew?.n === 1 && !signature(crew, 'mirrorCrew'), 'mirror crew miss');
    collect(localSlot, (d) => d.item?.treasureId === 'mirrorCrew');
    check(
      bag.some((it) => it.treasureId === 'mirrorCrew'),
      'mirror reward unreachable',
    );
    enter(8);
    const [lux, umbra] = active().filter((e) => e.boss);
    kill(lux);
    check(umbra.enraged && !p.treasure.helixTwins, 'premature twin credit');
    kill(umbra);
    check(h.mode === 'lift' && p.treasure.helixTwins?.n === 1 && signature(localSlot, 'helixTwins'), 'twin victory missing');
    check(
      bag.some((it) => it.name === 'Prism of the Twins'),
      'missing normal Twins reward',
    );
    const gold = crew.lootState.coins;
    enter(5);
    kill(active().find((e) => e.boss));
    check(
      h.mode === 'district' && signature(crew, 'helixMolt') && crew.lootState.coins === gold + 360,
      'Molt crew reward missing',
    );
    check(
      crew.bag.some((it) => it.name === 'Molt’s Crucible'),
      'missing normal Molt reward',
    );
    for (const [i, site] of zone().sites.slice(0, 2).entries()) {
      teleportTo(site.x, site.y);
      check(raid.hint().includes('DISCONNECT'), 'missing district prompt');
      raid.start();
      check(Boolean(p.treasure.meridian) === !!i, 'district wrong relay');
      raid.start();
    }
    check(
      p.treasure.meridian.n === 1 && signature(localSlot, 'meridian') && crew.progress.treasure.meridian.n === 1,
      'relay duplicate or missed',
    );
    check(!Object.keys(outside.progress.treasure || {}).length && !outside.lootState.coins, 'outside paid');
    return { host: p.treasure, second: crew.progress.treasure, outside: outside.progress.treasure || {}, serial };
  }, serial);
  assert.deepEqual(errors, []);
  console.log('Raid treasure checks passed', result);
} finally {
  await browser.close();
}
