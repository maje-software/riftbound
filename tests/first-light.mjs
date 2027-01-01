// Run against the local Vite development server so the checks can inspect game state between frames.
import puppeteer, { base, startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  for (const suite of ['Hemomancer', 'Prologue', 'Classes', 'Entrances', 'Cinderclock']) {
    await page.goto(base + '?manual&seed=12345', { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__riftboundDebug?.peek);
    await page.click(suite === 'Hemomancer' ? '[data-class=hemomancer]' : '[data-class=warrior]');
    await startCampaign(page);
    const result = await page.evaluate(async (suite) => {
      const D = __riftboundDebug,
        P = D.peek(),
        a = P.player,
        w = await import('/src/world/works.js'),
        J = await import('/src/quests/journey.js'),
        C = await import('/src/core/state.js'),
        G = await import('/src/player/progress.js'),
        A = await import('/src/player/talents.js'),
        S = await import('/src/player/strike.js'),
        B = await import('/src/core/constants.js'),
        step = (n = 3) => {
          D.step(1 / 60, n);
          D.render();
        },
        move = (o, x = 0, y = 0) => {
          D.teleport(o.x + x, o.y + y);
          step();
        },
        test = (k, m) => {
          if (!k) throw Error(m);
        },
        act = (type, fields = {}) => {
          D.act({ type, ...fields });
          step();
        },
        quest = (id) => J.questById(id),
        q = (id) => J.accept(quest(id)),
        end = (id) => J.finish(quest(id)),
        boss = () => P.enemies.find((e) => e.kind === 'clockmaker' && e.hp > 0),
        slay = (e) => S.strike(e, 99999, 0);
      if (suite === 'Hemomancer') {
        (await import('/tests/veteran.mjs')).veteranKit();
        await (async () => {
          const H = await import('/src/player/abilities/hemomancer.js'),
            c = H.crimson();
          step(20);
          const [r, l] = c.allies;
          const cast = (i) => {
            C.state.skillCooldowns.fill(0);
            a.energy = 100;
            D.cast(i);
            step();
          };
          r.hp = 25;
          l.hp = 50;
          act('focus', { index: 1 });
          cast(3);
          test(c.bond?.p === r && c.bond?.q === l, 'bond');
          cast(0);
          test(c.orbs.length, 'flight');
          step(35);
          test(r.hp > 35 && l.hp > 53 && r.memory > C.state.time && r.circulation > C.state.time, 'healing');
          cast(2);
          test(r.shell > 18 && (await import('/src/player/healing.js')).applyShell(r, 10) === 0, 'shield');
          cast(1);
          step(30);
          test(c.stream && r.hp > 51 && H.mastered(), 'stream mastery');
          C.mouseWorld.known = true;
          C.mouseWorld.x = a.x;
          C.mouseWorld.y = a.y;
          cast(4);
          test(a.energy >= 92 && l.shell > 0 && c.bank, 'mastery ' + a.energy);
          r.hp = r.max;
          step(122);
          test(c.bank.stored > 0, 'reservoir');
          l.hp = 20;
          cast(4);
          test(!c.bank && l.hp > 42, 'burst');
          r.hp = 10;
          l.hp = 10;
          act('ultimate');
          step(330);
          test(c.affinity === 100 && c.eclipse > C.state.time && l.hp > 36, 'eclipse ' + c.affinity);
          return [c.casts, c.affinity, l.hp];
        })();
        return await (async () => {
          const H = await import('/src/player/abilities/hemomancer.js'),
            c = H.crimson();
          step(194);
          c.allies[0].hp = 20;
          step(26);
          test(!c.eclipse && c.allies[0].hp > 60, 'pulse');
          return 'Final wave OK';
        })();
      }
      if (suite === 'Prologue') {
        return await (async () => {
          const map = await import('/src/world/map.js'),
            death = await import('/src/player/death.js');
          const hale = P.people.find((n) => n.id === 'hale');
          move(hale);
          const nearby = () =>
            P.enemies.filter((e) => e.hp > 0 && e.kind === 'stalker' && Math.hypot(e.x - hale.x, e.y - hale.y) < 830);
          test(nearby().length >= 6, 'missing starting pack near Hale');
          step(3000);
          test(a.hp === a.max && !P.enemies.some((e) => e.kind === 'dogmonkey') && P.blood.state === 'hidden', 'unsafe');
          test(q('ember1'), 'accept');
          // Sentries can kill the western pack during the safety check. Allow one 27-second respawn cycle.
          for (let ticks = 0; nearby().length < 6 && ticks < 28 * 60; ticks += 30) D.step(1 / 60, 30);
          const pack = nearby().slice(0, 6);
          test(pack.length === 6, 'only ' + pack.length + ' living stalkers near Hale after respawn');
          for (const [i, e] of pack.entries()) {
            slay(e);
            test(e.hp <= 0 && J.ready(quest('ember1')) === (i === 5), 'quest readiness after kill ' + (i + 1));
            if (i < 5) test(J.story().on.ember1.have === i + 1, 'incorrect kill credit at ' + (i + 1));
          }
          test(end('ember1'), 'end');
          test(q('ember2'), 'accept dry wood');
          const { watchTimber } = await import('/src/world/breakables.js');
          const { signalCart } = await import('/src/world/emberwatch.js');
          const tree = watchTimber().sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y))[0];
          move(tree, 60);
          for (let i = 0; i < 3 && tree.hp; i++) {
            D.act({ type: 'build', op: 'axe', site: tree.id });
            step(24);
            test(!C.state.dead && P.blood.state === 'hidden', 'unsafe wood');
          }
          test(!tree.hp && J.stepOf(quest('ember2'))?.type === 'repair' && !end('ember2'), 'cart still broken');
          move(signalCart(), 0, 35);
          D.interact();
          step();
          test(!C.state.dead && P.blood.state === 'hidden', 'unsafe signal');
          test(end('ember2'), 'dry wood turnin');
          test(q('ember3'), 'road');
          J.talked(quest('ember3'));
          test(G.progress().waypoints.includes('hold-moon') && G.progress().waypoints.includes('hold-sun'), 'capitals');
          const early = [a.level, a.xp, a.nextXp, A.unspent()];
          const m = P.strongholds[1];
          move(m);
          C.state.dead = true;
          death.respawnPlayer();
          test(Math.hypot(m.x - a.x, m.y - a.y) < 500, 'waypoint');
          move(map.sealSite);
          step(780);
          test(!P.ritual.awake, 'voluntary');
          D.interact();
          step(130);
          test(P.ritual.awake && P.enemies.some((e) => e.kind === 'dogmonkey'), 'wave');
          move(hale);
          step(4);
          test(!P.ritual.awake && !P.enemies.some((e) => e.kind === 'dogmonkey'), 'reset');
          move(map.startingBloodAltar);
          test(P.blood.state === 'hidden', 'auto summon');
          D.interact();
          step();
          test(P.blood.state === 'summoning', 'blood god');
          step(405);
          return [early, P.blood.state];
        })();
      }
      if (suite === 'Classes') {
        return await (async () => {
          const { veteranKit } = await import('/tests/veteran.mjs'),
            O = await import('/src/player/origins.js'),
            sig = await import('/src/player/signatures.js'),
            T = await import('/src/player/talentTrees.js');
          const list = [];
          step(5);
          for (const id of Object.keys(T.TREES)) {
            a.originLocked = false;
            O.chooseOrigin(id, 'human', true);
            veteranKit();
            a.level = 1;
            a.inv = 99;
            const dummy = P.enemies.find((e) => e.kind === 'stalker');
            Object.assign(dummy, { x: a.x + 120, y: a.y, hp: 99999, max: 99999 });
            Object.assign(C.mouseWorld, { x: dummy.x, y: dummy.y, known: true });
            a.ultReady = 0;
            act('ultimate');
            test(a.ultReady > C.state.time, id + ' ult');
            for (const tr of A.myTrees()) {
              a.talentRanks = {};
              a.sigReady = 0;
              a.energy = 100;
              a.level = 1;
              A.applyTalents();
              A.learnTalent(tr.talents[0].id);
              test(A.unspent() === 0 && sig.signature()?.id === tr.id, tr.name + ' learn');
              act('signature');
              test(a.sigReady > C.state.time, tr.id + ' cast');
              step(5);
              a.level = 31;
              for (const x of tr.talents) while (!A.blockedBy(x) && A.spentTotal() < 30) A.learnTalent(x.id);
              A.learnTalent(tr.tiers[6][0].id);
              test(
                A.spentTotal() === 31 && A.rankOf(tr.tiers[6][0].id) === 1,
                'capstone ' + id + ' ' + tr.name + ' ' + A.spentTotal(),
              );
              list.push(tr.id);
            }
          }
          return list;
        })();
      }
      if (suite === 'Entrances') {
        return await (async () => {
          const list = [];
          for (const [key, gate] of [
            ['verdant', B.DUNGEON_GATE],
            ['maw', B.MAW_GATE],
            ['belfry', P.belfryGate],
            ['warren', P.warrenGate],
            ['mine', w.hatch],
          ]) {
            a.level = 1;
            move(gate);
            D.interact();
            step();
            test(B.pocketAt(a.x, a.y) === key, 'blocked ' + key + ' ' + a.x);
            list.push(key);
            D.interact();
            step();
            test(!B.pocketAt(a.x, a.y), 'exit ' + key);
          }
          return list;
        })();
      }
      if (suite === 'Cinderclock') {
        test(q('foundry'), 'accept');
        move(w.hatch);
        test(a.level === 1 && A.unspent() === 1, 'starter point');
        await (async () => {
          D.interact();
          step();
          test(w.works.mode === 'first', 'gate ' + w.works.mode);
          move(w.floors[0], -117);
          step(92);
          return [w.works.mode, boss()?.hp, w.works.text];
        })();
        await (async () => {
          slay(boss());
          step();
          for (const l of w.switches) {
            move(l);
            D.interact();
            step();
          }
          test(w.works.power === 3, 'switches');
          move(w.floors[1], -118);
          step(94);
          return [w.works.text, boss()?.hp];
        })();
        return await (async () => {
          a.inv = 8;
          step(368);
          test(
            w.works.hazards.some((h) => h.safe),
            'safe',
          );
          slay(boss());
          step();
          (await import('/tests/collect.mjs')).collect();
          test(
            C.bag.some((it) => it.name === 'Heart of the Works'),
            'loot',
          );
          test(J.ready(quest('foundry')), 'credit');
          move(w.floors[1]);
          D.interact();
          step();
          test(w.works.mode === 'idle', 'exit');
          return [a.level, a.hp, w.works.mode, a.x];
        })();
      }
    }, suite);
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(suite, 'passed', result);
  }
} finally {
  await browser.close();
}
