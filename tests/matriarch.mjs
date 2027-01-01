// The Armored Matriarch: every rule of the fight, then the fight online (the guest sees and dodges the same attacks).
// Needs `npm run dev` and `npm run relay`.
//   node tests/matriarch.mjs [baseUrl] [--relay ws://...] [--only solo|online]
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
  const r = await p.evaluate(async () => {
    (await import('/tests/veteran.mjs')).veteranKit();
    const { xpToNext } = await import('/src/player/progress.js');
    const D = window.__riftboundDebug,
      P = D.peek(),
      me = P.player,
      M = P.matriarch,
      dt = 1 / 60,
      den = D.den,
      out = {};
    const mom = () => P.enemies.find((e) => e.kind === 'matriarch' && e.hp > 0),
      cubs = () => P.enemies.filter((e) => e.kind === 'matriarchCub' && e.hp > 0);
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
      xp = () => {
        let t = me.xp;
        for (let l = 1; l < me.level; l++) t += xpToNext(l);
        return t;
      };
    me.max = me.hp = 1e6;
    P.enemies.length = 0; // no wild enemies wandering into the den
    const start = () => {
      D.teleport(den.x, den.y + 120);
      D.step(dt, 2);
      D.interact();
      D.step(dt, 110);
    };
    // Keeps the mother and cubs from acting on their own, to test one attack at a time.
    const freeze = () => {
      const m = mom();
      m.act = 'walk';
      m.ai.chargeTo = null;
      for (const k of ['next', 'swipe', 'slam', 'roar', 'spikes', 'shoulder', 'protect', 'stay']) m.ai[k] = 999;
      m.ai.far = -999;
      M.hazards.length = 0;
      for (const c of cubs()) {
        c.act = 'walk';
        c.buried = false;
        c.ai.trick = 999;
      }
    };
    const attack = (kind, x, y) => {
      freeze();
      Object.assign(mom(), { x: den.x, y: den.y });
      D.teleport(x, y);
      for (const c of cubs()) {
        c.x = den.x;
        c.y = den.y - 400;
        c.ai.goal = { x: c.x, y: c.y };
      }
      const ai = mom().ai;
      ai[kind] = 0;
      ai.next = 0;
      D.step(dt, 2);
      ai.next = 999;
      return M.hazards
        .filter((h) => h.kind === { slam: 'wave', roar: 'roar', spikes: 'spike', shoulder: 'plate', swipe: 'swipe' }[kind])
        .map((h) => ({ ...h }));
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

    const gift = (g) => cubs().find((c) => c.gift === g),
      now = () => {
        const h = attack('slam', den.x + 300, den.y)[0],
          roar = attack('roar', den.x + 250, den.y)[0];
        return {
          deals: +(h.dmg / 62.4).toFixed(3),
          takes: +mom().takes.toFixed(3),
          windup: +h.wait.toFixed(2),
          roar: Math.round(roar.reach),
          armor: +M.armor.toFixed(1),
          power: +M.power.toFixed(2),
          max: mom().max,
        };
      };
    start();
    out.blessed = [now()];
    M.state = 'asleep';
    P.enemies.length = 0;
    start();
    out.started = M.state === 'fighting' && cubs().length === 2;
    for (let i = 0; i < 240; i++) {
      me.hp = me.max;
      D.step(dt);
    }
    out.storm = [D.weather().blizzard];
    out.blocksOthers = (() => {
      D.teleport(P.arena.x, P.arena.y);
      D.interact();
      D.step(dt);
      const busy = P.arena.state === 'idle';
      D.teleport(den.x, den.y + 120);
      return busy;
    })();

    // Groundbreaker: standing still and running away both get hit; a dash or the mage's teleport goes through.
    out.waves = [attack('slam', den.x + 300, den.y).length];
    out.waveStill = lose(240);
    attack('slam', den.x + 200, den.y);
    D.moveTo(den.x + 800, den.y);
    out.waveRun = lose(260);
    D.moveTo(null);
    const through = (move) => {
      attack('slam', den.x + 300, den.y);
      let used = false;
      return lose(240, () => {
        const h = M.hazards.find((h) => h.kind === 'wave');
        if (!used && h && h.age > h.wait && 300 - (50 + (h.age - h.wait) * 235) < 60) {
          used = true;
          me.energy = 100;
          move();
        }
      });
    };
    out.waveDash = through(() => {
      D.keys({ a: true });
      D.dash();
      D.step(dt);
      D.keys({});
    });
    out.waveTeleport = through(() => {
      D.aim(den.x, den.y);
      D.cast(4);
    });

    // Roar: hits in front of her, not behind her.
    attack('roar', den.x + 250, den.y);
    out.roarFront = lose(150);
    attack('roar', den.x + 250, den.y);
    D.teleport(den.x - 200, den.y);
    out.roarBehind = lose(150);

    // The fury cub's echo: the same attack behind her, later and half as strong.
    out.echo = ['roar', 'swipe'].map((k) => {
      const [a, b, ...more] = attack(k, den.x + (k === 'roar' ? 250 : 120), den.y);
      return (
        !!b &&
        !more.length &&
        b.echo &&
        b.wait > a.wait + 0.5 &&
        Math.abs(b.dmg / a.dmg - 0.5) < 0.01 &&
        Math.abs(Math.abs(a.angle - b.angle) - Math.PI) < 0.01
      );
    });
    // Shoulder slam: eight pieces with a marker each; standing on one hurts, beside it doesn't.
    const pieces = attack('shoulder', den.x + 250, den.y);
    out.plates = pieces.length;
    out.plateStay = lose(150);
    attack('shoulder', den.x + 250, den.y);
    D.teleport(den.x + 250, den.y + 500);
    out.plateLeave = M.hazards.every((h) => Math.hypot(h.x - me.x, h.y - me.y) > h.r + 20) ? lose(150) : 0;
    // The ice wall: no way out on foot, with a dash or a teleport.
    const wall = (move) => {
      freeze();
      D.teleport(den.x + 560, den.y);
      D.step(dt, 2);
      let far = 0;
      for (let i = 0; i < 200; i++) {
        if (i % 60 === 0) {
          me.energy = 100;
          move();
        }
        D.step(dt);
        far = Math.max(far, dist(me, den));
      }
      D.keys({});
      D.moveTo(null);
      return Math.round(far);
    };
    out.wall = [
      wall(() => D.keys({ d: true })),
      wall(() => {
        D.keys({ d: true });
        D.dash();
      }),
      wall(() => {
        D.aim(den.x + 1500, den.y);
        D.cast(4);
      }),
    ];
    // Nobody near: she slumbers, all three heal, she takes half; coming close wakes her.
    freeze();
    Object.assign(mom(), { x: den.x - 200, y: den.y, hp: 5000 });
    for (const c of cubs()) c.hp = 1000;
    D.teleport(den.x + 450, den.y);
    mom().ai.far = 0;
    D.step(dt, 60);
    const awake = mom().takes;
    out.notYet = mom().act === 'walk';
    D.step(dt, 120);
    out.slumbers = mom().act === 'slumber';
    const was = mom().hp;
    D.step(dt, 60);
    out.heals = [Math.round(mom().hp - was), cubs().every((c) => c.hp > 1000)];
    out.slumberTakes = +(mom().takes / awake).toFixed(2);
    D.render();
    D.teleport(den.x + 60, den.y);
    D.step(dt, 3);
    out.wakes = mom().act !== 'slumber';
    mom().hp = mom().max;
    for (const c of cubs()) c.hp = c.max;
    // She aims ahead: keep walking and the first spike erupts under you.
    freeze();
    Object.assign(mom(), { x: den.x, y: den.y - 300 });
    D.teleport(den.x - 350, den.y + 100);
    D.keys({ d: true });
    D.step(dt, 40);
    mom().ai.spikes = 0;
    mom().ai.next = 0;
    D.step(dt, 2);
    mom().ai.next = 999;
    const first = M.hazards.filter((h) => h.kind === 'spike').sort((a, b) => a.wait - b.wait)[0];
    out.leads = Math.round(first.x - me.x);
    while (first.age < first.wait) D.step(dt);
    out.leadMiss = Math.round(dist(first, me));
    D.keys({});

    // Permafrost: 3-5 marked spots, each with its own timing; standing on one hurts, leaving it doesn't.
    out.spikes = [];
    for (let i = 0; i < 12; i++) {
      const s = attack('spikes', den.x + 300, den.y);
      out.spikes.push(s.length);
      out.sameTiming ||= new Set(s.map((h) => h.wait.toFixed(2))).size !== s.length;
    }
    out.spikeStay = lose(160);
    attack('spikes', den.x + 300, den.y);
    D.teleport(den.x - 300, den.y);
    out.spikeLeave = lose(160);

    // Protective instinct: next to a cub she turns and swipes at once, from any distance.
    freeze();
    const c0 = cubs()[0];
    Object.assign(mom(), { x: den.x - 250, y: den.y, face: Math.PI });
    c0.x = den.x + 60;
    c0.y = den.y;
    c0.ai.goal = { x: c0.x, y: c0.y };
    D.teleport(den.x + 120, den.y);
    mom().ai.protect = 0;
    D.step(dt);
    out.turnsAtOnce = Math.abs(mom().face) < 0.2 && ['lunge', 'swipe'].includes(mom().act);
    out.protectHit = lose(100);

    // Slipping cub: slides far and knocks into players. Burrowing cub: gone, untouchable, comes up elsewhere.
    freeze();
    c0.ai.goal = null;
    const from = { x: c0.x, y: c0.y };
    c0.act = 'wobble';
    c0.actT = 0;
    c0.actFor = 0.1;
    let far = 0;
    for (let i = 0; i < 120; i++) {
      D.step(dt);
      far = Math.max(far, dist(c0, from));
    }
    out.slid = Math.round(far);
    freeze();
    c0.act = 'dig';
    c0.actT = 0;
    c0.actFor = 0.2;
    D.step(dt, 30);
    const under = { x: c0.x, y: c0.y, hp: c0.hp };
    out.buried = c0.buried;
    me.energy = 100;
    D.teleport(c0.x - 60, c0.y);
    D.aim(c0.x, c0.y);
    D.cast(0);
    D.step(dt, 30);
    out.safeUnderground = c0.hp === under.hp;
    freeze.call();
    c0.buried = true;
    c0.act = 'under';
    c0.actT = 0;
    D.step(dt, 160);
    out.resurfaced = !c0.buried && dist(c0, under) > 150;

    // Hurt cubs hide behind their mother, who holds her ground; a burrowing one makes her charge and leave the other.
    freeze();
    Object.assign(mom(), { x: den.x, y: den.y });
    D.teleport(den.x + 400, den.y);
    for (const c of cubs()) {
      c.hp = c.max * 0.3;
      c.x = den.x + 100;
      c.y = den.y + 100 * c.side;
      c.ai.cower = 0;
    }
    D.step(dt, 150);
    for (const c of cubs()) c.ai.trick = 999;
    out.hidden = cubs().every((c) => c.scared && c.x < mom().x - 50 && dist(c, mom()) < 130);
    out.holdsGround = mom().guarding && dist(mom(), den) < 5;
    const [digger, other] = cubs();
    digger.act = 'dig';
    digger.actT = 0;
    digger.actFor = 0.2;
    let charged = false,
      leftBehind = 0;
    for (let i = 0; i < 200; i++) {
      D.step(dt);
      charged ||= mom().act === 'charge';
      leftBehind = Math.max(leftBehind, dist(mom(), other));
    }
    out.charged = charged;
    out.leftBehind = Math.round(leftBehind);
    out.reached = Math.round(dist(mom(), digger));

    // Cub deaths: grief, then more damage dealt and taken, more waves with gaps.
    const strike = () => {
      freeze();
      me.shotDamage = 100;
      const m = mom();
      m.hp = m.max;
      let best = 0;
      for (let i = 0; i < 12; i++) {
        m.x = den.x;
        m.y = den.y;
        D.teleport(den.x + 130, den.y);
        D.aim(m.x, m.y);
        me.energy = 100;
        const hp = m.hp;
        D.cast(0);
        D.step(dt, 40);
        const d = hp - m.hp;
        if (d > 0 && (!best || d < best)) best = d;
      }
      return best;
    };
    const slam = () => {
      const w = attack('slam', den.x + 300, den.y);
      out.waves.push(w.length);
      out.gaps = (out.gaps ?? true) && w.every((h) => h.gap !== null && Math.abs(h.gap) < 0.95) && Math.abs(w[0].gap) > 0.4;
      const waits = w.map((h) => h.wait);
      (out.spans ??= []).push(+(Math.max(...waits) - Math.min(...waits)).toFixed(2));
      // On foot, without dashing: walk from opening to opening, ten times. Nothing may hit.
      const walked = [];
      for (let k = 0; k < 10; k++) {
        attack('slam', den.x + 300, den.y);
        walked.push(
          lose(400, () => {
            const h = M.hazards
              .filter((h) => h.kind === 'wave')
              .find((h) => 50 + (h.age - h.wait) * 235 < Math.hypot(me.x - den.x, me.y - den.y) + 24);
            if (h) D.moveTo(den.x + Math.cos(h.gap) * 300, den.y + Math.sin(h.gap) * 300);
          }),
        );
        D.moveTo(null);
      }
      (out.walked ??= []).push(walked.filter(Boolean).length);
      return w[0].dmg;
    };
    const kill = (c) => {
      c.buried = false;
      c.act = 'walk';
      c.hp = 1;
      D.teleport(c.x - 70, c.y);
      D.aim(c.x, c.y);
      me.energy = 100;
      for (let i = 0; i < 60 && c.hp > 0; i++) {
        D.aim(c.x, c.y);
        if (i % 30 === 0) D.cast(0);
        D.step(dt);
      }
    };
    // The blessings: frost = less damage taken and growing armor, fury = more damage, faster and wider; stronger with time.
    freeze();
    D.step(dt, 60 * 30);
    out.blessed.push(now());
    const taken = [strike()];
    const xp0 = xp();
    kill(gift('frost'));
    out.mourns = mom()?.act === 'mourn';
    out.cubXp = xp() - xp0;
    out.half = [+mom().takes.toFixed(2)];
    freeze();
    D.step(dt, 60 * 9);
    out.half.push(+mom().takes.toFixed(2));
    slam();
    out.blessed.push(now());
    kill(gift('fury'));
    slam();
    freeze();
    D.step(dt, 60);
    out.blessed.push(now());
    taken.push(strike());
    out.takesMore = taken[1] / taken[0];
    // Enraged: standing in the gap of each wave is safe.
    const w = attack('slam', den.x + 300, den.y);
    out.gapSafe = lose(400, () => {
      const h = M.hazards.filter((h) => h.kind === 'wave').find((h) => 50 + (h.age - h.wait) * 235 < 330);
      if (h) D.teleport(den.x + Math.cos(h.gap) * 300, den.y + Math.sin(h.gap) * 300);
    });
    D.render();

    // Victory: reward once, she is gone for a while; leaving or dying resets her.
    const bag = P.bag.length,
      m = mom();
    m.hp = 1;
    freeze();
    D.teleport(m.x + 130, m.y);
    D.aim(m.x, m.y);
    me.energy = 100;
    D.cast(0);
    D.step(dt, 60);
    out.fell = M.state === 'fallen' && P.ancient.state === 'farewell' && P.bag.length === bag;
    out.cleared = !P.enemies.some((e) => e.matriarchMob);
    P.ancient.state = 'quiet';
    P.ancient.cubs.length = 0;
    M.state = 'asleep';
    D.step(dt, 3);
    start();
    D.teleport(den.x, den.y + 1200);
    D.step(dt, 240);
    D.step(dt, 240);
    out.storm.push(D.weather().blizzard);
    out.leavingResets = M.state === 'asleep' && !P.enemies.some((e) => e.matriarchMob);
    start();
    me.max = me.hp = 50;
    let i = 0;
    while (!P.dead && i++ < 3000) {
      me.inv = 0;
      D.step(dt);
    }
    D.step(dt, 300);
    out.deathResets = M.state === 'asleep' && !P.enemies.some((e) => e.matriarchMob);
    return out;
  });
  await b.close();
  check(r.started, 'E did not start the fight with two cubs');
  check(r.blocksOthers, 'the arena started during the fight');
  check(r.waves.join() === '1,4,5' && r.gaps, `waves per dead cub: ${r.waves}, gaps ${r.gaps}`);
  check(r.spans.join() === '1.05,2.1', `the rings take ${r.spans} s instead of 1.05 and 2.1`);
  check(
    r.walked.every((n) => n === 0),
    `walking through the openings was hit in ${r.walked} of 10 tries`,
  );
  check(
    r.storm[0] > 0.8 && r.storm[1] < 0.1,
    `the snow must turn into a blizzard during the fight and calm down after it: ${r.storm}`,
  );
  check(r.waveStill > 0 && r.waveRun > 0, `the ring must hit those who stand (${r.waveStill}) or run (${r.waveRun})`);
  check(r.waveDash === 0 && r.waveTeleport === 0, `dash/teleport through the ring still hurt: ${r.waveDash}/${r.waveTeleport}`);
  check(
    r.roarFront > 0 && r.roarBehind > 0 && r.roarBehind < r.roarFront * 0.6,
    `roar: in front ${r.roarFront}, behind ${r.roarBehind}`,
  );
  check(r.echo.every(Boolean), `echoes of roar and swipe: ${r.echo}`);
  check(
    r.plates === 8 && r.plateStay > 0 && r.plateLeave === 0,
    `shoulder slam: ${r.plates} pieces, stay ${r.plateStay}, leave ${r.plateLeave}`,
  );
  check(
    r.wall.every((d) => d > 580 && d <= 620),
    `the ice wall let somebody go ${r.wall} far`,
  );
  check(
    r.notYet && r.slumbers && r.heals[0] > 150 && r.heals[1] && Math.abs(r.slumberTakes - 0.5) < 0.02 && r.wakes,
    `slumber: too early ${!r.notYet}, sleeps ${r.slumbers}, heals ${r.heals}, takes x${r.slumberTakes}, wakes ${r.wakes}`,
  );
  check(r.leads > 80 && r.leadMiss < 52, `aiming ahead: ${r.leads} in front, missed by ${r.leadMiss}`);
  check(
    r.spikes.every((n) => n >= 3 && n <= 5) && new Set(r.spikes).size > 1 && !r.sameTiming,
    `spikes: ${r.spikes}, same timing ${r.sameTiming}`,
  );
  check(r.spikeStay > 0 && r.spikeLeave === 0, `spikes: stay ${r.spikeStay}, leave ${r.spikeLeave}`);
  check(r.turnsAtOnce && r.protectHit > 0, `protective instinct: turns ${r.turnsAtOnce}, damage ${r.protectHit}`);
  check(r.slid > 200, `the cub only slid ${r.slid}`);
  check(
    r.buried && r.safeUnderground && r.resurfaced,
    `burrow: buried ${r.buried}, safe ${r.safeUnderground}, resurfaced ${r.resurfaced}`,
  );
  check(r.hidden && r.holdsGround, `hurt cubs hide ${r.hidden}, mother holds her ground ${r.holdsGround}`);
  check(
    r.charged && r.leftBehind > 200 && r.reached < 160,
    `charge ${r.charged}, other cub left ${r.leftBehind} behind, ends ${r.reached} from the digger`,
  );
  check(r.mourns && r.cubXp > 0, `cub death: mourns ${r.mourns}, XP ${r.cubXp}`);
  const [early, late, oneLeft, none] = r.blessed,
    near = (a, b) => Math.abs(a - b) < 0.03;
  check(
    near(early.deals, 1 + 0.2 * early.power) &&
      early.deals >= 1.2 &&
      near(early.takes, (0.49 * (1 - 0.2 * early.power) * 100) / (100 + early.armor)),
    `blessings: ${JSON.stringify(early)}`,
  );
  check(
    late.power > early.power + 0.15 && late.deals > early.deals && late.takes < early.takes && late.armor > early.armor + 5,
    `they must grow: ${JSON.stringify([early, late])}`,
  );
  check(r.half[0] < 1.1 && r.half[1] === 1.2 && oneLeft.armor === 0, `frost must fade after that cub's death: takes ${r.half}`);
  check(near(oneLeft.deals, 1.4 * (1 + 0.2 * oneLeft.power)), `rage while the fury cub lives: ${JSON.stringify(oneLeft)}`);
  check(
    near(none.deals, 1.75) && none.takes === 1.35 && r.takesMore > 2,
    `no blessings left: ${JSON.stringify(none)}, takes x${r.takesMore}`,
  );
  check(
    early.windup === 0.82 && none.windup === 0.76 && early.roar === 611 && none.roar === 470,
    `windup ${early.windup}/${none.windup}, roar ${early.roar}/${none.roar}`,
  );
  check(early.max === 20280 && oneLeft.max === 16900, `maximum health ${early.max} > ${oneLeft.max}`);
  check(r.gapSafe === 0, `standing in the gaps still cost ${r.gapSafe}`);
  check(r.fell && r.cleared, `her death must start the farewell: ${r.fell}, cleared ${r.cleared}`);
  check(r.leavingResets && r.deathResets, `reset: leaving ${r.leavingResets}, dying ${r.deathResets}`);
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
  await wait(800);
  const gid = await guest.evaluate(() => window.__riftboundDebug.net().myId);
  await host.evaluate((id) => {
    const D = window.__riftboundDebug,
      P = D.peek();
    for (const s of P.slots) {
      s.avatar.max = s.avatar.hp = 1e6;
      const den = window.__riftboundDebug.den;
      s.avatar.x = den.x + (s.id === id ? 40 : -10);
      s.avatar.y = den.y + 120;
      s.avatar.tp = (s.avatar.tp || 0) + 1;
    }
  }, gid);
  await wait(700);
  await host.evaluate(() => window.__riftboundDebug.interact());
  // Both browsers must show the same fight: entities, health bar and attacks.
  // Up to 30 s: a loaded machine runs the fight slower (it stops as soon as enough was seen).
  const seen = { kinds: new Set(), hits: 0 };
  let full = 1e6,
    view;
  for (let i = 0; i < 150; i++) {
    await wait(200);
    view = await guest.evaluate(() => {
      const D = window.__riftboundDebug,
        P = D.peek();
      return {
        state: P.matriarch.state,
        mobs: P.enemies.filter((e) => e.matriarchMob).length,
        kinds: P.matriarch.hazards.map((h) => h.kind),
        hp: P.player.hp,
        bar: getComputedStyle(document.getElementById('bossCard')).display,
      };
    });
    view.kinds.forEach((k) => seen.kinds.add(k));
    if (view.hp < full) {
      seen.hits++;
      full = view.hp;
    }
    if (seen.kinds.size >= 3 && seen.hits) break;
  }
  const hp = await host.evaluate(() => window.__riftboundDebug.peek().enemies.find((e) => e.kind === 'matriarch')?.max);
  check(view.state === 'fighting' && view.mobs === 3 && view.bar === 'block', `guest view: ${JSON.stringify(view)}`);
  check(seen.kinds.size >= 2 && seen.hits > 0, `guest saw ${[...seen.kinds]} and was hit ${seen.hits} times`);
  check(hp === Math.round(16900 * 1.75 * 1.2), `health for two players: ${hp}`);
  await b1.close();
  await b2.close();
  return { room, attacksSeenByGuest: [...seen.kinds], guestHits: seen.hits, hp };
}

await runParts({ solo, online });
console.log(problems.length ? 'MATRIARCH TEST FAILED\n- ' + problems.join('\n- ') : 'Matriarch test passed');
process.exit(problems.length ? 1 : 0);
