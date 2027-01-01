// Real menu clicks, campaign upgrades, cloth movement and host-side validation of guest requests.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const p = await browser.newPage();
  const faults = [];
  p.on('pageerror', (e) => faults.push(e.message));
  await p.goto(base + '?manual=1&seed=12345');
  await p.waitForSelector('[data-class=warrior]');
  await p.click('[data-class=warrior]');
  await startCampaign(p);
  const tick = () =>
    p.evaluate(() => {
      const D = window.__riftboundDebug;
      D.step(1 / 60, 2);
      D.render();
    });
  const right = async (selector) => {
    await p.click(selector, { button: 'right' });
    await tick();
  };
  await tick();
  await p.keyboard.press('c');
  await p.waitForSelector('#characterPanel', { visible: true });
  const cloak = '.gear-slot[data-slot=cloak]';
  assert.match(await p.$eval(cloak, (n) => n.dataset.tooltip), /Mended Roadcloak/);
  await p.click('#turnHero');
  assert.equal(await p.$eval('#turnHero', (n) => n.getAttribute('aria-pressed')), 'true');
  await right(cloak);
  assert.equal(await p.evaluate(() => window.__riftboundDebug.peek().player.look.cloak), undefined);
  await p.click(cloak);
  await p.click('#bagItems [data-equip][aria-label="Mended Roadcloak"]');
  await tick();
  await p.keyboard.press('b');
  await tick();
  assert.equal(await p.$eval('#bagSearch', (n) => n.value), '');
  await p.evaluate(async () => {
    const D = window.__riftboundDebug,
      { player: a } = D.peek();
    const { gear, bag } = await import('/src/core/state.js');
    const { grantPattern } = await import('/src/items/gear.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const { cloakShape, cloakMotif } = await import('/src/render/cloaks.js');
    function check(c, m) {
      if (!c) throw Error(m);
    }
    check(a.look.cloak.name === 'Mended Roadcloak', 'Starter cloak failed to re-equip');
    const max = a.max,
      dmg = a.shotDamage,
      chest = gear.chest;
    const mantle = grantPattern(
      { name: 'Wyrmheart Mantle', equipSlot: 'cloak', stats: { vitality: 19, attack: 8 } },
      'Legendary',
    );
    D.act({ type: 'equip', index: bag.indexOf(mantle) });
    D.step(1 / 60);
    check(
      a.max === max + 19 && a.shotDamage === dmg + 8 && chest === gear.chest && cloakMotif(a.look.cloak) === 'wyrm',
      'Cloak bonuses or appearance',
    );
    const restore = (data) => readHero(JSON.stringify(data));
    const data = restore(heroData());
    check(data.gear.cloak.name === mantle.name, 'Cloak save');
    delete data.gear.cloak;
    data.gear.chest = { ...mantle, equipSlot: 'chest', name: 'Copperleaf Cloak', enchant: 2 };
    data.bag.push({ ...mantle, equipSlot: 'chest', name: 'Mantle of the Unburnt' });
    const old = restore(data);
    check(
      old.gear.chest === null &&
        old.gear.cloak.enchant === 2 &&
        old.gear.cloak.equipSlot === 'cloak' &&
        old.bag.at(-1).equipSlot === 'cloak',
      'Legacy cloak migration',
    );
    D.act({ type: 'removeCloak' });
    D.act({ type: 'removeCloak' });
    D.step(1 / 60);
    check(
      restore(heroData()).gear.cloak === null && bag.filter((x) => x.id === mantle.id).length === 1,
      'Empty slot or duplicate',
    );
    check(chest === gear.chest && a.max === max && a.shotDamage === dmg, 'Cloak left bonuses behind');
    const rig = { dx: 0, dy: -1, wind: 1, focus: 0, trailing: 0.7, phase: 0 };
    const hems = new Set();
    for (let i = 0; i < 24; i++) {
      rig.phase = (i * Math.PI) / 12;
      const v = { a: { walkBlend: 0.5 + i / 46 }, t: i / 30, turn: i % 2, back: true, rig };
      const cloth = cloakShape(v);
      check(!cloth.drift && !cloth.weight, 'Lateral drift during northbound stride');
      hems.add(cloth.hem);
    }
    check(hems.size > 12, 'Cloak stopped breathing');
    // Exercise the real pose and canvas transforms as well as the isolated cloth calculator.
    const { gesture } = await import('/src/render/gesture.js');
    const { paintHero } = await import('/src/render/hero.js');
    const run = { ...a, classId: 'ranger', look: { cloak: mantle }, walkBlend: 1, face: 0 };
    const canvas = document.createElement('canvas'),
      g = canvas.getContext('2d');
    const move = g.moveTo.bind(g);
    // The cloak outline starts at its left clasp. Its local x axis must stay horizontal
    // and its centre must not inherit the torso's stride roll.
    let anchor;
    g.moveTo = (x, y) => {
      if (x === -14 && y === -17) anchor = g.getTransform();
      move(x, y);
    };
    gesture(run, 1, 0, false, null);
    run.x += 4;
    const east = gesture(run, 1.02, 0, false, null);
    check(!east.northbound, 'Sideways cloak locked');
    for (const [time, dy, aim] of [
      [1.04, -4, 0],
      [1.06, -4, -1.6],
      [1.45, -94, Math.PI],
      [1.49, 0, 0],
    ]) {
      run.y += dy;
      run.walkCycle += 0.95;
      const cast = { age: 0.12, slot: 0, aim };
      const pose = gesture(run, time, aim, false, cast);
      const cloth = cloakShape({ a: run, t: time, rig: pose, turn: Math.abs(Math.cos(aim)), back: aim < -1 });
      check(pose.northbound && !cloth.weight && !cloth.drift, 'Turn, shot or missed frame shifted cloth');
      anchor = null;
      paintHero(g, run, time, aim, false, cast);
      check(
        anchor && Math.abs(anchor.e) < 0.001 && Math.abs(anchor.b) < 0.001,
        'Cloak inherited lateral body motion ' + [time, anchor?.e, anchor?.b],
      );
    }
    run.x += 4;
    check(!gesture(run, 1.51, 0, false, null).northbound, 'Cloak stayed locked after turning east');
    a.level = 35;
    for (let i = 0; i < 3; i++) D.act({ type: 'talent', id: 'warrior.arms.honed-edge' });
    D.act({ type: 'openTalents' });
    D.step(1 / 60);
    D.render();
  });
  const edge = '[data-learn="warrior.arms.honed-edge"]';
  assert.match(await p.$eval(edge, (n) => n.dataset.tooltip), /Right-click/);
  await right(edge);
  await p.evaluate(async () => {
    const D = window.__riftboundDebug,
      { player: a, slots } = D.peek(),
      sk = slots[0].skills;
    const { rankOf, unspent } = await import('/src/player/talents.js');
    const edge = 'warrior.arms.honed-edge',
      deep = 'warrior.arms.deep-wounds',
      body = 'warrior.guardian.iron-body';
    function check(c, m) {
      if (!c) throw Error(m);
    }
    const act = (type, id) => {
      D.act({ type, id });
      D.step(1 / 60);
    };
    check(rankOf(edge) === 2 && sk[0].talents[0] === 2 && unspent() === 33, 'Max-rank right-click refund');
    act('closeTalents');
    for (let i = 0; i < 3; i++) act('talent', 'warrior.arms.weapon-mastery');
    act('talent', deep);
    act('refundTalent', edge);
    check(rankOf(edge) === 2 && rankOf(deep) === 1, 'Invalid refund broke tier support');
    a.foughtAt = 1e9;
    act('refundTalent', deep);
    check(rankOf(deep) === 1, 'Refund during combat');
    a.foughtAt = -99;
    act('refundTalent', deep);
    act('refundTalent', edge);
    check(!rankOf(deep) && rankOf(edge) === 1 && unspent() === 31, 'Refund after removing dependent rank');
    const max = a.max;
    act('talent', body);
    check(a.max > max, 'Health talent did not apply');
    act('refundTalent', body);
    check(a.max === max, 'Health talent bonus remained');
    const { addPlayer, asPlayer, state } = await import('/src/core/state.js');
    // Post-combat lockout elapses in the open window, without advancing the game or changing other timers.
    a.foughtAt = state.time;
    const before = state.time;
    act('openTalents');
    const summary = () => document.getElementById('talentpoints').textContent;
    check(summary().includes('6s'), 'Missing talent countdown');
    D.step(1 / 60, 180);
    act('refundTalent', edge);
    check(rankOf(edge) === 1 && summary().includes('3s'), 'Early talent refund or frozen countdown');
    D.step(1 / 60, 178);
    check(state.time === before && a.foughtAt === before && state.talentsPaused, 'Talent wait advanced the world');
    act('refundTalent', edge);
    check(!rankOf(edge) && !summary().includes('reset in'), 'Paused refund did not unlock');
    act('talent', edge);
    act('resetTalents');
    check(!rankOf(edge), 'Reset ignored the credit from the paused window');
    act('talent', edge);
    act('closeTalents');
    // A fresh fight and a live aggressor are distinct reasons for blocking a refund.
    a.foughtAt = state.time;
    act('openTalents');
    act('refundTalent', edge);
    check(rankOf(edge) === 1, 'Previous countdown carried over to a new fight');
    act('closeTalents');
    const mob = { x: a.x, y: a.y, hp: 10, ai: { state: 'combat' } };
    D.peek().enemies.push(mob);
    act('openTalents');
    D.step(1 / 60, 380);
    act('refundTalent', edge);
    check(rankOf(edge) === 1 && summary().includes('Leave combat'), 'Frozen enemy let a refund through');
    act('closeTalents');
    const { trackOpponent } = await import('/src/enemies/rest.js');
    trackOpponent(mob, null);
    act('openTalents');
    D.step(1 / 60, 380);
    act('resetTalents');
    check(!rankOf(edge), 'Nearby NPC fight prevented a safe reset');
    act('talent', edge);
    D.peek().enemies.pop();
    act('closeTalents');
    const { guestMay } = await import('/src/core/actions.js');
    const { queueAction, applyActions } = await import('/src/core/actions.js');
    const guest = addPlayer('Guest');
    guest.remote = true;
    asPlayer(guest, () => {
      const send = (type, id) => {
        check(guestMay(type), 'Guest action unavailable');
        queueAction({ type, id, classId: 'warrior' }, guest);
        applyActions();
      };
      send('character');
      send('talent', edge);
      check(rankOf(edge) === 1 && guest.gear.cloak, 'Guest setup');
      send('removeCloak');
      send('refundTalent', edge);
      check(!guest.gear.cloak && !rankOf(edge), 'Guest actions failed');
    });
    check(rankOf(edge) === 1, 'Guest changed host talents');
  });
  assert.deepEqual(faults, []);
  console.log('Cloaks, old saves, right-click refunds and guest actions passed.');
} finally {
  await browser.close();
}
