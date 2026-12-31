// Rivers, bridges, Hearthmere and tree sprites, on several maps. Needs `npm run dev`. Usage: node tests/land.mjs
import puppeteer, { base } from './browser.mjs';

const browser = await puppeteer.launch({ headless: 'new', defaultViewport: { width: 1280, height: 800 } });
const problems = [];
const check = (ok, text) => {
  if (!ok) problems.push(text);
};

async function open(seed) {
  const page = await browser.newPage();
  page.on('pageerror', (e) => problems.push(`seed ${seed}: page error ${e.message}`));
  await page.goto(`${base}?seed=${seed}&manual=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__riftboundDebug);
  return page;
}
// ---- The map: nothing in water, everything reachable, no sprite cut off ----
for (const seed of [12345, 999, 4242]) {
  const page = await open(seed);
  const r = await page.evaluate(async () => {
    const D = __riftboundDebug,
      L = D.land(),
      P = D.peek(),
      bad = [];
    const spots = [
      ...L.waypoints.filter((o) => o.y < D.worldDetails().height).map((o) => ['waypoint ' + o.name, o]),
      ...L.discoveries.map((o) => ['discovery ' + o.id, o]),
      ...P.chests
        .filter((o) => o.legacyId < 1000 || (o.legacyId >= 4000 && o.y < D.worldDetails().height) || o.legacyId === undefined)
        .map((o, i) => ['chest ' + (o.legacyId ?? i) + ' at ' + [o.x, o.y], o]), // Flying and underground chest access is covered by tests/realms.mjs.
      ...L.npcs.map((o) => [o.name, o]),
      ...L.traders.map((o) => ['trader ' + o.name, o]),
      ...L.sites.map((o) => [o.name, o]),
      ['altar', P.startingBloodAltar],
      ['arena', P.arena],
      ['NULL', P.voidEncounter],
      ['Matriarch', window.__riftboundDebug.den],
      ['dungeon gate', window.__riftboundDebug.dungeonDetails().entrance],
      ['player', P.player],
    ];
    for (const [name, o] of spots) if (L.inWater(o.x, o.y, 14)) bad.push(name + ' stands in water');
    for (const e of P.enemies)
      if (L.inWater(e.x, e.y, 10) || L.inCity(e.x, e.y))
        bad.push(`${e.kind} at ${Math.round(e.x)},${Math.round(e.y)} starts in water or in the city`);
    // Drawing a creature reads its kind (render/wildlings.js): one without stops every frame there, and the view breaks.
    for (const e of P.enemies)
      if (typeof e.kind !== 'string')
        bad.push(
          `a creature without a kind at ${Math.round(e.x)},${Math.round(e.y)}${e.guardId ? ' (guard of chest ' + e.guardId + ')' : ''}`,
        );
    for (const c of P.cows)
      if (L.inWater(c.x, c.y, 10) || L.inCity(c.x, c.y))
        bad.push(`cow at ${Math.round(c.x)},${Math.round(c.y)} starts in water or in the city`);
    for (const [name, list] of [
      ['tree', L.trees],
      ['scenery', L.wildDecor],
      ['chest', P.chests],
    ])
      for (const o of list)
        if (!L.landClear(o.x, o.y, 20))
          bad.push(`${name} at ${Math.round(o.x)},${Math.round(o.y)} is in water, on a road or in the city`);
    // Walk the whole map from the start, like a player (radius 14) would.
    // worldDetails().width only covers the mainland. A Vesperra coordinate
    // would index a different mainland tile one row down in that grid.
    const { world } = await import('/src/core/constants.js');
    const { sea, port, dock } = await import('/src/world/tide.js');
    const S = 20,
      cols = Math.ceil(world.w / S),
      rows = Math.ceil(world.h / S),
      seen = new Uint8Array(cols * rows),
      todo = [];
    const visit = (i, j) => {
      if (i < 0 || j < 0 || i >= cols || j >= rows || seen[j * cols + i]) return;
      seen[j * cols + i] = 1;
      if (L.collides(i * S, j * S, 14)) return;
      seen[j * cols + i] = 2;
      todo.push([i, j]);
    };
    visit(Math.round(P.player.x / S), Math.round(P.player.y / S));
    const flood = () => {
      while (todo.length) {
        const [i, j] = todo.pop();
        visit(i + 1, j);
        visit(i - 1, j);
        visit(i, j + 1);
        visit(i, j - 1);
      }
    };
    flood();
    // The ferry is a way across too: from a jetty that was reached, walk on from the other.
    const reached = (x, y, within) => {
      const x0 = Math.max(0, Math.ceil((x - within) / S)),
        y0 = Math.max(0, Math.ceil((y - within) / S));
      for (let j = y0; j < rows && j * S <= y + within; j++)
        for (let i = x0; i < cols && i * S <= x + within; i++) if (seen[j * cols + i] === 2) return true;
      return false;
    };
    for (const f of [...L.ferries, { ...port, to: dock }]) {
      if (!reached(f.x, f.y, 60)) continue;
      visit(Math.round(f.to.x / S), Math.round(f.to.y / S));
      flood();
    }
    if (!L.ferries.length) bad.push('the ferry to Gullrest Isle is missing');
    if (!reached(port.x, port.y, 60) || !reached(dock.x, dock.y, 60)) bad.push('Vesperra ferry unreachable');
    // The new Shadow Wastes cache beyond Nightgate must become reachable only
    // after the watch falls. Re-open the tested frontier without seeding a new path.
    const { arch, depth, throne } = await import('/src/world/umbrage.js');
    const sealed = [];
    for (const [name, o] of spots) {
      if (depth(o.x, o.y) < 1) {
        sealed.push([name, o]);
        if (reached(o.x, o.y, 45)) bad.push(name + ' bypassed Nightgate');
      } else if (!reached(o.x, o.y, 45)) bad.push(name + ' cannot be reached on foot at ' + [o.x, o.y]);
    }
    sea.unsealed = true;
    for (let y = arch.y - 420; y <= arch.y + 420; y += S) {
      const i = Math.round(arch.x / S),
        j = Math.round(y / S);
      if (seen[j * cols + i] !== 1 || seen[(j - 1) * cols + i] !== 2) continue;
      seen[j * cols + i] = 0;
      visit(i, j);
      break;
    }
    flood();
    for (const [name, o] of [...sealed, ['Sunken Crown', throne]])
      if (!reached(o.x, o.y, 45)) bad.push(name + ' blocked after Nightgate opened');
    sea.unsealed = false;
    for (const road of L.roads)
      for (const p of road.points)
        if (
          L.collides(p.x, p.y, 14) &&
          Math.hypot(p.x - L.CITY.x, p.y - L.CITY.y) > 80 &&
          !P.strongholds.some((s) => Math.hypot(p.x - s.x, p.y - s.y) < 300)
        )
          bad.push(`road blocked at ${Math.round(p.x)},${Math.round(p.y)}`);
    for (const b of L.bridges)
      if (!reached(b.x, b.y, 25)) bad.push(`bridge at ${Math.round(b.x)},${Math.round(b.y)} cannot be reached`);
    // Through traffic stays outside the new walls. Do not clear the Southern Road
    // by leaving a second way out of a starter ward beside its Dawn Gate.
    const { wards, insideWard } = await import('/src/world/dawnGate.js');
    const { segmentHitsCircle } = await import('/src/core/math.js');
    for (const w of wards) {
      const { gate, sections } = w;
      let gaps = 0;
      for (const [i, a] of sections.entries()) {
        if (!L.collides((a.x + a.x2) / 2, (a.y + a.y2) / 2, 14)) bad.push(w.home + ' has a walk-through wall');
        const b = sections[(i + 1) % sections.length];
        if (Math.hypot(b.x - a.x2, b.y - a.y2) < 0.01) continue;
        gaps++;
        if (Math.hypot((b.x + a.x2) / 2 - gate.x, (b.y + a.y2) / 2 - gate.y) > 0.01)
          bad.push(w.home + ' has a gap away from its gate');
      }
      if (gaps !== 1 || L.collides(gate.x, gate.y, 14) || !reached(gate.x, gate.y, 25)) bad.push(w.home + ' gate blocked');
      const trapped = (x, y, r = 14) =>
        Math.abs(x - w.x) < w.width + 300 &&
        Math.abs(y - w.y) < Math.max(w.north, w.south) + 300 &&
        sections.some((s) => segmentHitsCircle(s.x, s.y, s.x2, s.y2, x, y, s.r + r));
      for (const e of [...P.enemies, ...P.cows])
        if (trapped(e.x, e.y, e.r) || trapped(e.homeX, e.homeY, e.r))
          bad.push(`${e.kind || 'cow'} spawns inside ${w.home}'s wall at ${e.x},${e.y}`);
      if (w.home === 'cairn' || w.home === 'glade')
        for (const road of L.roads)
          if (road.points.some((p) => insideWard(w, p))) bad.push('trade road runs through ' + w.home);
    }
    // The village where every new human starts, seen from the hero (nothing has moved the camera with ?manual), then the count.
    (await import('/src/core/camera.js')).followPlayer();
    D.render();
    return { bad, trees: L.trees.length, scenery: L.wildDecor.length, cut: D.land().cutSprites, spots: spots.length };
  });
  console.log(
    `seed ${seed}: ${r.spots} places reachable, ${r.trees} trees, ${r.scenery} scenery, ${r.cut} cut sprites, ${r.bad.length} problems`,
  );
  for (const b of r.bad.slice(0, 12)) problems.push(`seed ${seed}: ${b}`);
  check(r.cut === 0, `seed ${seed}: ${r.cut} tree or scenery sprites are cut off at the edge`);
  await page.close();
}
// ---- Walking, dashing, enemies, healing, trading ----
const page = await open(12345);
const r = await page.evaluate(async () => {
  const hud = async () => {
    await new Promise((ok) => setTimeout(ok, 130));
    D.step(dt);
  }; // the HUD refreshes 10 times a second
  const D = __riftboundDebug,
    L = D.land(),
    dt = 1 / 60,
    out = {};
  D.start();
  const P = D.peek(),
    me = P.player;
  P.enemies.length = 0;
  const tough = () => {
    me.max = me.hp = 1e5;
  };
  // Walk at the middle of every river from both banks, away from bridges: never wet, never across.
  const walk = (x, y, dx, dy, dash) => {
    D.teleport(x, y);
    D.moveTo(x + dx, y + dy);
    let wet = false;
    for (let i = 0; i < Math.max(150, Math.ceil(Math.hypot(dx, dy) / 2.6)); i++) {
      if (dash && i % 40 === 5) D.dash();
      D.step(dt);
      wet ||= L.inWater(me.x, me.y, me.r - 1);
    }
    return { wet, gone: Math.hypot(me.x - x, me.y - y) };
  };
  out.crossed = [];
  tough();
  for (const river of L.rivers)
    for (let i = 12; i < river.points.length - 12; i += 9) {
      const p = river.points[i];
      if (p.x < 200 || p.y < 200 || p.y > 32800 || L.bridges.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < 260)) continue;
      for (const s of [-1, 1]) {
        const x = p.x - p.dy * s * (p.w + 40),
          y = p.y + p.dx * s * (p.w + 40);
        if (L.collides(x, y, me.r)) continue;
        const w = walk(x, y, p.dy * s * 2 * (p.w + 40), -p.dx * s * 2 * (p.w + 40), i % 2);
        if (w.wet) out.crossed.push([river.name, Math.round(p.x), Math.round(p.y)]);
      }
    }
  out.bridges = L.bridges
    .map((b) => walk(b.x - b.ax * (b.long + 25), b.y - b.ay * (b.long + 25), b.ax * 2 * (b.long + 25), b.ay * 2 * (b.long + 25)))
    .map((w, i) => w.gone > L.bridges[i].long * 2 && !w.wet);
  const b = L.bridges[6],
    side = walk(b.x, b.y, -b.ay * 160, b.ax * 160);
  out.fellOff = side.wet || side.gone > 60;
  // An enemy on the other bank comes over the bridge, also a dogmonkey.
  for (const kind of ['prairieProwler', 'dogmonkey']) {
    P.enemies.length = 0;
    tough();
    D.teleport(b.x + b.ax * 190 - b.ay * 190, b.y + b.ay * 190 + b.ax * 190);
    const x = b.x - b.ax * 190 - b.ay * 190,
      y = b.y - b.ay * 190 + b.ax * 190;
    const e = {
      kind,
      x,
      y,
      homeX: x,
      homeY: y,
      hp: 500,
      max: 500,
      r: 16,
      speed: 150,
      hit: 0,
      slow: 0,
      attackIn: 0,
      windup: 0,
      arrival: 0,
      respawn: 0,
      homePatrolIndex: 0,
      ai: { state: 'combat', returnX: x, returnY: y, aggroRadius: 900, leashDistance: 900, combatSpeed: 1.2, returnSpeed: 1.5 },
    };
    P.enemies.push(e);
    let wet = false;
    for (let i = 0; i < 420; i++) {
      D.step(dt);
      wet ||= L.inWater(e.x, e.y);
    }
    out[kind] = { wet, near: Math.hypot(e.x - me.x, e.y - me.y) < 80 };
  }
  // Hearthmere: a chasing enemy gives up, wounds heal, the trader trades.
  P.enemies.length = 0;
  D.teleport(L.CITY.x + L.CITY.r + 90, L.CITY.y + 10);
  const wolf = {
    kind: 'stalker',
    x: L.CITY.x + L.CITY.r + 200,
    y: L.CITY.y,
    homeX: L.CITY.x + L.CITY.r + 200,
    homeY: L.CITY.y,
    hp: 500,
    max: 500,
    r: 15,
    speed: 80,
    hit: 0,
    slow: 0,
    respawn: 0,
    homePatrolIndex: 0,
    ai: { state: 'idle', returnX: null, returnY: null, aggroRadius: 430, leashDistance: 620, combatSpeed: 1.3, returnSpeed: 1.5 },
  };
  P.enemies.push(wolf);
  D.step(dt, 5);
  out.chases = wolf.ai.state;
  D.teleport(L.CITY.x + L.CITY.r - 200, L.CITY.y);
  D.step(dt, 240);
  out.givesUp = wolf.ai.state !== 'combat' && !L.inCity(wolf.x, wolf.y);
  P.enemies.length = 0;
  me.max = 100;
  me.hp = 40;
  D.step(dt, 300);
  out.healed = me.hp;
  D.teleport(D.far(700), D.far(3000));
  me.hp = 40;
  D.step(dt, 300);
  out.healedOutside = me.hp;
  const t = L.traders[1];
  D.teleport(t.x, t.y + 20);
  await hud();
  out.region = document.getElementById('frontRegion').textContent;
  out.hint = document.getElementById('hint').textContent;
  D.interact();
  D.step(dt);
  out.shop = document.body.innerText.includes('Gravewalker');
  D.closeShop();
  D.step(dt);
  return out;
});
console.log(JSON.stringify(r));
check(!r.crossed.length, 'the player got into the water at ' + JSON.stringify(r.crossed.slice(0, 5)));
check(
  r.bridges.every(Boolean),
  'bridges that cannot be crossed: ' +
    r.bridges
      .map((ok, i) => (ok ? '' : i))
      .filter(String)
      .join(),
);
check(!r.fellOff, 'walked off the side of a bridge');
for (const kind of ['prairieProwler', 'dogmonkey'])
  check(r[kind].near && !r[kind].wet, `${kind} did not come over the bridge: ${JSON.stringify(r[kind])}`);
check(r.chases === 'combat' && r.givesUp, 'an enemy kept chasing a player inside Hearthmere');
check(r.healed > 55 && r.healedOutside < 45, `healing in the city: ${r.healed}, outside: ${r.healedOutside}`);
check(r.hint.includes('MARLO') && r.shop, `the city trader does not trade (hint "${r.hint}")`);
check(r.region.includes('HEARTHMERE'), 'the region name does not show the city');
await browser.close();
if (problems.length) {
  console.error('LAND TEST FAILED\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('Land test passed: rivers block, bridges carry, the city is safe, nothing is cut off');
