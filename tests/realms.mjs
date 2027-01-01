// Flying, the sky, the caves and the high ledges: the layers, what can be reached how, and the same online.
// Needs `npm run dev` and `npm run relay`.
//   node tests/realms.mjs [baseUrl] [--relay ws://...] [--only solo|online]
import puppeteer, { openGame, relayQuery, runParts, startCampaign, wait } from './browser.mjs';

const launch = () =>
  puppeteer.launch({
    headless: 'new',
    defaultViewport: { width: 1280, height: 800 },
    protocolTimeout: 120000,
  });
const problems = [],
  check = (c, m) => {
    if (!c) problems.push(m);
  };
const open = (b, query) => openGame(b, { query, errors: problems });

async function solo(seed) {
  const b = await launch(),
    p = await open(b, `?seed=${seed}&manual`);
  await p.click('[data-class="mage"]');
  await startCampaign(p);
  const r = await p.evaluate(async () => {
    (await import('/tests/veteran.mjs')).veteranKit();
    const D = window.__riftboundDebug,
      P = D.peek(),
      me = P.player,
      dt = 1 / 60,
      out = {},
      { SKY, DEEP } = D,
      WX = D.worldDetails().width,
      WY = D.worldDetails().height,
      home = { x: D.far(1780), y: D.far(2010) };
    const prog = P.slots[0].progress,
      dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const put = (x, y) => {
      D.keys({});
      D.teleport(x, y);
      me.alt = 0;
      me.holdFly = 0;
      me.dash = 0;
      D.step(dt);
    };
    // Everything that must be reachable, and from where. A grid fill over each layer, on foot.
    const walkable = (from, box, cell = 24) => {
      // Enqueue each grid cell once. The new mainland alone has four million cells.
      const width = Math.floor(box[2] / cell) + 1;
      const offset = Math.ceil(box[1] / cell);
      const seen = new Uint8Array(width * (Math.floor(box[3] / cell) - offset + 1));
      const todo = new Uint32Array(seen.length);
      let count = 0;
      const index = (x, y) => Math.round(x / cell) + (Math.round(y / cell) - offset) * width;
      const visit = (k) => {
        if (k < 0 || k >= seen.length || seen[k]) return;
        seen[k] = 1;
        const x = (k % width) * cell,
          y = (Math.floor(k / width) + offset) * cell;
        if (D.collides(x, y, 16)) return;
        seen[k] = 2;
        todo[count++] = k;
      };
      visit(index(from.x, from.y));
      while (count) {
        const k = todo[--count],
          i = k % width;
        if (i > 0) visit(k - 1);
        if (i + 1 < width) visit(k + 1);
        visit(k - width);
        visit(k + width);
      }
      return (q) => {
        const k = index(q.x, q.y);
        for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if (seen[k + a + c * width] === 2) return true;
        return false;
      };
    };
    const m0 = P.mouths[0],
      cave = walkable({ x: m0.x, y: m0.y + DEEP + 40 }, [0, DEEP, WX, DEEP + WY]),
      land = walkable(home, [0, 0, WX, WY], 30);
    out.mouths = P.mouths.length;
    out.mouthsOnFoot = P.mouths.filter((m) => land({ x: m.x, y: m.y + 60 })).length;
    out.halls = P.halls
      .filter((h) => h.kind !== 'vault' && !cave(h.kind === 'lake' ? { x: h.x + h.r * 0.8, y: h.y } : h))
      .map((h) => h.name);
    out.vaultsOnFoot = P.halls.filter((h) => h.kind === 'vault' && cave(h)).length;
    out.ledgesOnFoot = P.ledges.filter((o) => land(o)).length;
    out.ledgeTops = P.ledges.filter((o) => !D.collides(o.x, o.y + 20, 18)).length;
    out.onSpot = [...P.ledges.map((o) => [o, 170]), ...P.mouths.map((o) => [o, 100])].filter(([o, r]) =>
      P.chests.some((c) => Math.hypot(c.x - o.x, c.y - o.y) < r && c.legacyId < 3000),
    ).length;
    out.lostMobs = P.enemies.filter((e) => e.y > SKY - 1000 && D.collides(e.homeX, e.homeY, 12)).length;
    out.chests = P.chests.filter((c) => c.legacyId >= 1000).length;
    out.badChests = P.chests.filter(
      (c) =>
        c.legacyId >= 1000 &&
        [0, 1, 2, 3].every((k) => D.collides(c.x + Math.cos(k * 1.57) * 34, c.y + Math.sin(k * 1.57) * 34, 14)),
    ).length;

    // Without the Ancient One's gift, holding jump must not grant wing flight.
    put(home.x, home.y);
    D.keys({ ' ': true });
    D.step(dt, 60);
    out.locked = !me.alt;
    D.keys({});
    prog.skyborne = true;
    me.max = me.hp = 1e5;
    P.enemies.length = 0;
    // Fly, fire down towards the cursor and cast a ward without interrupting flight. Release Space to land.
    put(home.x, home.y);
    D.keys({ ' ': true, d: true });
    D.step(dt, 70);
    out.alt = +me.alt.toFixed(2);
    out.flown = Math.round(me.x - home.x);
    me.energy = 100;
    const shots = P.projectiles.length;
    D.aim(me.x + 100, me.y);
    D.cast(0);
    D.step(dt);
    const bolt = P.projectiles.at(-1);
    out.flyingAttack = P.projectiles.length === shots + 1 && bolt.slope?.rise < 0 && me.flying && me.alt > 0.3;
    D.cast(3);
    D.step(dt);
    out.flyingWard = me.barrier > 0 && me.flying && me.alt > 0.3;
    D.keys({});
    D.step(dt, 120);
    out.landed = me.alt === 0 && me.y < WY && !D.collides(me.x, me.y, me.r);
    me.energy = 100;
    D.cast(0);
    D.step(dt);
    out.attackAgain = P.projectiles.length > shots;
    // Through the clouds, and falling back where there is no island.
    put(home.x, home.y);
    D.keys({ ' ': true });
    D.step(dt, 365);
    out.staysLow = me.y < WY && me.alt > 0.6 && me.alt < 1;
    put(home.x, home.y);
    D.keys({ 6: true, d: true });
    for (let i = 0; i < 400 && me.y < WY; i++) D.step(dt);
    out.sky = me.y > WY;
    D.render();
    const free = { x: 0, y: 0 };
    for (let i = 0; i < 4000; i++) {
      const x = 500 + ((i * 137) % (WX - 1100)),
        y = SKY + 500 + ((i * 911) % (WY - 1100));
      if (!D.collides(x, y - SKY, 48) && P.islands.every((o) => Math.hypot(o.x - x, o.y - y) > o.r * 1.1 + 60)) {
        free.x = x;
        free.y = y;
        break;
      }
    }
    put(free.x, free.y);
    out.fell = false;
    D.step(dt, 200);
    out.fell = me.y < WY && me.alt === 0 && !me.voyage && !D.collides(me.x, me.y, me.r);
    // Standing on an island, its edge holds you; from one to the next only by air.
    const isle = P.islands[0];
    put(isle.x, isle.y + 60);
    D.keys({ a: true });
    D.step(dt, 400);
    out.onIsle = me.y > SKY - 1000 && me.alt === 0 && dist(me, isle) < isle.r * 1.1;
    D.keys({});
    out.islands = P.islands.length;
    out.isleKinds = new Set(P.islands.map((o) => o.kind)).size;
    // A wind ring counts once and pushes.
    const q = P.windRings[0];
    D.teleport(q.x, q.y);
    me.alt = 0.9;
    D.keys({ ' ': true });
    D.step(dt, 3);
    out.ring = prog.rings.length === 1 && me.boost > 0;
    D.keys({});
    // Aeris.
    put(P.aeris.x, P.aeris.y + 40);
    D.interact();
    D.step(dt);
    out.aeris = !!prog.metAeris;
    // Down into a cave and up again.
    put(m0.x, m0.y + 70);
    D.interact();
    D.step(dt, 15);
    out.takeoff = !!me.dive && !me.ropeRide && me.diveT > 0 && me.diveT < 1 && me.y < WY;
    D.render();
    D.step(dt, 88);
    out.plunge = !!me.dive && me.y > DEEP && me.fallT > 0;
    D.render();
    D.step(dt, 117);
    out.down = out.takeoff && out.plunge && !me.dive && !me.fallT && me.y > DEEP - 1000 && !D.collides(me.x, me.y, me.r);
    D.render();
    D.interact();
    D.step(dt, 68);
    const perched = me.dive?.stand === 6 && me.y > DEEP;
    D.keys({ w: true });
    for (let i = 0; i < 400 && me.dive; i++) D.step(dt);
    D.keys({});
    out.up = perched && !me.dive && me.y < WY && !D.collides(me.x, me.y, me.r);
    // Flying over a chasm to a vault; rock stops flying too.
    const c = P.chasms[0],
      v = P.halls.filter((h) => h.kind === 'vault').sort((a, b) => dist(a, c) - dist(b, c))[0],
      ux = (v.x - c.x) / dist(v, c),
      uy = (v.y - c.y) / dist(v, c);
    put(c.x - ux * 190, c.y - uy * 190);
    D.moveTo(v.x, v.y);
    D.step(dt, 200);
    out.chasmWalk = dist(me, v) > 250;
    put(c.x - ux * 190, c.y - uy * 190);
    D.keys({ ' ': true });
    for (let i = 0; i < 200 && dist(me, v) > 60; i++) {
      D.moveTo(v.x, v.y);
      D.step(dt);
    }
    D.keys({});
    D.step(dt, 90);
    out.chasmFly = dist(me, v) < 260 && me.alt === 0;
    D.keys({ ' ': true, w: true });
    D.step(dt, 300);
    out.rock = me.y > DEEP - 1000;
    D.keys({});
    D.step(dt, 90);
    out.rockLand = !D.collides(me.x, me.y, me.r);
    // Crystal.
    const ve = P.veins.find((v) => P.veins.every((o) => o === v || dist(o, v) > 160));
    put(ve.x + 20, ve.y + 20);
    const before = P.slots[0].progress.mined || 0;
    D.interact();
    D.step(dt);
    D.interact();
    D.step(dt);
    out.mined = (prog.mined || 0) - before;
    // A ledge from the air.
    const l = P.ledges[0];
    put(l.x - 330, l.y);
    D.keys({ ' ': true });
    for (let i = 0; i < 200 && dist(me, l) > 50; i++) {
      D.moveTo(l.x, l.y);
      D.step(dt);
    }
    D.keys({});
    D.moveTo(null);
    D.step(dt, 120);
    out.ledge = dist(me, l) < 150 && me.alt === 0;
    // The original off-island point is above the ocean. Land there last, since swimming
    // persists across debug coordinate changes and uses different movement and interaction keys.
    put(500, SKY + 500);
    D.step(dt, 200);
    out.splash = me.y < WY && me.alt === 0 && !!me.voyage?.swim && !me.voyage.anchor;
    return out;
  });
  await b.close();
  const at = `seed ${seed}: `;
  check(r.mouths === 10 && r.mouthsOnFoot === 10, at + `cave mouths ${r.mouths}, reachable on foot ${r.mouthsOnFoot}`);
  check(!r.halls.length, at + `halls that can't be reached on foot: ${r.halls}`);
  check(
    r.vaultsOnFoot === 0 && r.ledgesOnFoot === 0,
    at + `without flying: ${r.vaultsOnFoot} vaults and ${r.ledgesOnFoot} ledges reachable`,
  );
  check(r.ledgeTops === 12, at + `only ${r.ledgeTops} ledges have room on top`);
  check(
    !r.lostMobs && !r.badChests && r.chests >= 20,
    at + `${r.lostMobs} creatures and ${r.badChests} of ${r.chests} chests stand where nobody can`,
  );
  check(!r.onSpot, at + `${r.onSpot} ledges or cave mouths stand on a chest`);
  check(r.islands >= 20 && r.isleKinds === 5, at + `${r.islands} islands of ${r.isleKinds} kinds`);
  for (const k of [
    'locked',
    'staysLow',
    'flyingAttack',
    'flyingWard',
    'landed',
    'attackAgain',
    'sky',
    'fell',
    'splash',
    'onIsle',
    'ring',
    'aeris',
    'down',
    'up',
    'chasmWalk',
    'chasmFly',
    'rock',
    'rockLand',
    'ledge',
  ])
    check(r[k], at + `${k} failed`);
  check(r.alt > 0.3 && r.flown > 300, at + `flying: height ${r.alt}, distance ${r.flown}`);
  check(r.mined === 1, at + `mined ${r.mined} times from one vein`);
  return r;
}

