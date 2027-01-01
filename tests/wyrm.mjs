// Exercise the three gates, waiting players, warning geometry and Vaelrath's full co-op rotation.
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
    const D = __riftboundDebug,
      P = D.peek(),
      a = P.player;
    const { dens, rune, aerie: w, shelter, denAt } = await import('/src/world/bellCaves.js');
    const { strike } = await import('/src/player/strike.js');
    const { canHit } = await import('/src/player/combat.js');
    const { asPlayer, state } = await import('/src/core/state.js');
    const { scorched, wyrmFight } = await import('/src/encounters/wyrm.js');
    const { collides } = await import('/src/world/collision.js');
    const check = (ok, why) => {
      if (!ok) throw new Error(why + ' at ' + [a.x, a.y, w.mode, w.phase]);
    };
    const { playFoley } = await import('/src/audio/foley.js');
    const ac = new OfflineAudioContext(2, 24000 * 3, 24000);
    for (const cue of ['wyrmRoar', 'wyrmFire', 'wyrmDeath', 'threeThroats', 'kilnBreak', 'rockBreak', 'lash']) {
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
    const collect = (await import('/tests/collect.mjs')).collect;
    const exit = (d) => {
      collect();
      move(d.x, d.y);
      use();
      check(!denAt(a.x, a.y) && w.mode === 'idle', 'reset encounter');
    };
    Object.assign(a, { level: 60, inv: 1e5, godMode: true });
    const id = D.addPlayer('Bell keeper');
    const ally = P.slots.find((s) => s.id === id);
    const joinAtStair = (d, s) => {
      Object.assign(s.avatar, d.gate);
      asPlayer(s, wyrmFight.start);
      check(s.avatar.x === d.start.x && s.avatar.y === d.start.y, 'late entry');
      Object.assign(s.avatar, { godMode: false, inv: 0, max: 1000, hp: 1000 });
    };
    // Run the client-side impact path after entry protection expires. Both the
    // cross and White Heat would hit the southern stair without the floor check.
    const impact = (d, type) => {
      const h = { type, x: d.x, y: d.y, a: 0, wait: 0.01, age: 0, life: 0.32, r: 36, dmg: 20 };
      check(scorched(h, ally.avatar), 'probe must cover the waiting player');
      w.marks.push(h);
      wyrmFight.guestTick(1 / 60);
      check(h.hit, 'probe did not fire');
      // Remove only this injected hit, so the rotation check examines real sanctums.
      w.marks.splice(w.marks.indexOf(h), 1);
    };
    const edge = (d) => d.y + d.r - ally.avatar.r;
    const waitOnStair = (d, type) => {
      joinAtStair(d, ally);
      for (const y of [d.start.y, d.y + d.r, edge(d) + 1]) {
        ally.avatar.y = y;
        impact(d, type);
        check(ally.avatar.hp === 1000 && !ally.avatar.inv, 'hit outside visible floor');
      }
    };
    for (const d of dens.slice(0, 2)) {
      enter(d);
      for (let j = 0; j < 3; j++) {
        const b = rune(d, j);
        move(b.x, b.y);
        check(w.step === j + 1, 'bell has not rung');
        if (j === 0) waitOnStair(d, 'cross');
        step(16);
        D.render();
      }
      check(w.mode === 'clear', 'bell trial incomplete');
      check(!ally.bag.some((i) => ['Malachite Coil', 'Frozen Clapper'].includes(i.name)), 'stair awarded bell prize');
      Object.assign(ally.avatar, d.gate);
      exit(d);
    }
    const d = dens[2];
    enter(d);
    move(d.x - 126, d.y + 129);
    const e = P.enemies.find((e) => e.kind === 'hearthwyrm'),
      solo = e?.max;
    check(e && w.mode === 'hunt', 'wake dragon');
    // The breath takes more than a whole health bar. A shield absorbs part of it.
    Object.assign(a, { inv: 0, max: 1000, hp: 1000, godMode: false, barrier: 500, barrierUntil: state.time + 9 });
    const protectedTicks = Math.ceil((3 - w.total) * 60 - 1e-6) - 1;
    check(protectedTicks > 0 && !wyrmFight.bar() && !canHit(e), 'Dragon should wake without a health bar');
    step(protectedTicks);
    strike(e, 99999, 0);
    check(!wyrmFight.bar() && !canHit(e) && e.hp === solo, 'Dragon vulnerable during power-up');
    step(1);
    check(wyrmFight.bar() && canHit(e), 'Dragon must be vulnerable at three seconds');
    step(201 - protectedTicks);
    D.render();
    check(a.hp > 0 && a.hp < a.max, 'standing still should take breath damage');
    const hit = a.max - a.hp;
    Object.assign(a, { godMode: true, inv: 1e5 });
    waitOnStair(d, 'sanctum');
    const hp = e.hp;
    asPlayer(ally, () => {
      check(!canHit(e), 'dragon targetable from stair');
      strike(e, 999999, 0);
    });
    step(4);
    check(e.hp === hp && e.max === solo && w.mode === 'hunt', 'late arrival damaged, scaled or reset the fight');
    ally.avatar.y = edge(d);
    impact(d, 'sanctum');
    check(ally.avatar.hp < 1000, 'inside edge must take damage');
    const normal = 1000 - ally.avatar.hp;
    asPlayer(ally, () => {
      check(canHit(e), 'inside edge cannot target the dragon');
      strike(e, 10, 0);
    });
    check(e.hp < hp, 'inside edge cannot damage the dragon');
    // A ring hurts whoever stands in it and passes under a jump, with gaps or without. Landing on its heels is safe.
    const ring = (wide, jumpT) => {
      const others = w.marks.splice(0);
      Object.assign(ally.avatar, { x: d.x + 200, y: d.y, hp: 1000, inv: 0, jumpT });
      w.marks.push({ type: 'wave', x: d.x, y: d.y, a: Math.PI / 2, wide, wait: 0, age: 165 / 360, life: 2, r: 35, dmg: 20 });
      wyrmFight.guestTick(1 / 60);
      ally.avatar.jumpT = 0;
      wyrmFight.guestTick(1 / 60);
      w.marks.splice(0, 1, ...others);
      return 1000 - ally.avatar.hp;
    };
    for (const wide of [0.4, 0]) check(ring(wide, 0) > 0 && ring(wide, 0.29) === 0, 'jump over a ring, gap ' + wide);
    Object.assign(ally.avatar, { x: d.x + 120, y: d.y + 164, inv: 1e5, godMode: true });
    step(12);
    check(e.max > solo * 1.7, 'party scaling');
    const { simEvents } = await import('/src/core/events.js');
    const cues = new Set();
    // Check every tick against the actual marks, including stacked meteors, extra fans and delayed eruptions.
    let scattered = false;
    const rotate = (boss) => {
      const dt = 1 / 60, start = simEvents.length, expected = [];
      for (const h of w.marks) {
        if (h.age >= h.wait || h.age + dt < h.wait) continue;
        if (h.head != null || h.type === 'wave' || h.type === 'meteor' || (h.type === 'fan' && h.wait > 1.31))
          expected.push('kiln:' + h.type);
      }
      const before = boss.anim;
      wyrmFight.update(dt);
      wyrmFight.updateMob(boss, dt);
      if (w.mode === 'hunt') {
        const meteors = w.marks.filter((h) => h.type === 'meteor');
        if (w.marks.some((h) => h.type === 'sanctum')) check(!meteors.length, 'Meteor obstructs White Heat');
        if (meteors.filter((h) => Math.hypot(h.x - a.x, h.y - a.y) > 185).length >= 3) scattered = true;
      }
      if (w.mode === 'hydra') {
        if (before < 0.93 && boss.anim >= 0.93) expected.push('kiln:heart');
        for (const h of w.marks)
          if (!h.age && !h.echo) expected.push(['kiln:anvil', 'kiln:crown', 'kiln:lash'][h.head]);
      } else if (boss.wind === boss.pace && !['wave', 'ashfall'].includes(boss.cast)) expected.push('kiln:' + boss.cast);
      const actual = simEvents.slice(start).filter((s) => s.type === 'sfx').map((s) => s.name);
      check(actual.sort().join() === expected.sort().join(), 'expected ' + expected + ' heard ' + actual);
      for (const name of actual) cues.add(name.slice(5));
    };
    const seen = new Set(),
      types = new Set(),
      landings = new Set();
    for (const hp of [1, 0.6, 0.24]) {
      e.hp = e.max * hp;
      for (let i = 0; i < 110; i++) {
        // Run this encounter's rotation in isolation instead of ticking 83 seconds of unrelated world AI.
        for (let j = 0; j < 15; j++) rotate(e);
        if (!seen.has(e.cast)) {
          seen.add(e.cast);
          D.render();
        }
        // Every landing sends out a closed ring from the middle of the crater, at the moment of the impact.
        const crater = w.marks.find((h) => h.type === 'plunge');
        if (crater && !landings.has(crater)) {
          landings.add(crater);
          const h = w.marks.find((m) => m.type === 'wave' && !m.wide && m.wait - m.age === crater.wait - crater.age);
          check(h?.x === crater.x && h.y === crater.y, 'no ring from the landing');
          for (let j = 0; j < 24; j++) {
            const p = { x: h.x + 200 * Math.cos((j * Math.PI) / 12), y: h.y + 200 * Math.sin((j * Math.PI) / 12) };
            check(scorched(h, p), 'the ring of the landing has a gap');
          }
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
    check(landings.size > 2, 'too few landings');
    w.total = 175.99;
    check(scattered, 'No scattered meteor showers');
    step(2);
    check(w.total > 176, 'fury');
    Object.assign(ally.avatar, { x: d.x, y: edge(d), hp: 1000, inv: 0, godMode: false });
    impact(d, 'sanctum');
    check(1000 - ally.avatar.hp > normal * 2.7, 'fury did not amplify damage');
    const lateId = D.addPlayer('At the stair');
    const late = P.slots.find((s) => s.id === lateId);
    joinAtStair(d, late);
    late.avatar.y = d.y + d.r - 1;
    e.buried = false;
    strike(e, 999999, 0);
    step(32);
    D.render();
    check(w.mode === 'dead', 'final wingbeat');
    check(!P.bag.some((i) => i.name === 'Wyrmheart Mantle'), 'mantle arrived without interaction');
    for (const slot of P.slots) collect(slot);
    step(300);
    D.render();
    check(w.mode === 'fall' && wyrmFight.suspended(), 'platform collapse');
    step(84);
    D.render();
    step(79);
    check(w.mode === 'hydra' && w.below, 'no lower chamber');
    const hydra = P.enemies.find((m) => m.kind === 'hearthwyrm' && m.hp > 0);
    check(hydra && hydra.max > e.max, 'missing party-scaled wyrm');
    Object.assign(ally.avatar, { godMode: true, inv: 1e5 });
    const heads = new Set();
    let echo = false;
    for (const phase of [1, 0.62, 0.2]) {
      hydra.hp = hydra.max * phase;
      for (let frame = 0; frame < 400; frame++) {
        rotate(hydra);
        for (const h of w.marks) {
          if (!heads.has(h.head)) D.render();
          heads.add(h.head);
          if (h.echo) echo = true;
        }
        if (frame % 90 === 0) D.render();
      }
    }
    check(heads.size === 3 && echo && w.phase === 3, 'head rotation or aftershocks missing');
    // Which attacks the heads choose is random. Allow up to another minute for all six variants.
    for (let frame = 0; frame < 3600 && cues.size < 20; frame++) rotate(hydra);
    for (const cue of [
      'breath', 'fan', 'sanctum', 'tail', 'scissor', 'wheel', 'plunge', 'meteor', 'wave', 'heart',
      'anvil', 'crown', 'lash', 'maul', 'moat', 'fissure', 'spit', 'cleaver', 'fang', 'eruption',
    ]) check(cues.has(cue), 'missing cue ' + cue);
    strike(hydra, 999999, 0);
    step(6);
    D.render();
    check(w.mode === 'quench', 'missing death animation');
    step(119);
    D.render();
    check(!P.bag.some((i) => i.name === 'Heart of Three Throats'), 'loot arrived without interaction');
    for (const slot of P.slots) collect(slot);
    const hearts = P.slots.map((s) => s.bag.filter((i) => i.name === 'Heart of Three Throats').length);
    check(hearts.join(',') === '1,1,0', 'heart eligibility ' + hearts);
    check(w.mode === 'clear', 'missing return seal');
    const rewards = P.slots.map(
      (s) => s.bag.filter((i) => i.name === 'Wyrmheart Mantle' && i.equipSlot === 'cloak' && i.rarity === 'Legendary').length,
    );
    Object.assign(ally.avatar, d.gate);
    Object.assign(late.avatar, d.gate);
    exit(d);
    return { types: [...types].sort(), rewards, hit, solo, party: e.max, casts: [...seen] };
  });
  assert.deepEqual(result.types, ['cross', 'fan', 'meteor', 'plunge', 'sanctum', 'tail', 'wave', 'wheel']);
  assert.deepEqual(result.rewards, [1, 1, 0]);
  assert.deepEqual(errors, []);
  console.log('Bell caves and Vaelrath passed', result);
} finally {
  await browser.close();
}
