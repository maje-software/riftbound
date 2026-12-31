// Check exploration, legacy gold, gear procs, passes and ferry on a fixed seed.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign, takePicture } from './browser.mjs';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const p = await b.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('[data-class=ranger]');
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  const shot = (label) => takePicture(p, 'ng-' + label);
  const step = () =>
    p.evaluate(async () => {
      const D = __riftboundDebug;
      D.step(1 / 60, 5);
      D.render();
      const { mapFrame } = await import('/src/ui/mapFrame.js');
      mapFrame();
      mapFrame();
    });
  await step();
  await shot('start');
  const read = () =>
    p.evaluate(async () => {
      const S = await import('/src/core/scout.js'),
        { cam } = await import('/src/render/canvas.js');
      const m = document.querySelector('#mapFrame canvas').getBoundingClientRect(),
        d = document.querySelector('#damageMeter').getBoundingClientRect();
      const P = __riftboundDebug.peek();
      return {
        map: [m.x + m.width * 0.81, m.y + m.height * 0.52],
        dps: d.width > 0 && d.bottom < m.y && d.right <= m.right + 2,
        focus: S.focus()?.x,
        hero: P.player.x,
        cam: cam.x,
        debug: S.survey.debug,
        charted: Object.keys(localStorage)
          .filter((k) => k.startsWith('rift.survey.'))
          .map((k) => localStorage.getItem(k)),
      };
    });
  // First Flight deliberately hides the meter until the guide is dismissed.
  const guided = await read();
  assert.equal(guided.dps, false);
  await p.evaluate(async () => {
    const { guideAction } = await import('/src/player/firstFlight.js');
    const { renderHud, setHudNextAt } = await import('/src/ui/hud.js');
    guideAction({ op: 'hide' });
    setHudNextAt(0);
    renderHud();
  });
  await step();
  const a = await read();
  await p.mouse.click(...a.map);
  await step();
  const b1 = await read();
  await p.mouse.click(...a.map);
  await step();
  const c = await read();
  await p.keyboard.press('Space');
  await step();
  const d = await read();
  await p.keyboard.press('m');
  await step();
  await new Promise((r) => setTimeout(r, 200));
  await shot('atlas');
  async function reveal() {
    await p.keyboard.down('Shift');
    await p.keyboard.press('m');
    await p.keyboard.up('Shift');
    await step();
    await new Promise((r) => setTimeout(r, 180));
    return read();
  }
  const e = await reveal();
  await shot('land');
  const f = await reveal();
  await p.keyboard.press('Escape');
  await step();
  console.log('Camera / DPS', a.dps, a.charted.length, a.cam, b1.cam, c.cam, d.cam, e.debug, f.debug);
  assert.ok(
    a.dps && a.charted.length && b1.focus < c.focus && b1.cam < c.cam && d.cam === a.cam && !d.focus && a.hero === c.hero,
  );
  assert.ok(e.debug && !f.debug);
  assert.deepEqual(a.charted, f.charted);
  const equip = await p.evaluate(async () => {
    const { player: a, gear, state, lootState } = await import('/src/core/state.js');
    const { attributes, affinity } = await import('/src/items/attributes.js');
    const { dealSpellDamage } = await import('/src/player/combat.js');
    const { hurtPlayer } = await import('/src/player/damage.js');
    const { meltOldWallet } = await import('/src/items/loot.js');
    const { rankText } = await import('/src/ui/icons.js');
    const { TREES } = await import('/src/player/talentTrees.js');
    const text = rankText(TREES.ranger[0].tiers[0][1], 3);
    const starter = Object.entries(gear)
      .filter(([slot, it]) => it)
      .map(([slot, it]) => [slot, it.rarity]);
    for (const [id, key] of Object.entries({
      warrior: 'strength',
      mage: 'intellect',
      ranger: 'agility',
      shadowstalker: 'agility',
      necromancer: 'intellect',
      hemomancer: 'spirit',
    })) {
      const item = { stats: { crit: 0, defense: 0, haste: 0 }, equipSlot: 'chest', rarity: 'Legendary' };
      affinity(item, id);
      const stats = attributes(item.stats, id);
      if (item.bound !== id || item.primary !== key || stats.damage !== 7 || (id === 'hemomancer' && stats.healing !== 14))
        throw Error(id);
    }
    const initial = lootState.coins;
    lootState.counts = { frostCrystal: 2 };
    const war = { marks: 2 };
    meltOldWallet(war);
    meltOldWallet(war);
    gear.ring = { effect: 'gyre', stats: { haste: 15, leech: 3, damage: 8 } };
    gear.shoulders = { effect: 'hull', stats: { reduction: 5 } };
    gear.trinket = { effect: 'coral', stats: {} };
    const foe = { hp: 50000, x: a.x + 5, y: a.y };
    const hit = () => dealSpellDamage(foe, 10, 0);
    a.hp = a.max * 0.4;
    a.inv = 0;
    hurtPlayer(1, 0.1, 0, null, false);
    const hp = a.hp;
    state.skillCooldowns[2] = 5;
    for (let n = 0; n < 5; n++) hit();
    const leech = a.hp > hp,
      cd = state.skillCooldowns[2];
    for (let n = 0; n < 5; n++) hit();
    gear.trinket.effect = 'eclipse';
    for (let n = 0; n < 8; n++) hit();
    return {
      text,
      starter,
      gold: lootState.coins - initial,
      cd,
      leech,
      shell: a.shell,
      coral: a.coralUntil > state.time,
      eclipse: a.pearlUntil > state.time,
    };
  });
  console.log(equip);
  assert.equal(equip.text, 'Aimed Shot deals +21 damage.');
  assert.equal(equip.gold, 24);
  assert.ok(
    equip.starter.length > 0 && equip.starter.every(([slot, r]) => r === 'Poor' && !['head', 'shoulders'].includes(slot)),
  );
  assert.ok(equip.cd === 4 && equip.leech && equip.shell > 0 && equip.coral && equip.eclipse);
  const world = await p.evaluate(async () => {
    const D = __riftboundDebug,
      P = D.peek(),
      { arch, throne, ruins } = await import('/src/world/umbrage.js'),
      { port, dock, shrines, gate } = await import('/src/world/tide.js'),
      { collides } = await import('/src/world/collision.js');
    P.player.hp = P.player.max;
    D.teleport(arch.x, arch.y - 183);
    D.step(1 / 60, 4);
    D.render();
    const dry = (h) => !collides(h.x, h.y, 16);
    const { roads } = await import('/src/world/coast.js');
    const roadsOK = roads.map(([a, b]) =>
      Array.from({ length: 61 }, (_, n) => dry({ x: a.x + ((b.x - a.x) * n) / 60, y: a.y + ((b.y - a.y) * n) / 60 })).every(
        Boolean,
      ),
    );
    return {
      roadsOK,
      guards: P.enemies.filter((o) => o.kind === 'brine').map(dry),
      closed: !dry(arch),
      sites: [port, dock, gate, ...shrines, throne, ...ruins].map(dry),
      port,
    };
  });
  console.log(world);
  await shot('gate');
  const passage = await p.evaluate(async () => {
    const D = __riftboundDebug,
      P = D.peek(),
      { arch, rimWall } = await import('/src/world/umbrage.js'),
      { sea, port, dock } = await import('/src/world/tide.js'),
      { collides } = await import('/src/world/collision.js'),
      { defeatEnemy } = await import('/src/player/combat.js');
    for (const o of P.enemies.filter((o) => o.kind === 'brine')) {
      o.hp = 0;
      defeatEnemy(o);
    }
    const blocked = [];
    for (let y = arch.y - 500; y < arch.y + 780; y += 16) if (collides(arch.x, y, 16)) blocked.push(y);
    D.teleport(port.x, port.y);
    D.step(1 / 60, 1);
    D.interact();
    D.step(1 / 60, 3);
    D.act({ type: 'jump' });
    D.step(1 / 60, 3000);
    D.interact();
    D.step(1 / 60, 3);
    D.render();
    return {
      open: sea.unsealed,
      blocked,
      air: rimWall(arch.x, arch.y, 12, true),
      ferry: Math.hypot(P.player.x - dock.x, P.player.y - dock.y) < 40,
    };
  });
  console.log(passage);
  await shot('coast');
  // Long enough to see both turns of each boss. Simulate victories after
  // the telegraphs fire so balance changes do not affect progression checks.
  const raid = await p.evaluate(async () => {
    const D = __riftboundDebug,
      P = D.peek();
    const { rooms, sea, dock, port, shrines, gate } = await import('/src/world/tide.js');
    const { ruins, throne, rimWall } = await import('/src/world/umbrage.js');
    const { basin: centre, rx, ry, border } = await import('/src/world/gloam.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { tideFight } = await import('/src/encounters/tide.js');
    const { gear, bag } = await import('/src/core/state.js');
    gear.ring = gear.trinket = gear.shoulders = null;
    const jump = (h) => {
      D.teleport(h.x, h.y);
      D.step(1 / 60, 3);
    };
    const kill = (e) => {
      e.hp = 0;
      defeatEnemy(e);
    };
    const units = () => P.enemies.filter((e) => e.kind === 'brine' && e.hp > 0);
    const use = (h) => {
      jump(h);
      tideFight.start();
    };
    for (const e of units()) kill(e);
    for (const h of [...shrines, gate, gate, dock]) use(h);
    D.act({ type: 'jump' });
    D.step(1 / 60, 3000);
    D.interact();
    D.step(1 / 60, 3);
    if (Math.hypot(P.player.x - port.x, P.player.y - port.y) > 40) throw Error('Return crossing');
    for (const h of [...ruins, ...ruins]) use(h);
    for (let i = 0; i < 720; i++) {
      const a = (Math.PI * i) / 360,
        x = centre.x + rx * Math.cos(a) * border(a),
        y = centre.y + ry * Math.sin(a) * border(a);
      if (!rimWall(x, y, 16, true) || (!rimWall(x, y, 16) && (y > centre.y || Math.abs(x - centre.x) > 116)))
        throw Error('Rim leak');
    }
    use(throne);
    const casts = [];
    for (let i = 0; i < 4; i++) {
      const h = rooms[Math.min(2, i)];
      jump(h);
      if (i < 3) for (const e of units()) kill(e);
      else {
        D.step(1 / 60, 235);
        D.render();
      }
      const b = units().find((e) => e.index === i);
      if (!b) throw Error('Missing guardian ' + i + ' in ' + sea.mode);
      P.player.hp = P.player.max = 99999;
      P.player.inv = 0;
      for (let j = 0; j < 12; j++) {
        D.step(1 / 60, 30);
        D.render();
      }
      casts.push([b.turn, 99999 - P.player.hp]);
      kill(b);
    }
    return {
      casts,
      mode: sea.mode,
      beacons: bag.filter((o) => o.name.endsWith('Beacon of the Exiles')).length,
      stones: bag.filter((o) => o.name.endsWith('Loop of the Nameless')).length,
    };
  });
  console.log(raid);
  assert.equal(raid.mode, 'clear');
  assert.equal(raid.beacons, 1);
  assert.equal(raid.stones, 1);
  assert.ok(raid.casts.every(([turn]) => turn >= 2));
  assert.ok(raid.casts.some(([, lost]) => lost > 0));

  await p.evaluate(async () => {
    const D = __riftboundDebug,
      { openDialogue, dialogueFrame } = await import('/src/ui/dialogue.js'),
      { questById } = await import('/src/quests/journey.js'),
      { personById } = await import('/src/quests/people.js');
    const q = questById('lostwake');
    openDialogue({ who: personById('mira'), pages: q.intro, options: [{ op: 'accept', id: q.id }, { op: 'close' }] });
    D.render();
    dialogueFrame(performance.now());
  });
  await new Promise((r) => setTimeout(r, 300));
  await shot('folio');
  assert.deepEqual(errors, []);
  assert.ok(
    world.roadsOK.every(Boolean) &&
      world.closed &&
      world.guards.length === 5 &&
      world.guards.every(Boolean) &&
      world.sites.every(Boolean),
  );
  assert.ok(passage.open && passage.air && passage.ferry);
  assert.deepEqual(passage.blocked, []);
} finally {
  await b.close();
}
