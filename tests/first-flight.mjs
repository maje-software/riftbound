// Manual opening check against the Vite server. Exercise actions, the one-time loot and the campaign handoff.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';
import { lines } from '../src/ui/larkLines.js';
import { existsSync } from 'node:fs';

for (const key in lines) assert.ok(existsSync('public/assets/voice/lark-' + key + '.mp3'), key);
const errors = [];
const browser = await puppeteer.launch({ headless: true });
try {
  const page = await openGame(browser, { classId: 'warrior', errors });
  await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { player, state, localSlot, bag } = await import('/src/core/state.js');
    const { setHudNextAt, renderHud } = await import('/src/ui/hud.js');
    const { dawnWard, wards, insideWard } = await import('/src/world/dawnGate.js');
    const { collides } = await import('/src/world/collision.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const { noteAt, keepsake } = await import('/src/player/firstFlight.js');
    const { BOOK, story, questById, talked, gatherSpots } = await import('/src/quests/journey.js');
    const { signalCart } = await import('/src/world/emberwatch.js');
    const { watchTimber } = await import('/src/world/breakables.js');
    const { nightKiteFight } = await import('/src/encounters/nightKite.js');
    const { strike } = await import('/src/player/strike.js');
    const { shapes } = await import('/src/combat/shapes.js');
    const { respawnPlayer } = await import('/src/player/death.js');
    const expect = (ok, why) => {
      if (!ok) throw Error(why);
    };
    const step = (n = 5) => D.step(1 / 60, n);
    const move = (o, dy = 0) => {
      D.teleport(o.x, o.y + dy);
      step();
    };
    const hud = () => {
      setHudNextAt(0);
      renderHud();
      return document.getElementById('firstFlight');
    };
    const click = (op) => {
      hud();
      document.querySelector('[data-guide=' + op + ']').click();
      step();
    };
    const f = localSlot.progress.firstFlight,
      w = dawnWard('ember');
    const saved = () => readHero(JSON.stringify(heroData())).progress.firstFlight;
    const legacy = heroData();
    delete legacy.progress.firstFlight;
    expect(readHero(JSON.stringify(legacy)), 'Legacy hero without a tutorial');
    expect(wards.length === 5, 'Missing origin');
    for (const district of wards) {
      const { home, gate, lanterns } = district;
      expect(!collides(gate.x, gate.y, 18) && collides(gate.x + 155, gate.y, 14), home + ' arch');
      const gather = BOOK.find(
        (q) => q.prologue && (q.homeland || 'ember') === home && ['gather', 'timber'].includes(q.steps[0].type),
      );
      const spots = home === 'ember' ? [signalCart(), ...watchTimber()] : gatherSpots(gather, 0);
      if (home === 'ember')
        expect(gather.id === 'ember2' && spots.length > 5 && !collides(spots[0].x, spots[0].y, 16), 'Signal route');
      expect(
        [...lanterns, ...spots].every((o) => insideWard(district, o)),
        home + ' route',
      );
      expect(lanterns[2].steps.length === 5, home + ' notes');
    }
    step();
    expect(!hud().hidden && hud().innerText.includes('Warden Hale'), 'Opening');
    click('mute');
    click('skip');
    expect(saved().quiet && saved().skipped && !story().on.ember1, 'Skip must not grant credit');
    click('hide');
    expect(hud().hidden, 'Hide');
    click('show');
    expect(!hud().hidden, 'Resume');
    for (const post of w.lanterns) {
      player.inv = 20;
      move(post);
      D.interact();
      step();
      if (!post.index) {
        click('skip');
        expect(!player.flightTest && !f.feathers, 'Skipped dash awarded a feather');
        D.interact();
        step();
      }
      expect(player.flightTest?.index === post.index, 'Lighting a lantern');
      for (let i = 0; i < post.steps.length; i++) {
        const p = noteAt(post, i);
        D.aim(p.x, p.y);
        D.moveTo(p.x, p.y);
        if (!post.index) {
          step(2);
          D.dash();
        }
        if (post.index === 1) {
          step(28);
          D.act({ type: 'jump' });
        }
        for (let j = 0; j < 85 && player.flightTest?.note === i; j++) step(1);
      }
      step(40);
      expect(saved().feathers === post.index + 1, 'Lantern ' + post.index);
    }
    const count = (name) => bag.filter((o) => o.name === name).length;
    expect(count(keepsake.name) === 1, 'Necklace');
    expect(hud().innerText.includes(keepsake.name), 'Show the necklace before returning to optional village quests');
    const boss = () => D.peek().enemies.find((e) => nightKiteFight.owns(e) && e.hp > 0);
    D.interact();
    step(145);
    const first = boss();
    expect(first && nightKiteFight.busy(), 'Challenge');
    state.dead = true;
    respawnPlayer();
    step();
    expect(!boss() && !nightKiteFight.busy() && !shapes.some((s) => s.owner === first.eid) && !f.victory, 'Wipe');
    move(w.lanterns[2]);
    D.interact();
    step(120);
    const retry = boss();
    expect(retry, 'Retry');
    strike(retry, 10000, 0);
    step();
    D.interact();
    step();
    expect(!boss() && saved().victory && count('Mantle of the Night Kite') === 1, 'Cloak and duplicate challenge');
    move(w.gate, -120);
    D.moveTo(w.gate.x, w.gate.y + 170);
    step(85);
    expect(saved().left && story().on.ember3 && !story().done.ember1, 'Leave early');
    move(w);
    expect(hud().hidden, 'Re-entry reopened First Flight');
    talked(questById('ember3'));
    expect(story().done.ember3 && localSlot.progress.waypoints.includes('hold-sun'), 'Sorrel');
  });
  assert.deepEqual(errors, []);
  console.log('First Flight passed');
} finally {
  await browser.close();
}
