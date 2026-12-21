// Walk the nave, resolve the real telegraph boundaries and force each chapter to test reset, rewards and enrage.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((x) => x.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual&seed=12345');
  await page.waitForSelector('[data-class=ranger]');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const {
      archive: a,
      archiveDoor: door,
      archiveHall: room,
      archiveSeals: books,
      archivePoint: pt,
      archiveExit: exit,
      inArchive,
      archiveWall,
    } = await import('/src/world/archive.js');
    const { archiveFight: f, strikes, sheltered, tileDelay } = await import('/src/encounters/archive.js');
    const { player: p, slots, state } = await import('/src/core/state.js');
    const { enemies } = await import('/src/world/map.js');
    const { collides } = await import('/src/world/collision.js');
    const { defeatEnemy, dealSpellDamage } = await import('/src/player/combat.js');
    const { themeAt } = await import('/src/audio/music.js');
    const { terrainZ } = await import('/src/world/elevation.js');
    const { progress } = await import('/src/player/progress.js');
    const D = __riftboundDebug;
    const check = (ok, message) => {
      if (!ok) throw Error(message);
    };
    const tick = (n = 2) => D.step(1 / 60, n);
    const warp = (q) => {
      D.teleport(q.x, q.y);
      tick();
    };
    const use = (q) => {
      warp(q);
      check(f.hint(), 'E missing at ' + JSON.stringify(q));
      D.interact();
      tick();
    };
    const enemy = () => enemies.find((e) => e.kind === 'orryx' && e.hp > 0);
    const kill = () => {
      const e = enemy();
      e.hp = 0;
      defeatEnemy(e);
      tick();
      D.render();
    };
    const walk = (q) => {
      for (let i = 0; i < 300; i++) {
        const x = q.x - p.x,
          y = q.y - p.y;
        if (Math.hypot(x, y) < 22) {
          D.keys({});
          tick();
          return;
        }
        D.keys({ w: y < -14, a: x < -14, s: y > 14, d: x > 14 });
        tick(5);
        check(p.z === 0, 'Archive floor displaced');
      }
      throw Error('Path to ' + JSON.stringify(q) + ' blocked at ' + p.x + ',' + p.y);
    };
    check(!collides(door.x, door.y + 45, 16), 'Salt Cathedral gate blocked');
    warp({ ...door, y: door.y + 45 });
    D.render();
    D.interact();
    tick();
    check(inArchive(p) && a.mode === 'ready', 'Entry failed');
    D.render();
    check(themeAt(p.x, p.y, true) === 'archive', 'No entrance theme');
    walk(room);
    D.interact();
    tick();
    check(!enemy(), 'Closed seals skipped');
    walk(books[0]);
    D.interact();
    tick();
    D.render();
    walk(books[1]);
    D.interact();
    tick();
    check(a.seals === 3 && progress().archiveOpened, 'Seals missing');
    walk(room);
    D.interact();
    tick();
    check(a.mode === 'fight' && a.phase === 1 && a.partySize === 1, 'Pull failed');
    check(archiveWall(exit.x, exit.y, 16) && terrainZ(p.x, p.y) === 0, 'Open door or displaced floor');
    check(themeAt(p.x, p.y, true) === 'witness', 'No fight theme');
    const origin = pt(0, -112);
    for (const [x, y] of room.pillars) {
      const shadow = pt(x * 1.18, y * 1.18 + 20);
      check(archiveWall(x + room.x, y + room.y, 10) && !archiveWall(shadow.x, shadow.y, 14), 'Pillar path');
      check(sheltered(origin, shadow) && !sheltered(origin, pt(x * 0.8, y * 0.8 - 22)), 'Pillar cover');
    }
    const wave = { type: 'wave', speed: 300, ...room };
    check(strikes(wave, pt(300, 0), 1) && !strikes(wave, { ...pt(300, 0), jumpT: 0.26 }, 1), 'Jump ring');
    const tiles = { type: 'tiles', ...room, parity: 0, wait: 1, dir: 1 };
    tiles.age = tileDelay(tiles, -2) + 0.1;
    check(strikes(tiles, pt(-180, 40), 1) && !strikes(tiles, pt(300, 40), 1) && !strikes(tiles, pt(-180, 120), 1), 'Page sweep');
    check(!strikes({ ...room, type: 'hands', angle: 0, spin: 1, r: 30 }, pt(0, 30), 0), 'Safe hub');
    check(
      !strikes({ ...room, type: 'ward', r: 100 }, pt(98, 0), 0) && strikes({ ...room, type: 'ward', r: 100 }, pt(105, 0), 0),
      'Ward',
    );
    const margin={...room,type:'margin',vertical:true,r:96};
    check(strikes(margin,pt(97,0),0)&&!strikes(margin,pt(-94,430),0)&&strikes({...margin,vertical:false},pt(0,99),0),'Folding pages');
    p.godMode = true;
    for (let i = 1; i <= 3; i++) {
      const e = enemy();
      check(e.phase === i, 'Chapter ' + i);
      D.render();
      if (i !== 1) {
        const q = pt(-813, -358);
        warp(q);
        D.render();
        tick(345);
        check(
          !strikes(
            a.marks.find((m) => m.type === 'eye'),
            p,
            0,
          ),
          'Eye shelter',
        );
        warp(room);
        tick(27);
      }
      if (i === 3) {
        a.cycle = 5;
        e.clock = 0.01;
        tick();
        D.render();
        check(a.marks.filter((m) => m.type === 'ward').length === 3, 'Final wards');
        tick(335);
        D.render();
      }
      kill();
      check(a.marks.length === 0, 'Hazards persisted');
      tick(i === 3 ? 197 : 84);
    }
    (await import('/tests/collect.mjs')).collect();
    check(a.mode === 'cleared' && progress().bosses.includes('orryx'), 'Victory unavailable');
    check(
      slots[0].bag.some((i) => i.name === 'The Thirteenth Hour'),
      'Relic missing',
    );
    use(room);
    check(!inArchive(p), 'Exit failed');
    tick(4);
    use(door);
    check(a.seals === 3, 'Retry forgot volumes');
    use(room);
    const { equipRelic } = await import('/src/items/gear.js');
    equipRelic(slots[0].bag.findIndex((i) => i.effect === 'hourglass'));
    p.sigReady = state.time + 10;
    p.barrier = 0;
    for (let i = 1; i < 13; i++) dealSpellDamage(enemy(), 3, 0);
    check(!p.barrier, 'Early Thirteenth Hour proc');
    dealSpellDamage(enemy(), 3, 0);
    check(p.barrier >= p.max * 0.1 && Math.abs(p.sigReady - state.time - 8.7) < 0.0001, 'Thirteenth Hour failed');
    tick(20);
    D.render();
    a.elapsed = a.deadline;
    tick(3);
    D.render();
    check(
      a.marks.some((h) => h.type === 'erase'),
      'No midnight cast',
    );
    p.godMode = false;
    p.inv = 0;
    tick(95);
    check(state.dead, 'Midnight was survivable');
    return 'Entry, collision, books, three chapters, cover, floor, jump, wards, legendary, exit, retry and midnight passed.';
  });
  assert.deepEqual(errors, []);
  console.log(result);
} finally {
  await browser.close();
}