async function online() {
  const [b1, b2] = [await launch(), await launch()];
  const host = await open(b1, `?mp=new&seed=12345&name=Anna${relayQuery}`);
  await host.waitForFunction(() => window.__riftboundDebug.net().status === 'hosting', { timeout: 15000 });
  const room = await host.evaluate(() => window.__riftboundDebug.net().room);
  const guest = await open(b2, `?mp=${room}&name=Ben${relayQuery}`);
  await guest.waitForFunction(() => window.__riftboundDebug.net().status === 'connected', { timeout: 20000 });
  for (const p of [host, guest]) await startCampaign(p);
  await host.waitForFunction(() => window.__riftboundDebug.peek().slots[1]?.avatar.originLocked, { timeout: 20000 });
  await host.evaluate(() => {
    for (const s of window.__riftboundDebug.peek().slots) {
      s.progress.skyborne = true;
      s.avatar.hp = s.avatar.max = 1e5;
    }
  });
  await guest.waitForFunction(
    () => {
      const P = window.__riftboundDebug.peek();
      return P.player.max === 1e5 && P.slots.find((s) => !s.remote).progress.skyborne;
    },
    { timeout: 10000 },
  );
  await guest.keyboard.press('Space');
  await host.waitForFunction(() => __riftboundDebug.peek().slots[1].avatar.jumpT > 0, { timeout: 6000 });
  await host.waitForFunction(() => !__riftboundDebug.peek().slots[1].avatar.jumpT, { timeout: 6000 });
  // The guest flies up; the host sees it rise through the clouds and stay there.
  await guest.evaluate(() => {
    const keys = { 6: true, d: true };
    window.__fly = setInterval(() => window.__riftboundDebug.keys(keys), 50);
  });
  let rose = 0,
    up = null;
  for (let i = 0; i < 60; i++) {
    await wait(100);
    const v = await host.evaluate(() => {
      const g = window.__riftboundDebug.peek().slots[1].avatar;
      return { y: g.y, alt: g.alt || 0 };
    });
    rose = Math.max(rose, v.y < 48456 ? v.alt : 0);
    if (v.y > 59000) {
      up = v;
      break;
    }
  }
  check(up && rose > 0.5, `host view of the guest: rose to ${rose}, in the sky ${JSON.stringify(up)}`);
  await wait(600);
  const both = await guest.evaluate(() => window.__riftboundDebug.peek().player.y);
  check(both > 59000, `the guest was pulled back to y ${both}`);
  // Landing on the Sanctum and talking to Aeris: the E key is carried out by the host.
  await guest.evaluate(() => {
    clearInterval(window.__fly);
    window.__riftboundDebug.keys({});
  });
  await host.evaluate(() => {
    const P = window.__riftboundDebug.peek(),
      g = P.slots[1].avatar;
    g.x = P.aeris.x;
    g.y = P.aeris.y + 40;
    g.tp = (g.tp || 0) + 1;
  });
  const guestNear = (name) =>
    guest.waitForFunction(
      (name) => {
        const P = window.__riftboundDebug.peek(),
          at = name === 'aeris' ? P.aeris : P.mouths.find((m) => m.name === 'Millstone Cellar');
        return Math.hypot(P.player.x - at.x, P.player.y - at.y) < 90;
      },
      { timeout: 10000 },
      name,
    );
  await guestNear('aeris');
  await guest.evaluate(() => window.__riftboundDebug.interact());
  await guest
    .waitForFunction(() => window.__riftboundDebug.peek().slots.find((s) => !s.remote).progress.metAeris, { timeout: 10000 })
    .catch(() => {}); // the check below says what is missing
  const met = await guest.evaluate(() => {
    const P = window.__riftboundDebug.peek();
    return {
      met: !!P.slots.find((s) => s.id === window.__riftboundDebug.net().myId).progress.metAeris,
      y: P.player.y,
      alt: P.player.alt || 0,
    };
  });
  check(met.met, `the guest could not talk to Aeris: ${JSON.stringify(met)}`);
  // Into a cave.
  await host.evaluate(() => {
    const P = window.__riftboundDebug.peek(),
      g = P.slots[1].avatar;
    const cellar = P.mouths.find((m) => m.name === 'Millstone Cellar');
    g.x = cellar.x;
    g.y = cellar.y + 70;
    g.tp++;
  });
  await guestNear('cave');
  await guest.evaluate(() => window.__riftboundDebug.interact());
  const deep = await Promise.all(
    [guest, host].map(async (p) => {
      const at = () => window.__riftboundDebug.peek().slots.find((s) => s.name === 'Ben').avatar.y;
      await p.waitForFunction(
        () => {
          const a = __riftboundDebug.peek().slots.find((s) => s.name === 'Ben').avatar;
          return a.dive && a.shaftUntil && !a.ropeRide;
        },
        { timeout: 10000 },
      );
      await p
        .waitForFunction(
          () => {
            const a = __riftboundDebug.peek().slots.find((s) => s.name === 'Ben').avatar;
            return a.y > 119000 && !a.shaftUntil && !a.dive;
          },
          {
            timeout: 10000,
          },
        )
        .catch(() => {});
      return p.evaluate(at);
    }),
  );
  check(
    deep.every((y) => y > 119000),
    `the guest's cave: y ${deep}`,
  );
  const moveGuest = async (x, y) => {
    await host.evaluate(
      ([x, y]) => {
        const a = __riftboundDebug.peek().slots[1].avatar;
        Object.assign(a, { x, y, tp: (a.tp || 0) + 1, alt: 0, fallT: 0, surfaceId: '' });
      },
      [x, y],
    );
    await guest.waitForFunction(
      ([x, y]) => {
        const a = __riftboundDebug.peek().player;
        return Math.abs(a.x - x) < 5 && Math.abs(a.y - y) < 5;
      },
      { timeout: 8000 },
      [x, y],
    );
  };
  // Jump without wings or an interaction. The guest and host stay in one world on different floors.
  const mouth = await host.evaluate(() => {
    const P = __riftboundDebug.peek();
    P.slots[1].progress.skyborne = false;
    return P.mouths.find((m) => m.name === 'Millstone Cellar');
  });
  await moveGuest(mouth.x, mouth.y + 109);
  await guest.waitForFunction(() => !__riftboundDebug.peek().slots.find((s) => !s.remote).progress.skyborne);
  await guest.evaluate(() => {
    __riftboundDebug.keys({ w: true });
    __riftboundDebug.act({ type: 'jump' });
  });
  await guest.waitForFunction(() => __riftboundDebug.peek().player.shaftUntil > 0, { timeout: 10000 });
  await guest.evaluate(() => __riftboundDebug.keys({}));
  await guest.keyboard.press('m');
  await guest.waitForFunction(
    () => {
      const a = __riftboundDebug.peek().player;
      return a.y > 119000 && !a.shaftUntil && !a.fallT && document.querySelector('#frontTitle').textContent === 'Underroads';
    },
    { timeout: 10000 },
  );
  const minimap = (p) => p.$eval('#mapFrame canvas', (c) => c.getAttribute('aria-label'));
  check((await minimap(guest)) === 'Underroads minimap' && (await minimap(host)) === 'Minimap', 'split party minimaps');
  check(
    await host.evaluate(() => {
      const P = __riftboundDebug.peek(),
        s = P.slots[1];
      return P.player.y < 59000 && s.avatar.y > 119000 && !s.avatar.fallT && s.avatar.hp > 0 && s.progress.depths.length === 1;
    }),
    'guest landed on the wrong floor or received duplicate discovery credit',
  );
  await guest.keyboard.press('m');
  await host.evaluate((m) => {
    const D = __riftboundDebug;
    D.teleport(m.x, m.y + D.DEEP);
    D.interact();
  }, mouth);
  await guest.evaluate(() => __riftboundDebug.interact());
  for (const p of [host, guest])
    await p.waitForFunction(() => __riftboundDebug.peek().slots.every((s) => s.avatar.dive?.stand === 6), { timeout: 12000 });
  const leftFrom = await guest.evaluate(() => {
    __riftboundDebug.keys({ a: true });
    return __riftboundDebug.peek().player.x;
  });
  for (const p of [host, guest])
    await p.waitForFunction(
      (x) => {
        const a = __riftboundDebug.peek().slots.find((s) => s.name === 'Ben').avatar;
        return a.dive?.stand === 6 && a.x < x - 15;
      },
      { timeout: 6000 },
      leftFrom,
    );
  for (const p of [host, guest])
    await p.waitForFunction(
      async () => {
        const { maw } = await import('/src/encounters/gravemaw.js');
        return maw.mode === 'hunt' && maw.hits === 1;
      },
      { timeout: 8000 },
    );
  await host.evaluate(() => __riftboundDebug.keys({ s: true }));
  await guest.evaluate(() => {
    __riftboundDebug.keys({});
    __riftboundDebug.act({ type: 'jump' });
  });
  await guest.waitForFunction(() => __riftboundDebug.peek().player.dive?.stand === 5, { timeout: 6000 });
  await guest.evaluate(() => __riftboundDebug.keys({ w: true }));
  await guest.waitForFunction(
    () => {
      const a = __riftboundDebug.peek().player;
      return !a.dive && a.y < 59000;
    },
    { timeout: 20000 },
  );
  await guest.evaluate(() => __riftboundDebug.keys({}));
  await host.evaluate(() => __riftboundDebug.keys({}));
  await host.waitForFunction(
    async () => {
      const { maw } = await import('/src/encounters/gravemaw.js');
      const a = __riftboundDebug.peek().player;
      return maw.mode === 'sleep' && a.y > 119000 && !a.dive;
    },
    { timeout: 6000 },
  );
  await guestNear('cave');
  await guest.waitForFunction(() => document.querySelector('#mapFrame canvas').getAttribute('aria-label') === 'Minimap');
  // Both the guided launch and the stones use guest movement samples. Only the host
  // may change the floor, even though a bridge above it stays open for the host.
  const [rope, start, landing] = await host.evaluate(async () => {
    const { chasms } = await import('/src/world/chasms.js');
    const [start, landing] = chasms.find((c) => c.steps).steps;
    return [chasms.find((c) => c.launch && c.bridge).launch, start, landing];
  });
  await moveGuest(start.x, start.y);
  await guest.evaluate(() => __riftboundDebug.act({ type: 'jump' }));
  await host.waitForFunction(
    ({ x, y }) => {
      const a = __riftboundDebug.peek().slots[1].avatar;
      return !a.jumpT && !a.fallT && Math.hypot(a.x - x, a.y - y) < 3;
    },
    { timeout: 9000 },
    landing,
  );
  await moveGuest(rope.x, rope.y);
  await guest.evaluate(() => __riftboundDebug.act({ type: 'jump' }));
  await Promise.all(
    [host, guest].map((p) =>
      p.waitForFunction(
        (name) => {
          const rider = __riftboundDebug.peek().slots.find((s) => s.name === 'Ben').avatar;
          return rider.ropeRide === name && rider.shaftUntil > 0 && rider.fallT > 0;
        },
        { timeout: 9000 },
        rope.name,
      ),
    ),
  );
  for (const p of [host, guest]) {
    await p.waitForFunction(
      ({ x, y }) => {
        const a = __riftboundDebug.peek().slots.find((s) => s.name === 'Ben').avatar;
        return a.hp > 0 && !a.shaftUntil && !a.fallT && Math.hypot(a.x - x, a.y - y - __riftboundDebug.DEEP) < 3;
      },
      { timeout: 10000 },
      rope.target,
    );
  }
  await host.evaluate(() => {
    __riftboundDebug.peek().slots[1].progress.skyborne = true;
  });
  // A guest crosses the same arch by both routes. Host derives elevation from the accepted path.
  const arch = await host.evaluate(async () => (await import('/src/world/spans.js')).spans[0]);
  const { cx: x, cy: y, len } = arch;
  const walkToCentre = async () => {
    await guest.evaluate(([x, y]) => __riftboundDebug.moveTo(x, y), [x, y]);
    await host.waitForFunction(
      ([x, y]) => {
        const a = __riftboundDebug.peek().slots[1].avatar;
        return Math.hypot(a.x - x, a.y - y) < 11;
      },
      { timeout: 11000 },
      [x, y],
    );
    return host.evaluate(() => {
      const a = __riftboundDebug.peek().slots[1].avatar;
      return [a.z, a.surfaceId];
    });
  };
  await moveGuest(x - len - 28, y);
  const hi = await walkToCentre();
  await moveGuest(x, y + 127);
  const lo = await walkToCentre();
  check(hi[1] === arch.id && !lo[1] && hi[0] - lo[0] > 85, 'host sees both road levels ' + JSON.stringify({ hi, lo }));
  await moveGuest(15235, 5462);
  await guest.evaluate(() => __riftboundDebug.keys({ s: true }));
  await host.waitForFunction(() => __riftboundDebug.peek().slots[1].avatar.fallT > 0, { timeout: 9000 });
  await guest.evaluate(() => __riftboundDebug.keys({}));
  await host.waitForFunction(() => __riftboundDebug.peek().slots[1].recap?.hits?.at(-1)?.name === 'Fell into the abyss', {
    timeout: 8000,
  });
  await guest.waitForFunction(
    () => {
      const p = __riftboundDebug.peek().player;
      return p.hp > 0 && !p.fallT && Math.hypot(p.x - 15235, p.y - 5483) > 350;
    },
    { timeout: 13000 },
  );
  await b1.close();
  await b2.close();
  return { rose, met, deep };
}

await runParts({ solo: async () => [await solo(12345), await solo(77)], online });
console.log(problems.length ? 'REALMS TEST FAILED\n- ' + problems.join('\n- ') : 'Realms test passed');
process.exit(problems.length ? 1 : 0);
