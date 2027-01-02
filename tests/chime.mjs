// Staged fight at the Kestrel Bell. The entire expedition and online replication have separate checks.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const errors = [];
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const page = await openGame(browser, { classId: 'ranger', raceId: 'human', errors });
  const checks = await page.evaluate(async () => {
    const D = __riftboundDebug;
    const { player, state, localSlot, addPlayer } = await import('/src/core/state.js');
    const { enemies } = await import('/src/world/map.js');
    const { chime, chimeActive, chimeFight, wave } = await import('/src/encounters/chime.js');
    const { answerBell } = await import('/src/player/kestrel.js');
    const { tower, landing, kestrel } = await import('/src/world/kestrel.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { hurtPlayer } = await import('/src/player/damage.js');
    const { HAZARD_LISTS } = await import('/src/net/replication.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { JUMP_TIME, launchJump } = await import('/src/world/air.js');
    const passed = [];
    function check(ok, name) {
      if (!ok) throw Error(name);
      passed.push(name);
    }
    const ring = () => answerBell({ npc: 'kestrel-bell', id: 'ring' });
    const alive = () => enemies.filter((e) => e.hp > 0 && chimeFight.owns(e));
    const clear = () => !chimeActive() && !chime.marks.length && !alive().length;
    const arrive = () => {
      D.teleport(tower.x, tower.y);
      player.godMode = true; // isolate the marks from any open-world enemies
    };
    function until(condition) {
      for (let i = 0; i < 240 && !condition(); i++) D.step(1 / 60);
      if (!condition()) throw Error('Timed out waiting for ' + condition.toString());
      D.render();
    }

    D.step(1 / 60, 4);
    arrive();
    ring();
    check(clear(), 'both repairs required');
    kestrel.bell = true;
    ring();
    check(clear(), 'the forge is still cold');
    kestrel.forge = true;
    ring();
    ring();
    const [first] = alive();
    check(first && alive().length === 1, 'concurrent summons create one guardian');
    until(() => chime.marks.length === 3);
    const lists = HAZARD_LISTS();
    check(
      lists.some(([, list]) => list === chime.marks) && new Set(lists.map(([tag]) => tag)).size === lists.length,
      'unique hazard list',
    );
    player.godMode = false;
    player.inv = 0;
    hurtPlayer(player.hp + 500, 0, 0);
    check(state.dead, 'hero fell');
    until(() => !state.dead);
    check(clear() && !localSlot.progress.ringer?.wins, 'wipe removes the telegraphs without a reward');

    arrive();
    ring();
    const [bird] = alive();
    until(() => bird.move === 'listen');
    D.teleport(bird.x + 55, bird.y + 15);
    until(() => bird.move === 'echo');
    const [echo] = chime.marks;
    D.teleport(bird.x - 123, bird.y + 32);
    check(echo.kind === 'echo' && Math.hypot(bird.x - echo.x, bird.y - echo.y) < echo.r, 'the strike stays over the bird');
    until(() => bird.move === 'stagger');
    check(bird.takes > 1, 'successful echo opens a damage window');

    bird.hp = Math.floor(bird.max * 0.4);
    until(() => bird.move === 'peal');
    const [out, back] = chime.marks;
    check(
      bird.takes === 1 && !out.reverse && back.reverse && Math.cos(out.gap - back.gap) < -0.99,
      'second half reverses the peal and opening',
    );
    // Sample the opening, then a point on the same front, without advancing local wildlife.
    const place = (angle) => D.teleport(out.x + Math.cos(angle) * 96, out.y + Math.sin(angle) * 96);
    place(out.gap);
    player.inv = 0;
    player.godMode = false;
    const before = player.hp;
    chimeFight.update(out.wait + (wave.travel * (96 - wave.inner)) / (wave.outer - wave.inner));
    check(player.hp === before, 'safe gap');
    place(out.gap + Math.PI);
    launchJump(player);
    player.jumpT = JUMP_TIME / 2;
    chimeFight.update(1 / 60);
    check(player.hp === before, 'jump over the live front');
    player.jumpT = 0;
    delete player.jumpZ;
    chimeFight.update(1 / 60);
    check(player.hp < before, 'live front');
    const hit = player.hp;
    player.inv = 0;
    chimeFight.update(1 / 120);
    check(player.hp === hit, 'lingering on the same peal cannot hit twice');
    player.godMode = true;

    const ally = addPlayer('Listener'),
      absent = addPlayer('South bank'),
      dead = addPlayer('Fallen');
    for (const s of [ally, absent, dead]) setSupport(Object.assign(s.avatar, s === absent ? landing : tower));
    dead.sim.dead = true;
    function finish(e) {
      e.hp = 0;
      defeatEnemy(e);
      chimeFight.kill(e); // a duplicated final callback cannot grant another reward
    }
    finish(bird);
    check(
      clear() && localSlot.progress.ringer.wins === 1 && ally.progress.ringer.wins === 1,
      'late participant paid once and both waves removed',
    );
    check(!dead.progress.ringer?.wins && !absent.progress.ringer?.wins, 'no distant or dead recipients');
    arrive();
    ring();
    check(clear(), 'bell cools after victory');
    D.step(1 / 60, 500);
    arrive();
    ally.avatar.godMode = true;
    setSupport(Object.assign(ally.avatar, tower));
    ring();
    const [next] = alive();
    check(next?.max === Math.round(first.max * 1.75), 'repeat scales for the nearby pair');
    until(() => chime.marks.length > 0);
    D.teleport(landing.x, landing.y);
    setSupport(Object.assign(ally.avatar, landing));
    D.step(1 / 60, 3);
    check(clear(), 'leave north bank');
    arrive();
    setSupport(Object.assign(ally.avatar, tower));
    ring();
    finish(alive()[0]);
    check(localSlot.progress.ringer.wins === 2 && ally.progress.ringer.wins === 2, 'repeat victory');
    return passed;
  });
  assert.deepEqual(errors, []);
  console.log('Hollow Chime', checks);
} finally {
  await browser.close();
}
