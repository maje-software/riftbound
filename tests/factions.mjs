// The faction cities, the stories, the gods, the shops, mounts, secrets and rare beasts. Play every shared quest from start to
// finish. patrol.mjs, patrol-pursuit.mjs and callings.mjs play the mutually exclusive class stories.
// Needs `npm run dev` and `npm run relay`.
//   node tests/factions.mjs [baseUrl] [--relay ws://...] [--only solo|online]
import puppeteer, { base, relayQuery, runParts, startCampaign, wait } from './browser.mjs';

const launch = () =>
  puppeteer.launch({
    headless: 'new',
    defaultViewport: { width: 1280, height: 800 },
    protocolTimeout: 240000,
  });
const problems = [],
  check = (c, m) => {
    if (!c) problems.push(m);
  };
async function open(b, query) {
  const ctx = await b.createBrowserContext(),
    p = await ctx.newPage();
  p.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  await p.goto(base + query, { waitUntil: 'load' });
  await p.waitForFunction(() => !!window.__riftboundDebug?.peek, { timeout: 60000 });
  await p.evaluate(async () => {
    const { signalCart } = await import('/src/world/emberwatch.js');
    const { watchTimber } = await import('/src/world/breakables.js');
    const { postalScene } = await import('/src/quests/postWork.js');
    const { interactHint } = await import('/src/player/interact.js');
    const { findQuest } = await import('/tests/collect.mjs');
    const D = window.__riftboundDebug,
      dt = 1 / 60;
    const H = (window.T = {
      D,
      dt,
      P: D.peek(),
      bad: [],
      calm() {
        const P = D.peek();
        for (let i = P.enemies.length - 1; i >= 0; i--)
          if (
            P.enemies[i].hp > 0 &&
            !P.enemies[i].side &&
            Math.hypot(P.enemies[i].x - P.player.x, P.enemies[i].y - P.player.y) < 1100 &&
            !P.enemies[i].keep
          )
            P.enemies.splice(i, 1);
      },
      put(x, y) {
        D.keys({});
        D.moveTo(null);
        D.teleport(x, y);
        const P = D.peek();
        P.player.hp = P.player.max;
      },
      say(npc, op, id) {
        D.act({ type: 'talk', npc, op, id });
        D.step(dt);
        D.closeTalk();
        D.step(dt);
      },
      person: (id) => D.peek().people.find((p) => p.id === id),
      visit(id) {
        const p = H.person(id);
        if (!p) {
          H.bad.push('nobody called ' + id);
          return null;
        }
        H.put(p.x, p.y + 30);
        H.calm();
        D.step(dt);
        return p;
      },
      // Read the plate in order. For moving and timed targets, let the game clock advance until
      // the window opens and check that the prompt agrees with what we can see on the ground.
      fieldwork(q, step, at) {
        for (let i = 0; i < step.count; i++) {
          let s = postalScene(q);
          if (s.row && i === 0) {
            const wrong = s.marks.find((m) => m.j !== s.row[s.index]);
            H.put(wrong.x, wrong.y);
            H.calm();
            D.interact();
            D.step(dt);
            if (at().have || at().step) return 'wrong symbol counted';
          }
          for (let t = 0; t < 50 && s.ready === false; t++) {
            D.step(dt, 6);
            s = postalScene(q);
          }
          if (s.ready === false) return 'no usable window';
          const mark = s.end ? s.marks[1] : s.row ? s.marks[s.row[s.index]] : s.aim;
          if (!mark || D.collides(mark.x, mark.y, 14)) return 'missing or obstructed mark';
          H.put(mark.x, mark.y);
          H.calm();
          if (!interactHint().includes(mark.name.toUpperCase())) return 'wrong prompt for ' + mark.name + ': ' + interactHint();
          D.interact();
          D.step(dt);
          if (i + 1 === step.count ? !at().step : at().have !== i + 1) return mark.name + ' failed on stamp ' + (i + 1);
        }
      },
      // Plays one quest to the end, through the same doors as a player.
      quest(q) {
        const P = D.peek(),
          story = () => P.slots[0].progress.story,
          at = () => story()?.on[q.id];
        if (!H.visit(q.giver)) return false;
        if (q.find) findQuest(q);
        else {
          H.say(q.giver, 'hear', q.id);
          H.say(q.giver, 'accept', q.id);
        }
        if (!at()) {
          H.bad.push(q.id + ': could not be accepted');
          return false;
        }
        for (let n = 0; n < q.steps.length; n++) {
          const s = q.steps[n],
            done = () => at().step > n;
          if (s.type === 'gather')
            for (const o of P.quests.gatherSpots(q, n)) {
              if (D.collides(o.x, o.y, 14)) H.bad.push(`${q.id}: a thing lies inside something solid`);
              H.put(o.x, o.y);
              H.calm();
              D.interact();
              D.step(dt);
            }
          else if (s.type === 'fieldwork') {
            const problem = H.fieldwork(q, s, at);
            if (problem) {
              H.bad.push(q.id + ': ' + problem);
              return false;
            }
          } else if (s.type === 'timber') {
            const tree = watchTimber()[0];
            H.put(tree.x + 55, tree.y);
            H.calm();
            for (let swing = 0; swing < 3 && tree.hp; swing++) {
              D.act({ type: 'build', op: 'axe', site: tree.id });
              D.step(dt, 24);
            }
          } else if (s.type === 'repair') {
            const cart = signalCart();
            H.put(cart.x, cart.y + 30);
            H.calm();
            D.interact();
            D.step(dt);
          } else if (s.type === 'talk') {
            H.visit(s.who);
            H.say(s.who, 'heard', q.id);
          } else if (s.type === 'slay') {
            H.put(s.at[0] + 120, s.at[1]);
            P.player.shotDamage = 1e7;
            D.step(dt, 3);
            const e = P.enemies.find(
              (e) =>
                e.kind === 'elite' &&
                e.type === s.foe &&
                e.hp > 0 &&
                (!s.localHunt || e.quest === s.localHunt) &&
                Math.hypot(e.x - s.at[0], e.y - s.at[1]) < 2400,
            );
            if (!e) {
              H.bad.push(`${q.id}: ${s.foe} did not come`);
              return false;
            }
            if (D.collides(e.x, e.y, 10)) H.bad.push(`${q.id}: ${s.foe} stands inside something solid`);
            H.slay(e);
          } else if (s.type === 'kill') {
            for (let i = 0; i < (s.count || 1) + 3 && !done(); i++) {
              const fits = (e) =>
                !e.friend &&
                !e.maw &&
                (s.match === 'soldier'
                  ? e.kind === 'soldier'
                  : s.match === 'march'
                    ? e.march
                    : e.kind !== 'soldier' &&
                      (e.kind !== 'elite' || s.match === 'reach') &&
                      e.y < D.worldDetails().height &&
                      (H.region(e) === s.match || D.districtAt(e.x, e.y)?.id === s.match));
              // A small place whose foes calm() took away (it clears around every quest giver): bring one creature in.
              const place =
                !P.enemies.some((e) => e.hp > 0 && fits(e)) &&
                D.districtAt &&
                P.enemies.length &&
                [...Array(40)]
                  .map((_, k, __, c = D.districtCenter(s.match) || { x: 6166, y: 6904 }) => [
                    c.x + Math.cos(k) * (200 + k * 15),
                    c.y + Math.sin(k) * (200 + k * 15),
                  ])
                  .find(
                    ([x, y]) =>
                      D.districtAt(x, y)?.id === s.match &&
                      !D.collides(x, y, 20) &&
                      Math.hypot(x - P.startingBloodAltar.x, y - P.startingBloodAltar.y) > 300,
                  );
              if (place) {
                const w = P.enemies.find((e) => e.hp > 0 && e.kind === 'prairieProwler');
                if (w)
                  P.enemies.push({
                    ...structuredClone({ ...w, eid: undefined }),
                    x: place[0],
                    y: place[1],
                    homeX: place[0],
                    homeY: place[1],
                    respawn: 999,
                  });
              }
              const e = P.enemies.find((e) => e.hp > 0 && fits(e));
              if (!e) {
                H.bad.push(`${q.id}: nothing left to kill (${s.match})`);
                break;
              }
              H.slay(e);
            }
          } else if (s.type === 'deed' || s.type === 'boss') {
            at().step++;
            at().have = 0;
          } // the fights have their own tests
          if (!done()) {
            H.bad.push(`${q.id}: step ${n + 1} (${s.type}) does not count`);
            return false;
          }
        }
        H.visit(q.giver);
        H.say(q.giver, 'finish', q.id);
        if (q.steps[0].localHunt) {
          const [, name, rarity] = q.reward.relic;
          const gear = [...P.bag, ...(P.slots[0].progress.pendingItems || [])];
          if (gear.filter((o) => o.name === name && o.rarity === rarity).length !== 1)
            H.bad.push(q.id + ': missing or duplicate bounty ' + name);
        }
        if (!story().done[q.id]) {
          H.bad.push(q.id + ': could not be handed in');
          return false;
        }
        return true;
      },
      slay(e) {
        const P = D.peek();
        e.keep = 1;
        for (let i = 0; i < 240 && e.hp > 0; i++) {
          // The western approach to the glassmoth is inside the Gloamspine.
          // Attack from a clear side using ordinary casts, without bypassing terrain cover.
          const reach = e.r + 34;
          let x = e.x - reach,
            y = e.y;
          for (let j = 0; j < 16 && D.collides(x, y, P.player.r); j++) {
            const angle = (Math.PI * j) / 8;
            x = e.x + Math.cos(angle) * reach;
            y = e.y + Math.sin(angle) * reach;
          }
          if (D.collides(x, y, P.player.r)) return false;
          D.teleport(x, y);
          P.player.hp = P.player.max;
          P.player.energy = 100;
          P.player.inv = 5;
          D.aim(e.x, e.y);
          if (i % 12 === 0) D.cast(0);
          D.step(dt);
        }
        return e.hp <= 0;
      },
      region: (e) => D.regionAt(e.x, e.y).id,
    });
  });
  return p;
}

