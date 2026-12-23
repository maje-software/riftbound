// The Ancient One (last phase of the Matriarch): the death scene, every attack, the reward, and the same fight online.
// Needs `npm run dev` and `npm run relay`.
//   node tests/ancient.mjs [baseUrl] [--relay ws://...] [--only solo|online]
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

async function solo() {
  const b = await launch(),
    p = await open(b, '?seed=12345&manual');
  await p.click('[data-class="mage"]');
  await startCampaign(p);
  const r = await p.evaluate(() => {
    const D = window.__riftboundDebug,
      P = D.peek(),
      me = P.player,
      A = P.ancient,
      M = P.matriarch,
      dt = 1 / 60,
      den = D.den,
      out = {};
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
      spirit = () => P.enemies.find((e) => e.kind === 'ancientOne' && e.hp > 0);
    me.max = me.hp = 1e6;
    P.enemies.length = 0;
    const shootAt = (t) => {
      me.energy = 100;
      for (let i = 0; i < 80 && t.hp > 0; i++) {
        D.aim(t.x, t.y);
        if (i % 30 === 0) D.cast(0);
        D.step(dt);
      }
    };
    // Kill the frost cub, then the mother: one living cub and one spirit must come to her.
    D.teleport(den.x, den.y + 120);
    D.step(dt, 2);
    D.interact();
    D.step(dt, 110);
    const phaseScale = Math.round(16660 * (1 + 0.04 * (me.level - 1)));
    out.cubHP = P.enemies
      .filter((e) => e.kind === 'matriarchCub')
      .every((c) => c.max === Math.round(3220 * (1 + 0.04 * (me.level - 1))));
    const mob = (k) => P.enemies.find((e) => e.kind === k && e.hp > 0),
      calm = () => {
        for (const e of P.enemies)
          if (e.matriarchMob) {
            e.act = 'walk';
            e.buried = false;
            for (const k in e.ai) if (typeof e.ai[k] === 'number') e.ai[k] = 999;
          }
      };
    calm();
    const frost = P.enemies.find((e) => e.gift === 'frost');
    frost.hp = 1;
    D.teleport(frost.x - 70, frost.y);
    shootAt(frost);
    calm();
    const m = mob('matriarch');
    m.hp = 1;
    D.teleport(m.x + 150, m.y);
    shootAt(m);
    const bag = P.bag.length;
    out.scene = A.state === 'farewell' && M.state === 'fallen';
    out.ghosts = A.cubs
      .map((c) => +c.ghost)
      .sort()
      .join();
    me.hp = me.max;
    let safeScene = true,
      cried = false;
    for (let i = 0; i < 60 * 12 && A.state === 'farewell'; i++) {
      D.step(dt);
      safeScene &&= me.hp === me.max;
      cried ||= A.cubs.every((c) => c.crying && dist(c, A.body) < 130);
      if (i % 40 === 0) D.render();
    }
    Object.assign(out, { safeScene, cried, awake: A.state === 'fighting' && !!spirit() });

    const quiet = () => {
      const e = spirit();
      Object.assign(e, { x: den.x, y: den.y, act: 'walk' });
      for (const k of ['next', 'shards', 'chains', 'freeze', 'phantoms', 'howl', 'rime']) e.ai[k] = 999;
      A.hazards.length = 0;
      me.slowFor = 0;
      return e;
    };
    const cast = (kind, x, y) => {
      const e = quiet();
      D.keys({});
      D.moveTo(null);
      D.teleport(x, y);
      e.face = Math.atan2(y - e.y, x - e.x);
      e.ai[kind] = 0;
      e.ai.next = 0;
      D.step(dt);
      for (const k of ['next', 'shards', 'chains', 'freeze', 'phantoms', 'howl', 'rime']) e.ai[k] = 999;
      return A.hazards.map((h) => ({ ...h }));
    };
    const lose = (steps, each = () => {}) => {
      me.hp = me.max;
      me.inv = 0;
      for (let i = 0; i < steps; i++) {
        each(i);
        D.step(dt);
      }
      return Math.round(me.max - me.hp);
    };

    out.phaseHP = spirit().max === phaseScale && spirit().takes === 1.2;
    {
      const e = quiet();
      D.teleport(den.x + 340, den.y);
      e.ai.rime = 0.01;
      e.ai.next = 0;
      D.step(dt, 2);
      const rings = A.hazards.filter((h) => h.kind === 'rime');
      out.alternates =
        rings.length === 3 && Math.abs(rings[0].gap - rings[1].gap) > 0.67 && Math.abs(rings[0].gap - rings[2].gap) < 0.001;
      D.render();
      e.ai.howl = 0;
      D.teleport(e.x + 12, e.y);
      D.step(dt, 1);
      out.overlapRoar = A.hazards.some((h) => h.kind === 'howl');
    }
    // Three shards: standing still is hit, stepping aside is not.
    out.shards = cast('shards', den.x, den.y + 420).length;
    out.shardStay = lose(150);
    cast('shards', den.x, den.y + 420);
    D.keys({ d: true });
    out.shardWalk = lose(150);
    D.keys({});
    // Keep walking the same way and they hit: it aims ahead.
    quiet();
    D.teleport(den.x - 250, den.y + 380);
    D.keys({ d: true });
    D.step(dt, 30);
    {
      const e = spirit();
      e.ai.shards = 0;
      e.ai.next = 0;
      D.step(dt);
      e.ai.shards = e.ai.next = 999;
    }
    out.shardLead = lose(120);
    D.keys({});
    // Too close: a roar that hits and pushes away. From range nothing happens.
    cast('howl', den.x, den.y + 120);
    out.howlClose = lose(70);
    out.pushed = Math.round(dist(me, den));
    out.howlFar = cast('howl', den.x, den.y + 260).length;
    // Chains: 50% slower, broken by running, painful if you stay.
    const speed = () => {
      const from = { x: me.x, y: me.y };
      D.step(dt, 30);
      return dist(me, from);
    };
    quiet();
    D.teleport(den.x - 200, den.y + 350);
    D.keys({ d: true });
    const free = speed();
    D.keys({});
    cast('chains', den.x, den.y + 350);
    D.step(dt, 60);
    D.keys({ d: true });
    D.step(dt, 5);
    out.slowed = +(speed() / free).toFixed(2);
    me.hp = me.max;
    let n = 0;
    while (A.hazards.length && n++ < 400) D.step(dt);
    out.brokeAfter = +(n / 60).toFixed(1);
    out.chainRun = me.max - me.hp;
    D.keys({});
    cast('chains', den.x, den.y + 350);
    out.chainStay = lose(400);
    cast('chains', den.x, den.y + 350);
    D.teleport(den.x + 300, den.y + 200);
    out.chainDodge = lose(400);
    // Frozen time: the light is always within reach on foot, even from the rim; everybody else is hit.
    cast('freeze', den.x, den.y + 400);
    out.freezeStay = lose(320);
    out.walked = [];
    out.trails = 0;
    out.overlap = 0;
    for (let k = 0; k < 24; k++) {
      const a = k * 1.7,
        e = spirit();
      e.hp = e.max * 0.3;
      e.ai.next = 999;
      const h = cast('freeze', den.x + Math.cos(a) * (250 + k * 14), den.y + Math.sin(a) * (250 + k * 14)),
        z = h.find((q) => q.kind === 'freeze').safe,
        runs = h.filter((q) => q.kind === 'phantom');
      for (const q of h.filter((q) => q.kind === 'shard')) {
        out.cubShards = (out.cubShards || 0) + 1;
        for (const s of z) {
          const t = Math.max(0, (s.x - q.x) * Math.cos(q.angle) + (s.y - q.y) * Math.sin(q.angle));
          if (Math.hypot(q.x + Math.cos(q.angle) * t - s.x, q.y + Math.sin(q.angle) * t - s.y) < s.r + 18) out.overlap++;
        }
      }
      out.trails += runs.length;
      for (const q of runs)
        for (const s of z) {
          const t = Math.max(0, Math.min(q.len, (s.x - q.x) * Math.cos(q.angle) + (s.y - q.y) * Math.sin(q.angle)));
          if (Math.hypot(q.x + Math.cos(q.angle) * t - s.x, q.y + Math.sin(q.angle) * t - s.y) < s.r + 34) out.overlap++;
        }
      A.hazards.splice(0, 99, ...A.hazards.filter((q) => q.kind === 'freeze'));
      const to = z.slice().sort((p, q) => dist(p, me) - dist(q, me))[0];
      D.moveTo(to.x, to.y);
      out.walked.push(lose(320));
      D.moveTo(null);
    }
    out.walked = out.walked.filter(Boolean).length;
    // Phantom cubs: two paths that cross; standing on one hurts.
    spirit().hp = spirit().max;
    const all = cast('phantoms', den.x + 60, den.y + 380),
      ph = all.filter((q) => q.kind === 'phantom');
    out.phantomShards = all.length - ph.length;
    out.phantoms = ph.length;
    out.phantomStay = lose(260);
    const cross = ph.length === 2 && Math.abs(Math.sin(ph[0].angle - ph[1].angle)) > 0.4;
    out.cross = cross;
    D.render();
    // Dying: it waits, and can be challenged again without the Matriarch.
    quiet();
    D.teleport(den.x, den.y + 1300);
    D.step(dt, 240);
    out.waits = A.state === 'waiting' && !spirit();
    D.teleport(A.body.x, A.body.y + 100);
    D.step(dt, 2);
    D.interact();
    D.step(dt, 2);
    out.again = A.state === 'fighting' && !!spirit();
    // Victory.
    const e = quiet();
    e.hp = 1;
    D.teleport(e.x, e.y + 250);
    shootAt(e);
    D.step(dt, 30);
    out.won = A.state === 'quiet' && M.state === 'away';
    const progress = P.slots[0].progress;
    out.skyborne = progress.skyborne === true;
    // Victory leaves a personal drop. Walk to it and use the same interaction as in the field.
    const isRelic = (item) => item?.name === 'Rimeplate of the Matriarch';
    const drops = () => (progress.unclaimed || []).filter((d) => isRelic(d.item));
    const received = () => P.bag.slice(bag).filter(isRelic);
    const [drop] = drops();
    out.onGround = drops().length === 1 && received().length === 0;
    if (drop) {
      D.moveTo(drop.x, drop.y);
      D.step(dt, 120);
      D.interact();
      D.step(dt, 2);
      const [item] = received();
      out.relic = drops().length === 0 && item?.id === drop.item.id && item.rarity === 'Epic' && item.equipSlot === 'chest';
      D.interact();
      D.step(dt, 2);
      out.collectedOnce = drops().length === 0 && received().length === 1;
    }
    return out;
  });
  await b.close();
  check(r.scene && r.ghosts === '0,1', `death scene ${r.scene}, living and ghost cubs ${r.ghosts}`);
  check(r.safeScene && r.cried, `scene: nobody is hurt ${r.safeScene}, both cubs cry at her side ${r.cried}`);
  check(r.phaseHP && r.cubHP, 'scaled health or enrage multiplier incorrect');
  check(r.alternates && r.overlapRoar, 'rime timer or overlapping melee response failed');
  check(r.awake, 'the spirit did not awaken');
  check(r.shards === 3 && r.shardStay > 0 && r.shardWalk === 0, `shards ${r.shards}: stay ${r.shardStay}, walk ${r.shardWalk}`);
  check(r.shardLead > 0, 'ice shards missed somebody who kept walking straight on');
  check(
    r.phantomShards === 4 && r.cubShards >= 70,
    `shards thrown by the phantom cubs: ${r.phantomShards}, with frozen time ${r.cubShards}`,
  );
  check(
    r.howlClose > 0 && r.pushed > 200 && r.howlFar === 0,
    `roar: close ${r.howlClose}, pushed to ${r.pushed}, from range ${r.howlFar}`,
  );
  check(Math.abs(r.slowed - 0.5) < 0.03, `chains slow to ${r.slowed}`);
  check(
    r.brokeAfter < 3 && r.chainRun === 0 && r.chainStay > 0 && r.chainDodge === 0,
    `chains: broken after ${r.brokeAfter} s, run ${r.chainRun}, stay ${r.chainStay}, left in time ${r.chainDodge}`,
  );
  check(r.freezeStay > 0 && r.walked === 0, `frozen time: stay ${r.freezeStay}, ${r.walked} of 24 walks to the light failed`);
  check(r.trails >= 40 && r.overlap === 0, `phantom trails during frozen time: ${r.trails}, over safe zones: ${r.overlap}`);
  check(r.phantoms === 2 && r.cross && r.phantomStay > 0, `phantoms ${r.phantoms}, crossing ${r.cross}, stay ${r.phantomStay}`);
  check(r.waits && r.again, `after losing: waits ${r.waits}, can be challenged again ${r.again}`);
  check(r.onGround && r.collectedOnce, `personal relic drop ${r.onGround}, collected once ${r.collectedOnce}`);
  check(r.won && r.relic && r.skyborne, `victory ${r.won}, relic ${r.relic}, flight ${r.skyborne}`);
  return r;
}

