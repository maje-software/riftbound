// Walk all three gates, test warning geometry and take Vaelrath through every cast on a two-player save.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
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
    const D = __riftboundDebug,
      P = D.peek(),
      a = P.player;
    const { dens, rune, aerie: w, shelter, denAt } = await import('/src/world/aerie.js');
    const { strike } = await import('/src/player/strike.js');
    const { scorched, wyrmFight } = await import('/src/encounters/wyrm.js');
    const { collides } = await import('/src/world/collision.js');
    const check = (ok, why) => {
      if (!ok) throw new Error(why + ' at ' + [a.x, a.y, w.mode, w.phase]);
    };
    const { playFoley } = await import('/src/audio/foley.js');
    const ac = new OfflineAudioContext(2, 24000 * 3, 24000);
    for (const cue of ['wyrmRoar', 'wyrmFire', 'wyrmDeath']) {
      const mix = { ac, fx: ac.createGain() };
      check(playFoley(mix, cue, {}), 'missing ' + cue);
      const clip = [...mix.foley.clips.values()][0],
        samples = clip.getChannelData(0);
      const rms = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
      check(rms > 0.009 && rms < 0.16, 'invalid ' + cue);
    }
    const step = (n) => D.step(1 / 60, n);
    const move = (x, y) => {
      D.teleport(x, y);
      D.zoomNow();
      step(3);
    };
    const use = () => {
      D.interact();
      step(6);
      D.render();
    };
    const enter = (d) => {
      move(d.gate.x, d.gate.y + 52);
      check(!collides(a.x, a.y, 16), d.name + ' entrance');
      use();
      check(denAt(a.x, a.y) === d && w.mode === 'ready', d.name + ' room');
      for (let y = d.start.y; y > d.y; y -= 16) check(!collides(d.x, y, 16), d.name + ' blocked bridge');
      check(collides(d.x + d.r + 10, d.y, 16), d.name + ' rim');
    };
    const exit = (d) => {
      move(d.x, d.y);
      use();
      check(!denAt(a.x, a.y) && w.mode === 'idle', 'reset encounter');
    };
    Object.assign(a, { level: 60, inv: 1e5, godMode: true });
    for (const d of dens.slice(0, 2)) {
      enter(d);
      for (let j = 0; j < 3; j++) {
        const b = rune(d, j);
        move(b.x, b.y);
        check(w.step === j + 1, 'bell has not rung');
        step(16);
        D.render();
      }
      check(w.mode === 'clear', 'bell trial incomplete');
      exit(d);
    }
    const d = dens[2];
    enter(d);
    move(d.x - 126, d.y + 129);
    const e = P.enemies.find((e) => e.kind === 'hearthwyrm'),
      solo = e?.max;
    check(e && w.mode === 'hunt', 'wake dragon');
    Object.assign(a, { inv: 0, max: 1000, hp: 1000, godMode: false });
    step(202);
    D.render();
    check(a.hp > 0 && a.hp < a.max, 'standing still should take breath damage');
    const hit = a.max - a.hp;
    Object.assign(a, { godMode: true, inv: 1e5 });
    const id = D.addPlayer('Bell keeper');
    const ally = P.slots.find((s) => s.id === id);
    Object.assign(ally.avatar, { x: d.x + 120, y: d.y + 164, inv: 1e5, godMode: true });
    step(12);
    check(e.max > solo * 1.7, 'party scaling');
    const seen = new Set(),
      types = new Set();
    for (const hp of [1, 0.6, 0.24]) {
      e.hp = e.max * hp;
      for (let i = 0; i < 110; i++) {
        // Run this encounter's rotation in isolation instead of ticking 83 seconds of unrelated world AI.
        for (let j = 0; j < 15; j++) {
          wyrmFight.update(1 / 60);
          wyrmFight.updateMob(e, 1 / 60);
        }
        if (!seen.has(e.cast)) {
          seen.add(e.cast);
          D.render();
        }
        for (const h of w.marks) {
          if (types.has(h.type)) continue;
          types.add(h.type);
          D.render();
          if (h.type === 'sanctum') {
            check(scorched(h, h), 'white heat should cover centre');
            for (let j = 0; j < 3; j++) check(!scorched(h, shelter(h, h.a, j)), 'ward should protect');
          }
          const at = (angle) => ({ x: h.x + Math.cos(angle) * 200, y: h.y + Math.sin(angle) * 200 });
          if (h.type === 'wave')
            check(!scorched(h, at(h.a)) && !scorched(h, at(h.a + Math.PI)) && scorched(h, at(h.a + 1)), 'both wave gaps');
          if (h.type === 'fan') check(scorched(h, at(h.a)) && !scorched(h, at(h.a + 1)), 'breath boundary');
          if (h.type === 'wheel') check(scorched(h, at(h.a + Math.PI / 3)) && !scorched(h, at(h.a + Math.PI / 6)), 'sunder lane');
        }
      }
      check(w.phase === (hp === 1 ? 1 : hp === 0.6 ? 2 : 3), 'wrong phase');
    }
    w.total = 175.99;
    step(2);
    check(w.total > 176, 'fury');
    e.buried = false;
    strike(e, 999999, 0);
    step(32);
    D.render();
    check(w.mode === 'dead', 'final wingbeat');
    step(120);
    D.render();
    check(w.mode === 'clear', 'missing return seal');
    const rewards = P.slots.map(
      (s) => s.bag.filter((i) => i.name === 'Wyrmheart Mantle' && i.equipSlot === 'cloak' && i.rarity === 'Legendary').length,
    );
    Object.assign(ally.avatar, d.gate);
    exit(d);
    return { types: [...types].sort(), rewards, hit, solo, party: e.max, casts: [...seen] };
  });
  assert.deepEqual(result.types, ['cross', 'fan', 'meteor', 'plunge', 'sanctum', 'tail', 'wave', 'wheel']);
  assert.deepEqual(result.rewards, [1, 1]);
  assert.deepEqual(errors, []);
  console.log('Bell caves and Vaelrath passed', result);
} finally {
  await browser.close();
}