async function solo() {
  const b = await launch(),
    p = await open(b, '?seed=12345&manual');
  await startCampaign(p);
  const r = await p.evaluate(() => {
    const { D, P, dt } = T,
      me = P.player,
      prog = P.slots[0].progress,
      out = {},
      purse = P.slots[0].lootState;
    me.level = 70;
    me.nextXp = 1e9;
    me.max = me.hp = 1e6;
    me.shotDamage = 1e7;
    D.step(dt, 3);
    // Cities: people stand free, guards are in place, shops all have somebody.
    out.people = P.people.length;
    out.stuck = P.people.filter((p) => D.collides(p.x, p.y, 8)).map((p) => p.id);
    out.guards = ['sun', 'moon'].map((s) => P.enemies.filter((e) => e.kind === 'elite' && e.side === s).length);
    const reach = (p) => {
      for (let a = 0; a < 6.28; a += 0.3) if (!D.collides(p.x + Math.cos(a) * 50, p.y + Math.sin(a) * 50, 15)) return true;
      return false;
    };
    out.closed = P.people.filter((p) => !reach(p)).map((p) => p.id);
    // Travelling stalls have a live world encounter instead of a permanent NPC. crossroads.mjs plays Bram's; Ada's cart
    // is switched off.
    out.shops = Object.keys(P.VENDORS).filter((v) => !P.VENDORS[v].travelling && !P.people.some((p) => p.vendor === v));
    // Both stories and everything on the roads.
    const all = P.quests.BOOK.filter((q) => !q.job && !q.calling),
      run = (list) => list.filter((q) => T.quest(q)).length;
    out.roads = [0, all.filter((q) => !q.side).length];
    for (const side of ['sun', 'moon']) {
      const boss = P.people.find((p) => p.side === side && p.job === 'commander');
      if (side === 'moon') {
        const envoy = P.people.find((p) => p.job === 'envoy');
        T.visit(envoy.id);
        T.say(envoy.id, 'leave');
        out.left = !prog.war.side;
      }
      T.visit(boss.id);
      T.say(boss.id, 'cause');
      T.say(boss.id, 'pledge');
      out['pledged' + side] = prog.war?.side === side;
      const mine = all.filter((q) => q.side === side).sort((a, b) => (a.chapter || 99) - (b.chapter || 99));
      out[side] = [run(mine), mine.length];
    }
    let left = all.filter((q) => !q.side);
    for (let k = 0; k < 5 && left.length; k++)
      left = left.filter((q) => (q.needs || []).some((n) => !prog.story.done[n]) || !T.quest(q));
    out.roads[0] = out.roads[1] - left.length;
    out.leftover = left.map((q) => q.id);
    // An experienced hero can still take the matching class story after the road and faction chapters.
    // Sending a different class's acceptance directly must have no effect.
    const patrols = P.quests.BOOK.filter((q) => q.job);
    const own = patrols.find((q) => q.job === me.classId);
    T.visit('hale');
    for (const q of patrols) T.say('hale', 'accept', q.id);
    out.patrols = patrols.filter((q) => prog.story.on[q.id]).map((q) => q.id);
    if (patrols.length !== 6 || !own || out.patrols.length !== 1 || out.patrols[0] !== own.id)
      T.bad.push('Hale offered the wrong class story');
    const chapters = P.quests.BOOK.filter((q) => q.calling);
    for (const q of chapters.filter((q) => q.rank === 1)) {
      T.visit(q.giver);
      T.say(q.giver, 'accept', q.id);
    }
    const active = chapters.filter((q) => prog.story.on[q.id]);
    if (chapters.length !== 18 || active.length !== 1 || active[0].calling !== me.classId)
      T.bad.push('Tavi offered the wrong class story');
    prog.stable ??= { have: [], use: null, shoes: 0 };
    prog.said ??= {};
    out.mounts = [...prog.stable.have];
    out.titles = prog.titles;
    out.marks = prog.war.marks;
    // Secrets: each counts once.
    const secrets = P.quests.secrets;
    for (const s of secrets) {
      T.visit(s.id);
      D.interact();
      D.step(dt, 2);
      D.closeTalk();
      D.step(dt);
    }
    out.secrets = [secrets.filter((s) => prog.said[s.id]).length, secrets.length];
    // Gods: follow one, pray, be blessed.
    const priest = P.people.find((p) => p.faith && p.side !== 'sun');
    T.visit(priest.id);
    const god = [].concat(priest.faith)[0];
    T.say(priest.id, 'convert', god);
    out.god = prog.faith?.god;
    T.say(priest.id, 'pray');
    out.prayed = prog.faith.ends > 0;
    // Curiosities answer.
    const seen = new Set(P.curios.map((o) => o.side + o.kind));
    for (const o of P.curios)
      for (let a = 0; a < 6; a++) {
        T.put(o.x + Math.cos(a) * 52, o.y + Math.sin(a) * 52);
        T.calm();
        D.interact();
        D.step(dt);
        D.closeTalk();
        D.closeShop();
        D.step(dt);
      }
    out.curios = [Object.keys(prog.curios || {}).length, seen.size];
    // Shops: each opens at its own keeper, and a full purse buys every ware that has no objection.
    out.unsold = [];
    for (const p of P.people.filter((p) => p.vendor && p.side !== 'sun')) {
      T.visit(p.id);
      T.say(p.id, 'shop');
      if (P.slots[0].sim.shopOpen !== p.vendor) out.unsold.push(`${p.id} opened ${P.slots[0].sim.shopOpen}`);
      else
        P.VENDORS[p.vendor].wares.forEach((ware, index) => {
          if (ware.can?.()) return;
          P.bag.length = 0; // room for it
          purse.coins = 1e6;
          D.act({ type: 'buy', index });
          D.step(dt);
          if (purse.coins === 1e6) out.unsold.push(`${p.id}: ${ware.name}`);
        });
      D.closeShop();
      D.step(dt);
    }
    // Riding: twice as fast, and never in a fight.
    T.put(3232, 7864);
    for (const e of P.enemies.filter((e) => e.kind === 'elite' && e.quest)) e.hp = 0;
    D.step(dt, 400);
    T.calm();
    let sy = 7864;
    const open = (y) => {
      for (let x = 3232; x < 3700; x += 20) if (D.collides(x, y, 18)) return false;
      return true;
    };
    while (!open(sy)) sy += 12;
    const pace = () => {
      D.teleport(3232, sy);
      const x = me.x;
      D.keys({ d: true });
      D.step(dt, 60);
      D.keys({});
      const v = me.x - x;
      D.step(dt, 60);
      return v;
    };
    const foot = pace();
    prog.stable.use = 'deathcharger';
    prog.stable.have.push('deathcharger');
    for (let i = 0; i < 12 && !me.mount; i++) {
      T.calm();
      for (const e of P.enemies) if (e.range && e.hp > 0 && !e.side && Math.hypot(e.x - me.x, e.y - me.y) < 1800) e.hp = 0;
      P.enemyShots.length = 0;
      D.step(dt, 60);
      if (!me.mount && !me.mounting) D.act({ type: 'mount' });
    }
    D.step(dt, 70);
    out.mounted = me.mount;
    out.faster = pace() / foot;
    D.act({ type: 'mount' });
    D.step(dt, 5);
    out.down = !me.mount;
    const foe = P.enemies.find((e) => e.kind === 'elite' && e.side === 'sun');
    T.put(foe.x + 60, foe.y);
    me.inv = 0;
    // Try mounting on the first blow. Taking three extra hits here can kill the
    // test hero and hide the save menu before the persistence check.
    for (let z = 0; z < 150 && me.hp === me.max; z++) D.step(dt);
    out.hurt = me.hp < me.max;
    D.act({ type: 'mount' });
    D.step(dt, 60);
    out.inFight = !me.mount;
    out.bad = T.bad;
    out.missing = [...seen].filter((k) => !prog.curios[k]);
    return out;
  });
  // Saving keeps the story, the god, the stable and the secrets.
  const kept = () =>
      p.evaluate(() => {
        const g = window.__riftboundDebug.peek().progress;
        return JSON.stringify([g.story.done, g.faith.god, g.stable.have, g.war.side, g.titles, g.curios]);
      }),
    before = await kept();
  await p.evaluate(() => {
    const D = window.__riftboundDebug;
    D.teleport(1780, 3480);
    D.step(1 / 60, 5);
  });
  await p.keyboard.press('o');
  await p.waitForSelector('[data-save]', { visible: true, timeout: 5000 });
  await p.click('[data-save]');
  await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.click('[data-resume]')]);
  await p.waitForFunction(() => !!window.__riftboundDebug?.peek);
  check(before === (await kept()), 'saving lost part of the story');
  console.log(JSON.stringify(r));
  await b.close();
  check(
    r.people > 50 && !r.stuck.length && !r.closed.length,
    `people stand where nobody can reach them: ${[...r.stuck, ...r.closed]}`,
  );
  check(
    r.guards.every((n) => n >= 12),
    `too few elite guards: ${r.guards}`,
  );
  check(!r.shops.length, `shops without a keeper: ${r.shops}`);
  check(!r.unsold.length, `shops that did not open or sell: ${r.unsold.join(', ')}`);
  check(r.pledgedsun && r.pledgedmoon && r.left, 'pledging or leaving does not work');
  for (const k of ['sun', 'moon', 'roads']) check(r[k][0] === r[k][1], `${k}: only ${r[k]} quests can be finished`);
  check(!r.bad.length, r.bad.join('; '));
  check(r.mounts.length >= 5, `mounts: ${r.mounts}`);
  check(r.secrets[0] === r.secrets[1], `secrets: ${r.secrets}`);
  check(r.god && r.prayed, 'the gods do not answer');
  check(r.curios[0] === r.curios[1], `curiosities: ${r.curios}`);
  check(r.mounted === 'deathcharger' && r.faster > 1.85 && r.down, `riding: ${r.mounted} ${r.faster}`);
  check(r.hurt && r.inFight, 'mounting during a fight is possible, or guards do not attack');
}
async function online() {
  const [b1, b2] = [await launch(), await launch()];
  const host = await open(b1, `?mp=new&seed=12345&name=Anna${relayQuery}`);
  await host.waitForFunction(() => window.__riftboundDebug.net().status === 'hosting', { timeout: 30000 });
  const room = await host.evaluate(() => window.__riftboundDebug.net().room),
    guest = await open(b2, `?mp=${room}&name=Ben${relayQuery}`);
  await guest.waitForFunction(() => window.__riftboundDebug.net().status === 'connected', { timeout: 40000 });
  for (const p of [host, guest]) await startCampaign(p);
  await wait(500);
  const put = (slot, x, y) =>
    host.evaluate(
      ([slot, x, y]) => {
        const P = window.__riftboundDebug.peek();
        for (const i of slot) {
          const g = P.slots[i].avatar;
          g.level = 70;
          g.nextXp = 1e9;
          g.max = g.hp = 1e6;
          g.x = x;
          g.y = y;
          g.tp = (g.tp || 0) + 1;
        }
      },
      [slot, x, y],
    );
  const until = async (f, page, ms = 8000) => {
    for (let i = 0; i < ms / 150; i++) {
      const v = await page.evaluate(f);
      if (v) return v;
      await wait(150);
    }
    return null;
  };
  const open2 = () => document.getElementById('dialogue')?.style.display === 'flex';
  // The guest talks: the page opens there and nowhere else; it pledges and takes the first chapter.
  const boss = await host.evaluate(() => {
    const o = window.__riftboundDebug.peek().people.find((o) => o.side === 'moon' && o.job === 'commander');
    return { id: o.id, x: o.x, y: o.y + 30 };
  });
  await put([1], boss.x, boss.y);
  await wait(900);
  await guest.evaluate(() => window.__riftboundDebug.interact());
  const talks = { guest: !!(await until(open2, guest)), host: await host.evaluate(open2) };
  check(talks.guest && !talks.host, `conversation: ${JSON.stringify(talks)}`);
  for (const [op, id] of [['cause'], ['pledge'], ['hear', 'veil1'], ['accept', 'veil1']]) {
    await guest.evaluate((a) => window.__riftboundDebug.act({ type: 'talk', ...a }), { npc: boss.id, op, id });
    await wait(300);
  }
  const told = await until(() => {
    const P = window.__riftboundDebug.peek();
    return P.progress?.story?.on?.veil1 && P.progress.war?.side;
  }, guest);
  check(told === 'moon', `the guest's story: ${told}`);
  await guest.evaluate(() => window.__riftboundDebug.closeTalk());
  // Riding: the guest is faster on its own screen, and the host sees the mount.
  await host.evaluate(() => {
    window.__riftboundDebug.peek().slots[1].progress.stable = { have: ['deathcharger'], use: 'deathcharger', shoes: 0 };
  });
  // Mount at the protected centre of Hearthmere, away from wandering enemies.
  await put([1], 3464, 17530);
  await wait(6500);
  await guest.evaluate(() => window.__riftboundDebug.act({ type: 'mount' }));
  const rides = {
    guest: await until(() => window.__riftboundDebug.peek().player.mount, guest),
    host: await host.evaluate(() => window.__riftboundDebug.peek().slots[1].avatar.mount),
  };
  check(rides.guest === 'deathcharger' && rides.host === 'deathcharger', `riding: ${JSON.stringify(rides)}`);
  // Elite guards of the other side strike the guest.
  const at = await host.evaluate(() => {
    const e = window.__riftboundDebug.peek().enemies.find((e) => e.kind === 'elite' && e.side === 'sun');
    return [e.x + 60, e.y];
  });
  await put([1], ...at);
  const hit = await until(
    () => {
      const P = window.__riftboundDebug.peek();
      return P.player.hp < 999000 && P.enemies.some((e) => e.kind === 'elite');
    },
    guest,
    15000,
  );
  check(hit, 'the guards do not hurt the guest');
  // The raid, together.
  await put([0, 1], 58196, 7920);
  await wait(900);
  for (const p of [host, guest]) {
    await p.evaluate(() => window.__riftboundDebug.interact());
    await wait(500);
  }
  const inside = await until(() => window.__riftboundDebug.peek().player.x > 74951, guest);
  check(inside, 'the guest cannot enter the raid');
  await put([0, 1], 76252, 9300);
  const choir = await until(() => {
    const P = window.__riftboundDebug.peek();
    return P.maw.mode === 'choir' && P.enemies.filter((e) => e.kind === 'mawCantor').length === 2;
  }, guest);
  check(choir, 'the guest does not see the choir');
  const sees = await until(() => window.__riftboundDebug.peek().shapes.length > 0, guest, 12000),
    hurt = await until(() => window.__riftboundDebug.peek().player.hp < 999000, guest, 20000);
  check(sees && hurt, `the choir and the guest: shapes ${sees}, hurt ${hurt}`);
  await b1.close();
  await b2.close();
  console.log(JSON.stringify({ talks, told, rides, hit, inside, choir, sees, hurt }));
}
await runParts({ solo, online }, (name, part) => part());
if (problems.length) {
  console.error('FAILED\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('FACTIONS PASSED');
process.exit(0);