async function online() {
  const [b1, b2] = [await launch(), await launch()];
  const host = await open(b1, `?mp=new&seed=12345&name=Anna${relayQuery}`);
  await host.waitForFunction(() => window.__riftboundDebug.net().status === 'hosting', { timeout: 15000 });
  const room = await host.evaluate(() => window.__riftboundDebug.net().room);
  const guest = await open(b2, `?mp=${room}&name=Ben${relayQuery}`);
  await guest.waitForFunction(() => window.__riftboundDebug.net().status === 'connected', { timeout: 20000 });
  await host.click('[data-class="warrior"]');
  for (const p of [host, guest]) await startCampaign(p);
  await wait(600);
  // Skip to the last phase: the scene is almost over.
  await host.evaluate(() => {
    const D = window.__riftboundDebug,
      P = D.peek();
    for (const s of P.slots) {
      s.avatar.max = s.avatar.hp = 1e6;
      const den = window.__riftboundDebug.den;
      s.avatar.x = den.x + s.id * 40;
      s.avatar.y = den.y + 300;
      s.avatar.tp = (s.avatar.tp || 0) + 1;
    }
    // Damage scales with max health. A stationary host must survive long enough to test the guest's hazards.
    P.player.barrier = P.player.max * 6;
    P.player.barrierUntil = 300;
    P.matriarch.state = 'fallen';
    Object.assign(P.ancient, {
      state: 'farewell',
      t: 9.5,
      body: { x: window.__riftboundDebug.den.x, y: window.__riftboundDebug.den.y, face: 1 },
      cubs: [
        { x: window.__riftboundDebug.den.x + 50, y: window.__riftboundDebug.den.y + 50, face: 0, gift: 'frost', ghost: true },
      ],
    });
  });
  const seen = { kinds: new Set(), hits: 0, slowed: false };
  let full = Infinity,
    view;
  for (let i = 0; i < 90; i++) {
    await wait(200);
    view = await guest.evaluate(() => {
      const D = window.__riftboundDebug,
        P = D.peek();
      return {
        state: P.ancient.state,
        mobs: P.enemies.filter((e) => e.ancientMob).length,
        kinds: P.ancient.hazards.map((h) => h.kind),
        hp: P.player.hp,
        slow: P.player.slowFor > 0,
        bar: document.querySelector('#bossCard .kicker').textContent,
      };
    });
    view.kinds.forEach((k) => seen.kinds.add(k));
    seen.slowed ||= view.slow;
    if (view.hp < full) {
      if (full < Infinity) seen.hits++;
      full = view.hp;
    }
    if (seen.kinds.size >= 3 && seen.hits && seen.slowed) break;
  }
  check(view.state === 'fighting' && view.mobs === 1 && view.bar === 'THE ANCIENT ONE', `guest view: ${JSON.stringify(view)}`);
  check(
    seen.kinds.size >= 3 && seen.hits > 0 && seen.slowed,
    `guest saw ${[...seen.kinds]}, hit ${seen.hits} times, slowed by chains ${seen.slowed}`,
  );
  // Finish in melee. The Warrior's third Cleave no longer fires a wave across the arena.
  const finish = await host.evaluate(() => {
    const D = window.__riftboundDebug,
      P = D.peek(),
      e = P.enemies.find((e) => e.ancientMob);
    const distance = Math.hypot(P.player.x - e.x, P.player.y - e.y);
    e.hp = 1;
    P.player.shotDamage = 999;
    P.player.energy = 100;
    D.teleport(e.x, e.y + 90);
    // Allow the camera to follow the new position before feeding a screen-space aim.
    let swings = 0;
    const timer = setInterval(() => {
      if (e.hp <= 0 || swings++ >= 16) return clearInterval(timer);
      D.aim(e.x, e.y);
      D.cast(0);
    }, 120);
    return { distance, classId: P.player.classId };
  });
  check(finish.classId === 'warrior', 'expected a Warrior host');
  const learned = await guest
    .waitForFunction(
      () => window.__riftboundDebug.peek().slots.find((s) => s.id === window.__riftboundDebug.net().myId).progress.skyborne,
      { timeout: 12000 },
    )
    .then(
      () => true,
      () => false,
    );
  const victory = await host.evaluate(() => {
    const P = window.__riftboundDebug.peek();
    return P.ancient.state === 'quiet' && P.slots.every((s) => s.progress.skyborne);
  });
  check(victory, 'melee kill did not award flight to both participants on the host');
  check(learned, 'the guest did not learn to fly');
  await b1.close();
  await b2.close();
  return { room, finish, attacksSeenByGuest: [...seen.kinds], guestHits: seen.hits, learned };
}

await runParts({ solo, online });
console.log(problems.length ? 'ANCIENT ONE TEST FAILED\n- ' + problems.join('\n- ') : 'Ancient One test passed');
process.exit(problems.length ? 1 : 0);
