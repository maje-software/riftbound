// Simulate a roaming pull, party scaling, shield counterplay, client hit checks, death and expiry.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('[data-class=ranger]');
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  const result = await p.evaluate(async () => {
    const D = window.__riftboundDebug,
      P = D.peek(),
      a = P.player;
    const { startTitan, endTitan, titan: t, titanFight: f } = await import('/src/encounters/titan.js');
    const { fightOf } = await import('/src/encounters/fights.js');
    const { asPlayer, localSlot, state } = await import('/src/core/state.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { scenery } = await import('/src/world/breakables.js');
    const { refugeAt } = await import('/src/world/refuges.js');
    const { waypoints } = await import('/src/world/waypoints.js');
    const { inStartingZone } = await import('/src/world/dawnGate.js');
    const { groundPoint, canReach } = await import('/src/combat/altitude.js');
    const { onGround } = await import('/src/world/layers.js');
    const { pocketAt } = await import('/src/core/constants.js');
    const { collides } = await import('/src/world/collision.js');
    const { strike } = await import('/src/player/strike.js');
    const { collect } = await import('/tests/collect.mjs');
    const { HAZARD_LISTS } = await import('/src/net/replication.js');
    const check = (ok, why) => {
      if (!ok) throw new Error(why + ' · ' + [t.mode, t.text, t.x, t.y, t.hp, t.max, t.open]);
    };
    check(!startTitan(-999, -999), 'spawn outside world');
    const e = startTitan(14300, 8400, 11) || startTitan(28500, 7900, 11);
    check(inStartingZone(a.x, a.y) && !f.marks().length && !f.names().length && !f.bar(), 'starter ward leaked Orun');
    const outside = waypoints.find((w) => w.id === 'forest');
    D.teleport(outside.x, outside.y);
    check(e && fightOf(e) === f && f.marks().length === 1, 'register titan');
    check(f.names().length === 1, 'missing Orun name outside the ward');
    check(!startTitan(e.x, e.y), 'duplicate summon');
    const x = e.x,
      y = e.y,
      solo = e.max;
    check(
      HAZARD_LISTS().some(([tag, arr]) => tag === 'Orun' && arr === t.marks),
      'network hazard registration',
    );
    D.step(1 / 60, 180);
    check(t.mode === 'roam' && Math.hypot(x - e.x, y - e.y) > 10 && !collides(e.x, e.y, e.r), 'autonomous roaming');
    D.teleport(e.x + 29, e.y);
    D.zoomNow();
    D.step(1 / 60, 1);
    check(f.bar() && t.mode === 'hunt', 'approach to challenge');
    const { frontSettings } = await import('/src/save/settings.js');
    const { cameraFor } = await import('/src/core/camera.js');
    const display = await import('/src/render/canvas.js');
    const preferred = frontSettings.cameraZoom;
    frontSettings.cameraZoom = 1.7;
    D.zoomNow();
    const frame = cameraFor(a);
    check(e.y - e.z - 225 - frame.y > 35 && a.y - a.z - frame.y < display.H * 0.73, 'cropped titan or player');
    check(frontSettings.cameraZoom === 1.7, 'framing changed the saved zoom');
    frontSettings.cameraZoom = preferred;
    D.zoomNow();
    const turn = () => {
      f.update(1 / 60);
      f.updateMob(e, 1 / 60);
    };
    const until = (fn, n = 420) => {
      for (let i = 0; i < n; i++) {
        if (fn()) return;
        turn();
      }
      check(false, 'timeout ' + fn);
    };
    const move = (p, dx = 20, dy = 0) => setSupport(Object.assign(p, { x: e.x + dx, y: e.y + dy }));
    move(a);
    Object.assign(a, { hp: 1000, max: 1000, inv: 0, godMode: false });
    strike(e, 4, 0);
    until(() => e.cast === 'fist');
    const fist = t.marks.find((h) => h.type === 'fist');
    check(fist && fist.hand && fist.wait >= 0.7 && Number.isFinite(fist.z), 'fist warning');
    D.render();
    until(() => fist.hit);
    check(a.hp > 0 && a.hp < 1000, 'fist damage');
    const afterFist = a.hp;
    const id = D.addPlayer('Conductor'),
      ally = P.slots.find((s) => s.id === id);
    move(ally.avatar, -35);
    ally.avatar.godMode = true;
    asPlayer(ally, () => strike(e, 10, 0));
    const hp = e.hp / e.max;
    turn();
    check(e.max > 1.5 * solo && Math.abs(e.hp / e.max - hp) < 1e-5, 'preserve percentage on party scaling');
    move(a);
    until(() => e.cast === 'storm');
    until(() => t.marks.some((h) => h.type === 'storm'));
    move(a, 200);
    a.inv = 0;
    D.render();
    until(() => e.open > 0);
    check(a.hp === afterFist && e.takes > 1 && e.soakedUntil > state.time, 'bait lightning and dodge');
    D.render();
    until(() => e.open === 0);
    check(e.takes < 1, 'shield re-forms');
    e.hp = e.max * 0.25;
    move(a, 50);
    until(() => e.cast === 'pulse');
    D.render();
    a.jumpT = 0.28;
    until(() => t.marks.some((h) => h.type === 'pulse' && h.hit));
    for (let i = 0; i < 10; i++) turn();
    check(a.hp === afterFist, 'jump the pulse');
    a.jumpT = 0;
    until(() => e.cast === 'cleave');
    check(t.marks.filter((h) => h.type === 'cleave').length === 3, 'last phase fan');
    D.render();

    move(a, -32);
    const clipped = t.marks.find((h) => h.type === 'cleave');
    until(() => clipped.hit);
    check(a.hp < afterFist, 'beam damage');
    a.godMode = true;
    until(() => e.cast === 'fist');
    const left = e.hand;
    until(() => e.cast === 'fist' && e.hand !== left, 90);
    check(
      t.marks.some((h) => h.type === 'fist' && !h.hit && h.hand === -left),
      'second fist has a fresh warning',
    );
    D.render();
    until(() => e.cast === 'storm');
    move(a, 300);
    move(ally.avatar, -300);
    until(() => t.marks.some((h) => h.type === 'storm' && h.hit));
    check(!e.open && e.takes < 1, 'missed lightning leaves armour intact');

    const tree = scenery.find(
      (o) =>
        o.tree && !o.retired && o.hp && canReach(o, o, 'area') && onGround(o) && !pocketAt(o.x, o.y) && !refugeAt(o.x, o.y, 40),
    );
    const smash = () => ({ ...groundPoint(tree.x, tree.y), type: 'fist', age: 0, wait: 0.05, life: 0.38, r: 96, damage: 0.4 });
    t.marks.push(smash());
    f.guestTick(0.06);
    check(tree.hp > 0, 'guest must not break scenery');
    t.marks.push(smash());
    f.update(0.06);
    check(tree.hp === 0, 'host fist must break scenery');

    f.reset();
    check(t.mode === 'roam' && t.marks.length === 0 && e.hp === solo && !f.bar(), 'wipe reset');
    move(a);
    move(ally.avatar);
    const medicId = D.addPlayer('Medic'),
      medic = P.slots.find((s) => s.id === medicId);
    move(medic.avatar);
    medic.avatar.godMode = true;
    strike(e, 10, 0);
    asPlayer(ally, () => strike(e, 17, 0));
    for (let i = 0; i < 245; i++) turn();
    check(e.max > solo * 2, 'present support member counts towards party');
    const lateId = D.addPlayer('Spectator'),
      spectator = P.slots.find((s) => s.id === lateId);
    move(spectator.avatar, 120);
    const cast = { type: 'storm', x: e.x, y: e.y, z: e.z, wait: 0.05, age: 0, life: 0.4, r: 78, damage: 0.25 };
    t.marks.push(cast);
    Object.assign(a, { hp: 1000, inv: 0, godMode: false });
    spectator.avatar.godMode = true;
    f.guestTick(0.06);
    check(cast.hit && a.hp < 1000 && e.open === 0, 'client hits only, no authority on shield');
    strike(e, 10, 0);
    asPlayer(ally, () => strike(e, 17, 0));
    turn();
    strike(e, e.max * 10, 0);
    check(t.mode === 'slain' && t.clock > 2 && !f.marks().length && !t.marks.length, 'slain');
    D.render();
    const ring = (i) => i.name === "Stormbreaker's Coil";
    for (const s of [localSlot, ally, medic]) {
      check(s.progress.bosses.includes('orun') && s.progress.unclaimed.some((d) => d.item && ring(d.item)), 'personal loot');
      collect(s);
      check(s.bag.some(ring), 'pickup ring');
    }
    check(!spectator.progress.bosses.includes('orun'), 'spectator loot');
    const next = startTitan(x, y, 45);
    check(next.max > solo, 'higher level');
    endTitan();
    D.step(1 / 60, 2);
    check(!next.hp && !f.marks().length && !P.enemies.some((m) => m.kind === 'riftTitan'), 'clean expiry');
    return { solo, higher: next.max, afterFist };
  });
  assert.deepEqual(errors, []);
  console.log('Stormbreaker passed', result);
} finally {
  await browser.close();
}
