// Both armies, neutral passage, command actions, capture rewards, flooded crossings and split parties.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1344, height: 800 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await page.goto(base + '?manual&seed=12345');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const { disputes, disputeState, disputeAt, disputeSolid, bridgeOpen } = await import('/src/world/disputes.js');
    const { enemies } = await import('/src/world/map.js');
    const { player, state, slots, lootState } = await import('/src/core/state.js');
    const { disputeFight } = await import('/src/encounters/disputes.js');
    const { serviceOf } = await import('/src/player/service.js');
    const { canHit } = await import('/src/player/combat.js');
    const { strike } = await import('/src/player/strike.js');
    const { collides } = await import('/src/world/collision.js');
    const { civicAnswer } = await import('/src/player/civic.js');
    const { crossings } = await import('/src/world/states.js');
    const { pocketAt } = await import('/src/core/constants.js');
    const d = window.__riftboundDebug,
      step = (n = 1) => d.step(1 / 60, n);
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const units = (id) => enemies.filter((e) => e.kind === 'company' && e.hp > 0 && disputeAt(e.x, e.y) === id);
    const visit = (p) => {
      d.teleport(p.x, p.y);
      step(2);
    };
    const interact = () => {
      d.interact();
      step(2);
    };
    const { isle, weir } = disputes,
      ds = disputeState;
    const origin = { x: player.x, y: player.y };
    const war = serviceOf(slots[0].progress);
    player.godMode = true;
    step(130);
    check(ds.isle.meter > 0 && ds.weir.meter > 0 && !units('isle').length, 'offscreen fronts');
    for (const f of [isle, weir]) {
      for (const at of [...Object.values(f.landings), ...Object.values(f.exits), ...f.sites.slice(0, 5)]) {
        check(disputeAt(at.x, at.y) === f.id && pocketAt(at.x, at.y) === f.id, 'zone not recognized ' + f.id);
        check(!collides(at.x, at.y, player.r), 'blocked ' + f.id + ' ' + JSON.stringify(at));
      }
      for (const o of f.obstacles) check(collides(o.x, o.y, 13), 'decorative obstacle');
      for (let dx = -1250; dx < 1250; dx += 18) check(!collides(f.x + dx, f.y, 13), 'blocked main crossing ' + f.id);
    }
    const embark = crossings.find((c) => c.zone === 'isle' && c.side === 'sun');
    visit(embark);
    civicAnswer({ id: 'deploy', npc: 'civic-' + embark.id });
    step();
    check(disputeAt(player.x, player.y) === 'isle', 'fleet deployment failed');
    check(units('isle').length >= 8 && units('isle').every((e) => !canHit(e)), 'neutral enemies or no soldiers');
    visit(isle.sites[0]);
    interact();
    check(!ds.isle.planted && disputeFight.status().includes('Observer'), 'neutral banner');
    step(140);
    d.render();
    check(
      units('isle').some((e) => e.hp < e.max),
      'no battle',
    );
    war.side = 'sun';
    step(2);
    check(
      units('isle').every((e) => canHit(e) === (e.side === 'moon')),
      'ally targeting',
    );
    visit(isle.sites[2]);
    interact();
    check(!ds.isle.rounds.some((q) => q.manual), 'enemy battery');
    visit(isle.sites[1]);
    check(disputeFight.hint().includes('broadside'), 'no battery prompt');
    interact();
    interact();
    check(ds.isle.rounds.filter((q) => q.manual).length === 2, 'battery cooldown');
    d.render();
    step(225);
    check(!ds.isle.rounds.some((q) => q.manual), 'shell leak');
    visit(isle.sites[0]);
    const enemy = units('isle').find((e) => !e.friend);
    check(enemy, 'no hostile reserves');
    strike(enemy, 1e5, 0);
    check(enemy.hp <= 0 && war.renown > 0, 'company kill');
    const before = lootState.coins;
    ds.isle.meter = 0;
    ds.isle.owner = null;
    interact();
    check(ds.isle.planted === 'sun', 'failed to rally marines');
    step(620);
    check(ds.isle.owner === 'sun' && lootState.coins >= before + 8, 'capture reward');
    visit(isle.sites[3]);
    player.hp = player.max * 0.25;
    interact();
    check(player.hp >= player.max * 0.7, 'infirmary');
    const guest = d.addPlayer('Sapper');
    d.use(guest);
    visit(weir.sites[1]);
    const last = ds.weir.flow;
    interact();
    check(ds.weir.flow !== last && !bridgeOpen(last) && bridgeOpen(1), 'slew gates');
    check(units('isle').length && units('weir').length, 'split party');
    const open = weir.bridges[ds.weir.flow];
    visit(open);
    interact();
    check(
      units('weir').some((e) => e.side === 'sun' && e.role === 'captain'),
      'escort did not spawn',
    );
    ds.weir.flowUntil = state.time + 0.01;
    step(3);
    const swept = slots.find((s) => s.id === guest).avatar;
    check(Math.abs(swept.x - weir.x) > 400 && !disputeSolid('weir', swept.x, swept.y, swept.r), 'stranded in flood');
    check(collides(open.x, open.y, 13) && !collides(weir.x, weir.y, 13), 'dry and flooded bridge collision');
    d.use(null);
    visit(weir);
    step(75);
    d.render();
    check(!units('isle').length && units('weir').length, 'abandoned fronts');
    war.side = 'moon';
    step();
    check(
      units('weir').every((e) => canHit(e) === (e.side === 'sun')),
      'changed allegiance',
    );
    visit(weir.sites[2]);
    interact();
    check(ds.weir.guns[1] > state.time, 'moon sluice');
    visit(origin);
    d.use(guest);
    visit(origin);
    d.use(null);
    check(!units('weir').length, 'orphaned units');
    return { renown: war.renown, controller: ds.isle.owner };
  });
  assert.deepEqual(errors, []);
  console.log('Disputed territories passed', result);
} finally {
  await browser.close();
}
