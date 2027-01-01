// Drive a real player from a river bank and sail beyond the former passage. Test actual depth, hits, resets and save data.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true }),
  errors = [];
try {
  const page = await openGame(browser, { classId: 'warrior', errors });
  await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { localSlot, player: a, bag, lootState, state } = await import('/src/core/state.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const { bridges, rivers } = await import('/src/world/rivers.js');
    const { collides } = await import('/src/world/collision.js');
    const { interactHint } = await import('/src/player/interact.js');
    const { home, steer, depart } = await import('/src/world/navigation.js');
    const { wet, sounding, chartPoint, acrossBank, address, hulk, trench } = await import('/src/world/soundings.js');
    const { sovereign, abyss } = await import('/src/world/hadal.js');
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const tick = (n) => D.step(1 / 60, n);
    const move = (keys, n) => {
      D.keys(keys);
      tick(n);
      D.keys({});
    };
    const use = () => {
      D.interact();
      tick(4);
    };
    const set = (p) => {
      Object.assign(a, address(p));
      a.tp++;
      tick(3);
    };
    const saved = () => readHero(JSON.stringify(heroData()));
    const crossing = bridges[5]; // The Hearthwater on the road from Dawn Gate.
    D.teleport(crossing.x, crossing.y);
    tick(2);
    check(!wet(a.x, a.y) && !acrossBank(a) && !interactHint().includes('ENTER WATER'), 'Dry bridge offered a swim');
    use();
    check(!a.voyage, 'Interacting on the dry bridge entered the river');
    for (const pt of rivers[1].points) {
      if (pt.x < 3700 || sounding(pt.x, pt.y) !== 12) continue;
      const x = pt.x - pt.dy * (pt.w + 32),
        y = pt.y + pt.dx * (pt.w + 32);
      if (collides(x, y, a.r) || !acrossBank({ x, y })) continue;
      D.teleport(x, y);
      tick(2);
      if (interactHint().includes('ENTER WATER')) break;
    }
    use();
    check(a.voyage?.swim && a.voyage.shore && a.voyage.floor === 12, 'Bank entry');
    move({ x: true }, 10);
    tick(45);
    const m = a.voyage.metres;
    check(m > 3 && m < 7, 'Manual dive');
    tick(25);
    check(Math.abs(a.voyage.metres - m) < 0.01, 'Released dive key must hold depth');
    move({ z: true }, 28);
    check(a.voyage.metres === 0 && a.voyage.land, 'Return to shore');
    use();
    check(!a.voyage && !collides(a.x, a.y, a.r), 'Swimmer stuck on bank');
    D.teleport(home.land.x, home.land.y);
    tick(3);
    use();
    const bank = rivers[1].points.find(
      (pt) =>
        pt.x > 3700 &&
        sounding(pt.x, pt.y) === 12 &&
        wet(pt.x, pt.y, true) &&
        acrossBank(pt, (q) => !collides(q.x, q.y, a.r), true),
    );
    check(bank, 'No navigable river bank');
    set({ x: bank.x, y: bank.y });
    check(a.voyage.land, 'No landing offered');
    use();
    check(!a.voyage && a.moored && !collides(a.x, a.y, a.r), 'Unsafe boat landing');
    D.render();
    use();
    check(a.voyage && !a.voyage.swim && a.x === bank.x && a.y === bank.y, 'Return to moored Sunfin');
    set(home);
    D.act({ type: 'helm', style: 4031 });
    D.act({ type: 'helm', style: 4096 });
    move({ a: true }, 255);
    move({ w: true }, 270);
    tick(60);
    check(chartPoint(a).y < 7500, 'Old channel boundary');
    check(saved().progress.sunfin === 4031, 'Ship design lost or malformed style accepted');
    use();
    check(a.voyage.swim, 'Open water entry');
    move({ s: true }, 75);
    D.act({ type: 'cast', slot: 1 });
    tick(5);
    check(!a.voyage.swim && a.voyage.style === 4031, 'Call ship from the surface');
    for (const p of [
      { x: -31000, y: 36000 },
      { x: -22000, y: 5700 },
    ]) {
      const b = {};
      depart(b, address(p), true);
      b.voyage.helm = true;
      check(chartPoint(b).x === p.x && chartPoint(b).y === p.y, 'Chart seam');
      let event;
      for (let i = 0; !event && i < 5700; i++) {
        event = steer(b, 0, 1 / 60);
        const q = chartPoint(b);
        check(wet(q.x, q.y, true), 'Pilot sailed over land');
      }
      check(event === 'arrived', 'Pilot failed from ' + JSON.stringify(p));
    }
    set(hulk);
    use();
    D.act({ type: 'jump' });
    tick(122);
    D.render();
    check(a.voyage.metres === 65 && abyss.pack.length, 'Missing wreck or its predator');
    const coins = lootState.coins;
    use();
    use();
    check(lootState.coins - coins === 420 && saved().progress.aurelia, 'Repeat salvage or lost reward');
    set(trench);
    tick(293);
    check(a.voyage.metres === 232 && sovereign(), 'Missing Vhoruun');
    D.act({ type: 'jump' });
    tick(410);
    check(!sovereign(), 'Leaving the trench should reset the fight');
    D.act({ type: 'jump' });
    tick(390);
    D.render();
    const hp = a.hp;
    tick(140);
    check(a.hp < hp, 'Boss attack missed a stationary diver');
    D.act({ type: 'godMode' });
    const phases = new Set();
    D.keys({ j: true });
    for (let i = 0; i < 180 && sovereign(); i++) {
      phases.add(sovereign().phase);
      if (i % 12 === 0) D.act({ type: 'cast', slot: 0 });
      tick(8);
    }
    D.keys({});
    check(phases.size === 3 && !sovereign() && abyss.rest > state.time, 'Vhoruun phases or reset');
    const award = bag.filter((i) => i.name === 'Vhoruun’s Black Sun');
    check(award.length === 1 && saved().progress.drownedStar, 'Personal trophy or saved clear');
    tick(310);
    D.act({ type: 'cast', slot: 0 });
    tick(2);
    check(Math.abs(a.voyage.resonate - state.time - 3) < 0.05, 'Black Sun cooldown');
  });
  assert.deepEqual(errors, []);
  console.log('River entry, depth hold, off-course sailing, pilot, salvage, Vhoruun and personal saves passed.');
} finally {
  await browser.close();
}
