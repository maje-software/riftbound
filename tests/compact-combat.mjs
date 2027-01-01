// A real touch guest at the fire and beyond the gate. A visible control must also receive the touch.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

async function setup(page) {
  await page.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { updateSkillHud } = await import('/src/ui/hud.js');
    const { mapFrame } = await import('/src/ui/mapFrame.js');
    const { touchControls } = await import('/src/ui/bindings.js');
    window.compact = { S, teleportTo, updateSkillHud, mapFrame, touchControls };
  });
}
const pair = await openPair({ classes: ['warrior', 'ranger'], setup, driven: 28, query: '&seed=12345&lag=40&jitter=12' });
const { guest, host, errors } = pair;
try {
  const client = await guest.createCDPSession();
  // Enable touch after joining so a phone-sized title screen cannot affect the world test.
  async function check(width, height, guided = false) {
    await guest.setViewport({ width, height });
    await client.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 3 });
    await guest.waitForFunction(() => matchMedia('(pointer: coarse)').matches);
    await guest.evaluate((guide) => {
      const { updateSkillHud, mapFrame, touchControls } = compact;
      updateSkillHud();
      mapFrame();
      if (!touchControls()) throw Error('Controls and guide disagree on touch input');
      const panel = (selector) => {
        const rect = document.querySelector(selector)?.getBoundingClientRect();
        if (!rect?.width || !rect.height || rect.left < 0 || rect.top < 0 || rect.right > innerWidth || rect.bottom > innerHeight)
          throw Error(selector + ' missing or clipped at ' + innerWidth);
        return rect;
      };
      const hero = {
        left: innerWidth / 2 - 44,
        right: innerWidth / 2 + 44,
        top: innerHeight / 2 - 70,
        bottom: innerHeight / 2 + 20,
      };
      const areas = {
        hero,
        ...Object.fromEntries(
          [
            '#top',
            '#netBadge',
            '#partyFrames',
            '#skillbar',
            '#bottom',
            '#buildTrigger',
            ...(guide ? ['#firstFlight'] : ['#objectives', '#mapFrame']),
          ].map((id) => [id, panel(id)]),
        ),
      };
      for (const [a, r] of Object.entries(areas))
        for (const [b, s] of Object.entries(areas))
          if (a < b && r.left < s.right && s.left < r.right && r.top < s.bottom && s.top < r.bottom)
            throw Error(a + ' covers ' + b + ' at ' + innerWidth);
      for (const id of ['#hptext', '#enText', '#mobile [data-key=j]', '#mobile [data-key=w]', '#bottom [data-tab=map]'])
        panel(id);
      const controls = '#mobile button,#bottom button,#skillbar button,#heroPortrait,#mapFrame button';
      for (const el of document.querySelectorAll(controls)) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        if (!el.contains(at))
          throw Error((el.id || el.textContent) + ' blocked by ' + (at?.id || at?.className) + ' at ' + innerWidth);
      }
    }, guided);
  }
  await guest.waitForSelector('#firstFlight:not([hidden])', { visible: true });
  await check(568, 320, true);
  const tp = await host.evaluate(() => {
    const { S, teleportTo } = compact;
    S.asPlayer(S.slots[1], () => teleportTo(6650, 10200));
    return S.slots[1].avatar.tp;
  });
  await guest.waitForFunction((n) => compact.S.player.tp === n && !document.querySelector('#hud.guided'), {}, tp);
  for (const [w, h] of [
    [568, 320],
    [844, 390],
    [660, 400],
  ])
    await check(w, h);

  // Move the attacking thumb without lifting it. Browser panning used to cancel a sustained attack here.
  const centre = (key) =>
    guest.$eval('#mobile [data-key=' + key + ']', (el) => {
      const r = el.getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    });
  const side = await host.evaluate(() => compact.S.slots[1].avatar.swingSide);
  const [x, y] = await centre('j');
  const up = await guest.touchscreen.touchStart(...(await centre('w')));
  const attack = await guest.touchscreen.touchStart(x, y);
  await attack.move(x - 21, y - 4);
  await host.waitForFunction(
    (start) => {
      const s = compact.S.slots[1];
      return s.live.holdAttack && s.avatar.swingSide !== start && Math.abs(s.avatar.swordAim + Math.PI / 2) < 0.01;
    },
    {},
    side,
  );
  await up.end();
  await host.waitForFunction(
    (start) => {
      const s = compact.S.slots[1];
      return s.live.holdAttack && s.avatar.swingSide === start && Math.abs(s.avatar.swordAim + Math.PI / 2) < 0.01;
    },
    {},
    side,
  );
  await attack.end();
  await host.waitForFunction(() => !compact.S.slots[1].live.holdAttack);
  assert.equal(await guest.evaluate(() => compact.S.input.holdAttack), false);
  assert.deepEqual(errors, []);
  console.log('Compact landscape combat, co-op HUD, two-finger attack and release passed.');
} finally {
  await pair.close();
}
