// Exercise both side expeditions through their actual E prompts, including collision, loot and reset.
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 768 } });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.stack));
  await p.goto(new URL('?manual&seed=12345', base).href);
  await startCampaign(p);
  const result = await p.evaluate(async () => {
    const { wayhouseList, wayhouseWall } = await import('/src/world/wayhouses.js');
    const { refugeFight, excursion, runMarks } = await import('/src/encounters/refuges.js');
    const { enemies } = await import('/src/world/map.js');
    const { player, bag, slotById } = await import('/src/core/state.js');
    const { collides } = await import('/src/world/collision.js');
    const { pocketAt } = await import('/src/core/constants.js');
    const { defeatEnemy, canHit } = await import('/src/player/combat.js');
    const { statePlan } = await import('/src/render/stateCharts.js');
    const { progress } = await import('/src/player/progress.js');
    const { openFrontPanel, closeFrontPanel } = await import('/src/ui/frontierPanel.js');
    const { mapFrame } = await import('/src/ui/mapFrame.js');
    const d = window.__riftboundDebug,
      step = (n = 2) => d.step(1 / 60, n),
      visit = (o) => {
        d.teleport(o.x, o.y);
        step();
      };
    const check = (ok, msg) => {
      if (!ok) throw new Error(msg);
    };
    const use = (o) => {
      visit(o);
      check(refugeFight.hint(), 'Missing prompt at ' + JSON.stringify(o));
      d.interact();
      step();
    };
    const notes = [];
    const guest = d.addPlayer('Rune');
    const other = slotById(guest);
    other.avatar.godMode = true;
    const guestUse = (o) => {
      d.use(guest);
      d.teleport(o.x, o.y);
      step();
      d.interact();
      step();
      d.use(null);
    };
    player.godMode = true;
    step();
    for (const s of wayhouseList) {
      const { id, gate, exit, arena, devices } = s;
      const queue = [exit],
        seen = new Set(),
        goals = new Set([...devices, arena]);
      for (let k = 0; k < queue.length; k++) {
        const { x, y } = queue[k];
        const key = x + ':' + y;
        if (seen.has(key) || wayhouseWall(s, x, y, 22)) continue;
        seen.add(key);
        for (const o of goals) if (Math.hypot(x - o.x, y - o.y) < 24) goals.delete(o);
        if (!goals.size) break;
        for (const dx of [-24, 24]) queue.push({ x: x + dx, y }, { x, y: y + dx });
      }
      check(!goals.size, id + ' has unreachable rooms');
      check(!collides(gate.x, gate.y, 22) && !pocketAt(gate.x, gate.y), id + ' outdoor access');
      use(gate);
      d.render();
      check(pocketAt(player.x, player.y) === id && statePlan(id) === s && player.z === 0, id + ' interior');
      mapFrame();
      openFrontPanel('map');
      check(document.body.innerText.includes(s.legend), id + ' interior map');
      closeFrontPanel();
      visit(arena);
      check(!refugeFight.hint(), id + ' skipped exploration');
      for (const o of devices) use(o);
      check(excursion.lit === 3, id + ' activation');
      use(arena);
      const boss = enemies.find((e) => e.kind === 'waykeeper' && e.hp > 0);
      check(excursion.stage === 'battle' && boss?.site === id && canHit(boss), id + ' boss aggro');
      check(s.tower || excursion.power < 1, id + ' spring');
      step(90);
      d.render();
      check(runMarks.length && runMarks.every((h) => h.site === id && h.z === 0 && h.damage > 0), id + ' telegraphs');
      const first = excursion.order;
      boss.hp = Math.floor(boss.max * 0.4);
      for (let i = 0; i < 10; i++) step(30);
      check(
        boss.cast >= 3 && first !== excursion.order,
        id + ' keeper rotation ' + boss.cast + ' ' + boss.hp + ' ' + excursion.stage + ' ' + excursion.order,
      );
      d.render();
      const old = bag.length;
      boss.hp = 0;
      defeatEnemy(boss);
      step();
      d.render();
      check(excursion.stage === 'clear' && !runMarks.length && progress().bosses.includes(id), id + ' clear');
      check(bag.length === old, 'gear collected before interaction');
      (await import('/tests/collect.mjs')).collect();
      check(bag.length === old + 1 && bag[old].equipSlot === (s.tower ? 'trinket' : 'ring'), id + ' first loot');
      use(arena);
      check(
        !excursion.id && !pocketAt(player.x, player.y) && Math.hypot(player.x - gate.x, player.y - gate.y) < 30,
        id + ' return',
      );
      use(gate);
      check(excursion.lit === 0, id + ' stale activations');
      guestUse(gate);
      if (s.tower) use(devices[1]);
      guestUse(devices[0]);
      d.use(guest);
      d.teleport(arena.x + 36, arena.y);
      step();
      d.use(null);
      const before = other.bag.length;
      use(arena);
      const again = enemies.find((e) => e.kind === 'waykeeper' && e.hp > 0);
      check(again.max > boss.max, id + ' party scaling');
      again.hp = 0;
      defeatEnemy(again);
      (await import('/tests/collect.mjs')).collect(other);
      check(other.bag.length === before + 1 && bag.length === old + 1, id + ' first reward per player');
      guestUse(arena);
      visit(exit);
      check(!pocketAt(player.x, player.y) && !excursion.id, id + ' entrance leads out without a key');
      notes.push(boss.name + ' dropped ' + bag[old].name);
    }
    return notes;
  });
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Expedition checks passed', result);
} finally {
  await browser.close();
}
