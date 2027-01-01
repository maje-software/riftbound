// Basic attacks use one press and the same simulation-driven hold for all three input devices.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const errors = [],
  browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const page = await openGame(browser, { classId: 'ranger', raceId: 'human', errors });
  const timings = await page.evaluate(async () => {
    const { chooseOrigin } = await import('/src/player/origins.js');
    const { CLASS_DEFS } = await import('/src/player/classes.js');
    const { input, player, mouseWorld, state, curSlot, projectiles } = await import('/src/core/state.js');
    const { clearInput } = await import('/src/core/actions.js');
    const { enemies, cows, easyMob } = await import('/src/world/map.js');
    const { canvas } = await import('/src/render/canvas.js');
    const { pointer, locatePointer } = await import('/src/render/pointer.js');
    const { toggleBuilding } = await import('/src/ui/construction.js');
    const { frontSettings } = await import('/src/save/settings.js');
    const D = __riftboundDebug,
      pad = document.querySelector('[data-key="j"]');
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const key = (k, on, repeat = false) =>
      document.body.dispatchEvent(
        new KeyboardEvent(on ? 'keydown' : 'keyup', {
          key: k,
          code: 'Key' + k.toUpperCase(),
          repeat,
          bubbles: true,
          cancelable: true,
        }),
      );
    function point(target, ev) {
      const touch = target === pad;
      target.dispatchEvent(
        new PointerEvent(ev, {
          pointerId: touch ? 4 : 1,
          pointerType: touch ? 'touch' : 'mouse',
          clientX: 873,
          clientY: 365,
          button: 0,
          bubbles: true,
          cancelable: true,
        }),
      );
    }
    const use = (kind, on) =>
      kind === 'j' ? key('j', on) : point(kind === 'mouse' ? canvas : pad, on ? 'pointerdown' : 'pointerup');
    const step = (n = 1) => D.step(1 / 60, n);
    const queued = () => curSlot.actions.filter((a) => a.type === 'attack').length;
    function reset() {
      D.teleport(5909, 10227);
      step(8);
      clearInput();
      player.face = 0;
      state.skillCooldowns.fill(0);
      projectiles.length = 0;
      curSlot.drawnArrow = null;
      player.energy = 100;
      mouseWorld.known = pointer.inside = false;
      input.aimX = input.aimY = 0;
    }
    step(3);
    enemies.length = cows.length = 0;
    const results = {};
    for (const id of Object.keys(CLASS_DEFS)) {
      player.originLocked = false;
      check(chooseOrigin(id, 'human', true), id + ' failed to start');
      const out = (results[id] = {});
      for (const kind of ['j', 'pad', 'mouse']) {
        reset();
        use(kind, true);
        const shots = (out[kind] = []);
        for (let tick = 0; tick < 120; tick++) {
          if (kind === 'j' && tick && tick % 7 === 0) key('j', true, true);
          if (tick === 0 || tick % 7 === 0) check(queued() === (tick ? 0 : 1), 'repeated queued input');
          const cd = state.skillCooldowns[0];
          step();
          if (state.skillCooldowns[0] > cd) {
            shots.push(tick);
            if (kind !== 'mouse') check(Math.abs(player.swordAim) < 1e-6, id + ' used an absent cursor');
          }
        }
        use(kind, false);
        check(!input.holdAttack && queued() === 0, id + ' release');
      }
    }
    for (const kind of ['j', 'pad', 'mouse']) {
      reset();
      use(kind, true);
      use(kind, false);
      check(queued() === 1 && !input.holdAttack, kind + ' lost a tap');
      step();
      check(state.skillCooldowns[0] > 0, kind + ' dropped first attack');
      step(68);
      check(!state.skillCooldowns[0], kind + ' kept firing');
    }
    reset();
    // Touch steering must beat a stale desktop pointer even on a simultaneous press.
    point(canvas, 'pointermove');
    key('w', true);
    use('pad', true);
    step();
    check(Math.abs(player.swordAim + Math.PI / 2) < 1e-6, 'pad fired at stale cursor');
    key('w', false);
    key('a', true);
    step(39);
    check(Math.cos(player.swordAim) < -0.99, 'pad did not turn');
    use('mouse', true);
    point(canvas, 'pointercancel');
    check(input.holdAttack && input.forwardAttack, 'another finger cancelled the pad');
    point(pad, 'pointercancel');
    check(!input.holdAttack, 'pad stuck after cancel');
    key('a', false);
    reset();
    use('j', true);
    use('mouse', true);
    check(queued() === 1, 'two devices doubled the attack');
    use('mouse', false);
    check(input.holdAttack, 'mouse release cancelled J');
    step();
    toggleBuilding();
    key('j', true, true);
    use('pad', true);
    check(!input.holdAttack && !queued(), 'build mode revived attack');
    toggleBuilding();
    use('pad', false);
    key('j', false);
    reset();
    use('j', true);
    step();
    window.dispatchEvent(new Event('blur'));
    key('j', true, true);
    check(!input.holdAttack && !queued(), 'blur left attack held');
    key('j', false);
    const bindings = frontSettings.bindings;
    [bindings.j, bindings.mouse0] = [bindings.mouse0, bindings.j];
    for (const kind of ['j', 'mouse']) {
      reset();
      use(kind, true);
      use(kind, false);
      check(!input.holdAttack && queued() === 1, kind + ' remapped tap');
      step();
    }
    [bindings.j, bindings.mouse0] = [bindings.mouse0, bindings.j];
    // Wind-up and incidental damage don't count as confirmed contact. The correct
    // client receives the mark only when the arrow actually reaches the target.
    const { setSupport } = await import('/src/world/elevation.js');
    const { strike } = await import('/src/player/strike.js');
    const { applyEvents, flushEvents } = await import('/src/ui/applyEvents.js');
    player.originLocked = false;
    check(chooseOrigin('ranger', 'human', true), 'Ranger reset');
    reset();
    step(15);
    const foe = setSupport(easyMob('stalker', player.x + 145, player.y));
    Object.assign(foe, { hp: 500, max: 500, stun: 9 });
    enemies.push(foe);
    strike(foe, 1, 0, 'pet');
    strike(foe, 1, 0);
    flushEvents();
    applyEvents([
      {
        type: 'damageNumber',
        pid: 99,
        n: {
          weapon: 'bow',
          x: foe.x,
          y: foe.y,
          hitY: foe.y,
          angle: 0,
          z: 0,
          text: '11',
          life: 0.62,
          max: 0.62,
          kind: 'stalker',
          classId: 'ranger',
          primary: true,
        },
      },
    ]);
    locatePointer();
    check(!pad.dataset.contact, 'incidental or remote hit counted');
    const hp = foe.hp;
    use('pad', true);
    step();
    locatePointer();
    check(pad.classList.contains('pressed') && !pad.dataset.contact, 'premature contact');
    use('pad', false);
    for (let i = 0; i < 40 && hp === foe.hp; i++) step();
    locatePointer();
    check(!pad.classList.contains('pressed') && hp > foe.hp && pad.dataset.contact, 'no arrow contact');
    step(13);
    locatePointer();
    check(!pad.dataset.contact, 'stuck contact');
    foe.hp = 1;
    strike(foe, 14, 0, 'cast');
    flushEvents();
    locatePointer();
    check(pad.dataset.contact === 'finish', 'no killing blow');
    return results;
  });
  for (const [id, frames] of Object.entries(timings)) {
    assert.equal(frames.mouse[0], 0);
    assert.ok(frames.mouse.length >= 2, id);
    assert.deepEqual(frames.j, frames.mouse, id);
    assert.deepEqual(frames.pad, frames.mouse, id);
  }
  assert.deepEqual(errors, []);
  console.log('Accepted primary ticks', timings);
} finally {
  await browser.close();
}
