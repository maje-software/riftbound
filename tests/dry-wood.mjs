// Dry Wood on the normal palette. Only the prior quest and the initial approach to Hale are staged.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture, wait } from './browser.mjs';

const touch = process.argv.includes('--touch');
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768, hasTouch: touch } });
try {
  const errors = [];
  const p = await openGame(browser, { classId: 'ranger', raceId: 'sylvan', errors });
  await p.evaluate(async () => {
    const D = __riftboundDebug;
    const { progress } = await import('/src/core/record.js');
    const { lines } = await import('/src/ui/larkLines.js');
    const { story, questById, ready, finish, questPlaces } = await import('/src/quests/journey.js');
    const { personById } = await import('/src/quests/people.js');
    const { signalCart } = await import('/src/world/emberwatch.js');
    const { mapFrame } = await import('/src/ui/mapFrame.js');
    const { setHudNextAt, renderHud } = await import('/src/ui/hud.js');
    const { dialogueFrame } = await import('/src/ui/dialogue.js');
    const { records } = await import('/src/ui/tracker.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const { player, gear, bag } = await import('/src/core/state.js');
    const { collides } = await import('/src/world/collision.js');
    const V = await import('/src/render/canvas.js');
    const { terrainZ } = await import('/src/world/elevation.js');
    const { trail } = await import('/src/render/lark.js');
    const { change, keyAt } = await import('/src/world/earthworks.js');
    let t = performance.now();
    const tick = (n = 10) => {
      D.step(1 / 60, n);
      for (let i = 0; i < n; i++) dialogueFrame((t += 1000 / 60));
      records(true);
      setHudNextAt(0);
      renderHud();
      mapFrame();
      D.render();
    };
    const h = personById('hale');
    const cart = signalCart();
    const q = questById('ember2');
    const task = () => story().on.ember2;
    const check = (ok, message) => {
      if (!ok) throw Error(message);
    };
    // Reloading a save made before patrol carts must not take away a completed hand-in.
    const read = (stage) => {
      const hero = structuredClone(heroData());
      hero.progress.story = { on: { ember2: stage }, done: { ember1: 1 } };
      return readHero(JSON.stringify(hero)).progress.story.on.ember2;
    };
    check(read({ step: 1, have: 0, got: [] }).step === 2, 'old hand-in no longer ready');
    const old = read({ step: 0, have: 3, got: [2, 3, 4] });
    check(old.have === 3 && old.step === 0 && old.beacon, 'lost old kindling');
    check(read({ step: 0, got: [0, 1, 2, 3, 4] }).step === 2, 'legacy pickups lost');
    check(read({ step: 0, got: [1, 2] }).have === 2, 'partial legacy pickups lost');
    check(!collides(cart.x, cart.y, 16), 'cart inside a wall');
    const k = keyAt(cart.x, cart.y);
    change(k, { prop: 'wall' });
    check(signalCart() !== cart, 'house covered cart');
    change(k, { prop: '' });
    check(signalCart() === cart, 'not using the original road');
    story().done.ember1 = 1;
    const toHale = () => D.teleport(h.x + 26, h.y + 46);
    toHale();
    tick(80);
    const point = (o, delta = 0) => [(o.x - V.cam.x) * V.zoom, (o.y - terrainZ(o.x, o.y) - V.cam.y + delta) * V.zoom];
    const caption = (cue) => {
      const voice = document.getElementById('larkVoice');
      check(!voice.hidden && voice.querySelector('span').textContent === lines[cue], 'wrong narration for ' + cue);
    };
    window.route = {
      D,
      player,
      caption,
      questPlaces,
      gear,
      bag,
      trail,
      read,
      tick,
      check,
      q,
      task,
      progress,
      ready,
      finish,
      cart,
      point,
      h,
      toHale,
      records,
    };
  });
  const choose = (selector) => (touch ? p.tap(selector) : p.click(selector));
  const interact = () => (touch ? p.tap('#interactMobile') : p.keyboard.press('e'));
  const tick = (n = 10) => p.evaluate((n) => route.tick(n), n);
  const snap = async (name) => {
    await wait(240);
    await tick(2);
    await takePicture(p, (touch ? 'touch-' : 'wood-') + name);
  };
  const speak = async () => {
    await interact();
    await tick();
    await p.waitForSelector('#dialogue .answer', { visible: true, timeout: 3000 });
    await wait(260);
  };
  if (touch) {
    await p.setViewport({ width: 568, height: 320, hasTouch: true });
    await wait(350);
    await tick();
  }
  await speak();
  const offer = await p.$eval('#dialogue', (o) => o.innerText);
  assert.match(offer, /Dry Wood/i);
  assert.match(offer, /Build.*Gather/);
  assert.match(offer, /Trinket/);
  assert.match(offer, /Learn Survival Instinct/);
  assert.match(offer, /Suggested level 2/);
  await snap('offer');
  assert.equal(await p.$eval('#dialogue', (el) => el.scrollHeight <= el.clientHeight + 1), true, 'offer hides its choices');
  await choose('#dialogue [data-op=accept]');
  await tick(40);
  await p.evaluate(() => route.caption('timber'));
  await snap('tree');
  assert.match(await p.$eval('#firstFlight', (o) => o.innerText), /Gather/);
  if (touch) {
    assert.equal(await p.$eval('#mapFrame', (el) => el.getClientRects().length), 0, 'map covers the lesson');
    await p.tap('#buildTrigger');
  } else await p.keyboard.press('7');
  await tick();
  await choose('[data-plan=axe]');
  await snap('build');
  assert.equal(await p.$eval('#campPlan', (o) => o.getClientRects().length), 0);
  assert.match(await p.$eval('#firstFlight', (o) => o.innerText), /trunk/);
  if (touch) {
    // Follow the direction using the movement pad. No cursor is ever introduced.
    for (let i = 0; i < 12; i++) {
      const [x, y] = await p.evaluate(() => route.point(route.trail.target, -28));
      if (x > 25 && x < 385 && y > 45 && y < 165) break;
      const key = y < 45 ? 'w' : x <= 25 ? 'a' : x >= 385 ? 'd' : 's';
      const center = await p.$eval('.pad [data-key=' + key + ']', (b) => {
        const r = b.getBoundingClientRect();
        return [r.x + r.width / 2, r.y + r.height / 2];
      });
      await p.touchscreen.touchStart(...center);
      await tick(9);
      await p.touchscreen.touchEnd();
      await tick(8);
    }
    await snap('approach');
  }
  const trunk = await p.evaluate(() => {
    const { task, check, records, trail, point } = route;
    const tree = records(true)[0].target;
    check(task().step === 0 && tree.tree && trail.target === tree, 'guide and map disagree');
    const pins = route.questPlaces().filter(([, , q]) => q === route.q);
    check(pins.length === 1 && pins[0][0] === tree.x && pins[0][1] === tree.y, 'more than one destination for a single tree');
    route.tree = tree;
    return point(tree, -28);
  });
  if (touch) {
    assert.equal(await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, trunk), 'game', 'touch target obscured');
    await p.touchscreen.touchStart(...trunk);
  } else {
    await p.mouse.move(...trunk);
    await p.mouse.down();
  }
  for (let i = 0; i < 4; i++) {
    await tick(25);
    if (await p.evaluate(() => !route.tree.hp)) break;
    await wait(410);
  }
  if (touch) await p.touchscreen.touchEnd();
  else await p.mouse.up();
  await p.evaluate(() => route.caption('repair'));
  await snap('cut');
  await p.evaluate(() => {
    const { read, task, q, check, tree, progress, cart, records, finish } = route;
    check(!tree.hp && progress().woodcutting === 1 && task().step === 1, 'no harvest ' + JSON.stringify([tree.hp, task()]));
    check(!finish(q) && read(task()).step === 1, 'new job mistaken for old turn-in');
    check(records(true)[0].target === cart, 'no cart marker');
  });
  if (touch) await p.tap('#construction [data-return]');
  else await p.keyboard.press('7');
  await tick();
  await interact();
  await tick();
  assert.equal(await p.evaluate(() => route.task().step), 1);
  // Leave any nearby conversation with the warden, then walk across the clearing.
  if (await p.$eval('#dialogue', (el) => el.offsetHeight > 0)) {
    if (touch) await p.tap('#dialogue [data-op=bye]');
    else await p.keyboard.press('Escape');
  }
  await tick();
  const walk = async (x, y) =>
    p.evaluate(
      (x, y) => {
        const { D, tick, player } = route;
        D.moveTo(x, y);
        for (let i = 0; i < 12 && Math.hypot(player.x - x, player.y - y) > 9; i++) D.step(1 / 60, 12);
        tick();
        return Math.hypot(player.x - x, player.y - y);
      },
      x,
      y,
    );
  const { cart, h } = await p.evaluate(() => ({ cart: { x: route.cart.x, y: route.cart.y }, h: { x: route.h.x, y: route.h.y } }));
  if (touch) await walk(h.x + 26, h.y + 46);
  const distance = await walk(cart.x - 51, cart.y + 6);
  await snap('cart');
  assert.ok(distance < 29, 'could not walk to the cart ' + distance);
  await interact();
  await tick(7);
  await p.evaluate(() => route.caption('answer'));
  await snap('spark');
  await tick(133);
  await snap('signal');
  assert.equal(await p.evaluate(() => route.ready(route.q) && route.read(route.task()).step === 2), true);
  const back = await walk(h.x + 37, h.y + 30);
  assert.ok(back < 27, 'could not return to Hale ' + back);
  await speak();
  await snap('claim');
  await choose('#dialogue [data-op=finish]');
  await tick();
  assert.equal(
    await p.evaluate(() => route.D.peek().bag.filter((o) => o.name === 'Hale’s Old Lantern' && o.equipSlot === 'trinket').length),
    1,
  );
  await p.evaluate(() => {
    const { gear, bag, D, tick, check } = route;
    const index = bag.findIndex((o) => o.name === 'Hale’s Old Lantern');
    const { mainhand, offhand } = gear;
    D.act({ type: 'equip', index, id: bag[index].id });
    tick();
    check(gear.trinket?.name === 'Hale’s Old Lantern', 'lantern not equipped');
    check(mainhand === gear.mainhand && offhand === gear.offhand, 'lantern displaced weapons');
  });
  assert.deepEqual(errors, []);
  console.log('Dry Wood controls, walking route, cart, trinket and legacy saves passed');
} finally {
  await browser.close();
}
