// Combat, balancing and interface regression checks, run against Vite with the simulation clock under test control.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const p = await b.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&seed=12345');
  await p.waitForSelector('[data-class=ranger]');
  await p.click('[data-class=ranger]');
  await startCampaign(p);
  const before = await p.evaluate(async () => {
    const D = __riftboundDebug,
      P = D.peek(),
      a = P.player,
      tick = (n = 1) => D.step(1 / 60, n);
    const load = (name) => import('/src/' + name + '.js');
    const C = await load('core/state'),
      G = await load('player/progress'),
      A = await load('player/armory'),
      T = await load('player/talents'),
      M = await load('items/gear'),
      B = await load('player/combat'),
      H = await load('player/damage'),
      L = await load('items/loot'),
      S = await load('save/campaign'),
      R = await load('items/reach'),
      W = await load('world/chests'),
      F = await load('items/forge'),
      V = await load('items/vendors'),
      O = await load('player/origins'),
      U = await load('ui/spellbook'),
      K = await load('player/movement');
    const check = (ok, n) => {
      if (!ok) throw Error(n);
    };
    tick(5);
    check(a.nextXp === 72 && G.xpToNext(10) === 228, 'XP curve');
    check(G.milestoneXP({ xp: 600 }) === 7, 'milestone XP');
    check(!A.weaponArt(), 'starter art');
    const energy = a.energy;
    A.useArt();
    check(a.energy === energy && !a.artReady, 'starter attack');
    check(R.moonGear.length === 23 && R.moonArms.length === 8, 'new equipment');
    const totals = {};
    for (let i = 0; i < 10000; i++) {
      const k = W.rollRarity(() => (i + 0.5) / 10000);
      totals[k] = (totals[k] || 0) + 1;
    }
    check(totals.Epic === 50 && !totals.Legendary && totals.Common === 8400, 'chest distribution');
    const small = P.enemies.filter((e) => ['glassmoth', 'shardling'].includes(e.type));
    check(
      small.length >= 8 && small.every((e) => D.districtAt(e.x, e.y)?.id === 'reach' && !D.collides(e.x, e.y, 14)),
      'Reach placement',
    );
    const tavi = P.people.find((p) => p.id === 'tavi');
    check(tavi && D.districtAt(tavi.x, tavi.y)?.id === 'reach', 'questgiver');
    check(new Set(P.people.map((n) => n.id)).size === P.people.length, 'unique NPC identifiers');
    D.aim(a.x + 360, a.y);
    D.cast(0);
    tick(3);
    check(C.curSlot.drawnArrow && !C.projectiles.some((x) => x.arrow), 'bow did not draw');
    D.render();
    tick(8);
    check(C.projectiles.some((x) => x.arrow) && !C.curSlot.drawnArrow, 'arrow release');
    D.render();
    const hit = (hp, n) => B.dealSpellDamage({ hp, x: a.x, y: a.y }, n, 0);
    hit(3, 50);
    check(a.combatTotal === 3, 'overkill');
    hit(5, 60);
    check(a.combatTotal === 8, 'damage sum');
    C.state.time += 8;
    hit(7, 24);
    check(a.combatTotal === 7, 'new fight');
    for (const id of Object.keys(O.CLASS_DEFS)) {
      a.originLocked = false;
      O.chooseOrigin(id, 'human', true);
      const node = document.createElement('div');
      node.innerHTML = U.spellbook();
      check(
        node.querySelectorAll('article').length === 9 &&
          O.classOf().names.every((n) => node.textContent.includes(n)) &&
          !node.textContent.includes('undefined'),
        id + ' spells',
      );
    }
    a.originLocked = false;
    O.chooseOrigin('warrior', 'human', true);
    a.level = 10;
    a.nextXp = G.xpToNext(a.level);
    a.xp = 57;
    T.learnTalent('warrior.guardian.iron-body');
    const start = G.statTotals(),
      reduce = H.reduceIncoming(100);
    const bow = M.addRelic(R.moonArms[0], 'Rare');
    M.equipRelic(C.bag.indexOf(bow));
    check(C.bag.includes(bow), 'warrior equipped a bow');
    const it = M.addRelic(R.moonArms[4], 'Rare');
    it.stats = { attack: 26, vitality: 49, crit: 7, defense: 9, haste: 22 };
    const preview = G.statTotals(it),
      ix = C.bag.indexOf(it);
    M.equipRelic(ix, false, 'mainhand');
    const actual = G.statTotals();
    for (const k in actual) check(preview[k] === actual[k], 'gear did not match preview ' + k);
    check(actual.defense === start.defense + 9 && H.reduceIncoming(100) < reduce, 'defense');
    check(actual.attack === start.attack + 26 && a.shotDamage === actual.attack, 'attack');
    check(actual.vitality >= start.vitality + 49 && actual.vitality === a.max, 'vitality');
    check(actual.crit === start.crit + 7, 'crit');
    check(actual.haste === start.haste + 22, 'haste');
    C.state.skillCooldowns[0] = 1;
    K.tickPlayerTimers(0.2);
    check(Math.abs(C.state.skillCooldowns[0] - (1 - 0.2 * (1 + actual.haste / 100))) < 0.00001, 'cooldown');
    const critical = [];
    for (let i = 0; i < 3000; i++) critical.push(B.criticalDamage(100) > 101);
    check(Math.abs(critical.filter(Boolean).length / 30 - actual.crit) < 4, 'critical rate');
    M.equipRelic(ix, false, 'mainhand');
    check(JSON.stringify(G.statTotals()) === JSON.stringify(start), 'drift after swapping back');
    M.equipRelic(ix, false, 'mainhand');
    L.grantCurrency('coin', 20);
    L.grantCurrency('frostCrystal', 4);
    F.frontAction({ op: 'enchant', id: 'mainhand' });
    check(a.shotDamage === actual.attack + 3, 'enchant attack');
    const { BAG_LIMIT } = await load('core/validation');
    const wallet = C.lootState.coins;
    const bagSize = C.bag.length;
    C.bag.length = BAG_LIMIT;
    C.bag.fill({ id: 'test', name: 'Full bag' }, bagSize);
    F.frontAction({ op: 'craft', tier: 0 });
    check(!G.progress().pendingItems && C.lootState.coins === wallet && C.bag.length === BAG_LIMIT, 'paid for a full bag');
    C.bag.length = bagSize;
    // Old campaigns can contain unenhanced clothes with no stats property.
    delete C.gear.cloak.stats;
    const attack = a.shotDamage;
    F.frontAction({ op: 'enchant', id: 'cloak' });
    check(
      C.gear.cloak.stats?.attack === 3 && a.shotDamage === attack + 3 && C.lootState.coins === wallet - 14,
      'legacy gear enchantment did not charge and apply exactly once',
    );
    const gem = Object.values(V.VENDORS)
      .flatMap((v) => v.wares)
      .find((w) => w.name === 'Deep Sapphire');
    gem.give();
    check(a.talentHp === Math.round((a.max - a.talentHp) * 0.02), 'health talent refresh');
    const mixed = M.addRelic(R.moonArms[6], 'Rare');
    mixed.stats = { attack: 34, crit: 2 };
    check(!A.weaponArt(), 'rare attack');
    const blade = M.addRelic(R.moonArms[3], 'Legendary'),
      bi = C.bag.indexOf(blade);
    M.equipRelic(bi, false, 'mainhand');
    a.energy = 100;
    A.useArt();
    check(a.artReady > C.state.time && a.energy === 86, 'Legendary attack');
    M.equipRelic(bi, false, 'mainhand');
    const Pm = G.progress();
    for (const [k, v] of Object.entries(R.lensCost)) L.grantCurrency(k, v);
    const oldBag = C.bag.length;
    F.frontAction({ op: 'masterwork', id: 'axe' });
    check(!C.bag.some((it) => it.name === 'The Last Watch') && C.bag.length === oldBag, 'locked pattern');
    (Pm.story ??= { done: {}, on: {} }).done.secondmoon = 1;
    F.frontAction({ op: 'masterwork', id: 'bow' });
    check(C.bag.length === oldBag && L.canPay(R.lensCost), 'cross-class masterwork charged');
    F.frontAction({ op: 'masterwork', id: 'axe' });
    check(
      C.bag.some((it) => it.name === 'The Last Watch' && it.rarity === 'Legendary' && it.weapon === 'axe') &&
        !L.canPay(R.lensCost),
      'masterwork forging',
    );
    check(S.saveCampaign(), 'save');
    D.render();
    return { totals: G.statTotals(), slot: C.bag.indexOf(mixed) };
  });
  await p.keyboard.press('b');
  await p.evaluate(() => {
    __riftboundDebug.step(1 / 60, 3);
    __riftboundDebug.render();
  });
  await p.hover('[data-equip="' + before.slot + '"]');
  await p.waitForSelector('#itemHoverTip .statLoss', { visible: true, timeout: 5000 });
  assert.ok(await p.$('#itemHoverTip .statGain'));
  await p.goto(base + '?manual&seed=12345&resume=1');
  await startCampaign(p, { resume: true });
  const after = await p.evaluate(() => {
    const D = __riftboundDebug;
    D.step(1 / 60, 3);
    return { stats: D.stats(), xp: D.peek().player.xp };
  });
  assert.deepEqual(after.stats, before.totals);
  assert.equal(after.xp, 57);
  await p.keyboard.press('p');
  await p.waitForSelector('.codex article', { visible: true, timeout: 5000 });
  assert.deepEqual(errors, []);
  console.log('All five stats, equip preview, gem, enchant, reload, 6 spellbooks, bow, meter, loot and Moonglass passed.');
} finally {
  await b.close();
}
