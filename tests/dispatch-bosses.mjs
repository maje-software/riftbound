// Staged summons and counters at the three roadside sites. The separate journey uses earned progression and real attacks.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
const errors = [];
try {
  const page = await openGame(browser, { classId: 'ranger', raceId: 'human', errors });
  const result = await page.evaluate(async () => {
    const D = __riftboundDebug;
    const { dispatchSites } = await import('/src/world/dispatchSites.js');
    const { dispatch, dispatchFight: f } = await import('/src/encounters/dispatch.js');
    const { covers, lightTurn, roadMarks, strokeOf } = await import('/src/encounters/dispatchMarks.js');
    const { enemies } = await import('/src/world/map.js');
    const { player, localSlot, state, addPlayer } = await import('/src/core/state.js');
    const { defeatEnemy, dealSpellDamage } = await import('/src/player/combat.js');
    const { hurtPlayer } = await import('/src/player/damage.js');
    const { changeLevel } = await import('/src/player/progress.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { HAZARD_LISTS } = await import('/src/net/replication.js');
    const { worldTreasures } = await import('/src/items/worldTreasures.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const { interactHint } = await import('/src/player/interact.js');
    const checked = [];
    function check(ok, msg) {
      if (!ok) throw Error(msg);
      checked.push(msg);
    }
    const creatures = () => enemies.filter((e) => f.owns(e) && e.hp > 0);
    const empty = () => !f.busy() && !creatures().length && !roadMarks.length;
    const mark = (kind) => roadMarks.find((h) => h.kind === kind);
    function until(fn, max = 500) {
      for (let i = 0; i < max && !fn(); i++) D.step(1 / 60);
      if (!fn()) throw Error('Timeout ' + fn.toString());
      D.render();
    }
    function start(id) {
      const p = dispatchSites[id];
      player.godMode = true;
      D.teleport(p.x, p.y + 70);
      D.step(1 / 60, 3);
      check(interactHint().includes('Lv ' + p.level), id + ' prompt');
      D.interact();
      D.step(1 / 60, 3);
      const [e] = creatures();
      check(e && dispatch.id === id && e.name === p.name && e.level === p.level && f.bar()?.share === 1, id + ' active');
      check(!f.start() && creatures().length === 1, id + ' single summon');
      return e;
    }
    function finish(e) {
      if (!dealSpellDamage(e, e.max * 5, 0)) throw Error('Boss untargetable ' + e.name);
      defeatEnemy(e);
      const xp = player.xp;
      f.kill(e);
      check(empty() && xp === player.xp, e.kind + ' cleanup and duplicate kill callback');
    }
    const trophy = (id, s = localSlot) => s.bag.filter((it) => it.name === worldTreasures[id].item.name).length;
    const has = (id, s = localSlot) => s.progress.bosses.includes(id);
    D.step(1 / 60, 3);
    const lists = HAZARD_LISTS();
    check(
      lists.some(([, l]) => l === roadMarks) && new Set(lists.map(([tag]) => tag)).size === lists.length,
      'unique hazard list',
    );
    check(!f.start() && empty(), 'cannot start remotely');
    changeLevel(17);
    start('spool');
    until(() => mark('hook'));
    player.godMode = false;
    player.inv = 0;
    hurtPlayer(player.hp + 400, 0, 0);
    check(state.dead, 'death');
    until(() => !state.dead, 750);
    check(empty() && !has('spool'), 'wipe without reward');
    const beetle = start('spool');
    until(() => mark('hook'));
    const hook = mark('hook');
    D.teleport(hook.x2, hook.y2);
    D.step(1 / 60, 2);
    check(beetle.move === 'stagger' && beetle.takes > 1 && !mark('hook'), 'unhook all slack wires together');
    until(() => mark('bite'));
    check(beetle.takes === 1, 'short stagger window');
    until(() => mark('reel'));
    const reel = mark('reel');
    check(
      covers({ ...reel, age: reel.wait + reel.lasts / 2 }, { x: reel.x2, y: reel.y2 }) &&
        covers({ ...reel, age: reel.wait + reel.lasts }, reel),
      'out and back',
    );
    finish(beetle);
    check(has('spool') && trophy('spool') === 1, 'first clear armour');
    const again = start('spool');
    const before = player.xp;
    finish(again);
    check(trophy('spool') === 1 && before !== player.xp, 'repeat pays XP without another first reward');

    changeLevel(22);
    const lamp = start('shutter');
    until(() => mark('flash'));
    const flash = mark('flash');
    const a = lightTurn({ ...flash, age: flash.wait });
    const point = (angle) => ({ x: flash.x + 112 * Math.cos(angle), y: flash.y + 112 * Math.sin(angle) });
    check(a === lightTurn({ ...flash, age: flash.wait - 0.42 }), 'shadow stops before impact');
    check(
      !covers({ ...flash, age: flash.wait }, point(a)) && covers({ ...flash, age: flash.wait }, point(a + Math.PI / 3)),
      'shadow matches safety',
    );
    player.godMode = false;
    player.inv = 0;
    const hp = player.hp;
    f.update(flash.wait - flash.age + 0.001);
    check(player.hp < hp, 'exposed to the locked flash');
    player.godMode = true;
    until(() => mark('beam'));
    const beam = mark('beam');
    check(
      !covers(beam, beam) && covers(beam, { x: beam.x + 155 * Math.cos(beam.a), y: beam.y + 155 * Math.sin(beam.a) }),
      'beam has a safe core',
    );
    lamp.hp = Math.round(lamp.max * 0.4);
    until(() => mark('shard'));
    check(roadMarks.filter((h) => h.kind === 'shard').length === 9, 'enraged shutter');
    finish(lamp);
    check(has('shutter') && trophy('shutter') === 1, 'personal visor');

    changeLevel(28);
    const pen = start('inkwake');
    until(() => mark('spring') && mark('spring').age > 0.44);
    const ink = mark('ink');
    check(
      strokeOf(ink).every((p) => covers(ink, p)),
      'the full ink stroke hits',
    );
    D.teleport(mark('spring').x, mark('spring').y);
    D.step(1 / 60, 2);
    check(pen.takes > 1 && !mark('ink') && !mark('spring'), 'sap clears ink');
    until(() => mark('seal'));
    check(new Set(roadMarks.filter((h) => h.kind === 'seal').map((h) => h.wait)).size === 2, 'wax closes outside first');
    D.teleport(dispatchSites.spool.x, dispatchSites.spool.y);
    D.step(1 / 60, 3);
    check(empty() && !has('inkwake'), 'retreat clears the fight and telegraphs');
    const last = start('inkwake');
    until(() => mark('ink'));
    last.hp = last.max / 2;
    const max = last.max;
    const ally = addPlayer('Late arrival'),
      away = addPlayer('Elsewhere'),
      dead = addPlayer('Fallen');
    for (const s of [ally, away, dead])
      setSupport(Object.assign(s.avatar, s === away ? dispatchSites.shutter : dispatchSites.inkwake));
    dead.sim.dead = true;
    f.update(1 / 60);
    check(last.max === Math.round(max * 1.75) && Math.abs(last.hp / last.max - 0.5) < 0.001, 'late join preserves HP fraction');
    finish(last);
    check(trophy('inkwake') === 1 && trophy('inkwake', ally) === 1 && has('inkwake', ally), 'late joiner receives personal gear');
    check(!has('inkwake', dead) && !has('inkwake', away), 'no reward for fallen or distant heroes');
    const saved = readHero(JSON.stringify(heroData()));
    check(
      saved && Object.keys(dispatchSites).every((id) => saved.progress.bosses.includes(id)),
      'victories survive hero validation',
    );
    // A silenced effect should neither allocate a clip nor play a fallback sound.
    const { playFoley } = await import('/src/audio/foley.js');
    const { dispatchCues } = await import('/src/audio/dispatch.js');
    const ac = new OfflineAudioContext(2, 72000, 24000);
    const energies = new Set();
    for (const [name, id] of Object.entries(dispatchCues)) {
      const rack = { ac, fx: ac.createGain() };
      rack.fx.gain.value = 0;
      check(playFoley(rack, name) && !rack.foley, 'muted ' + name);
      rack.fx.gain.value = 1;
      check(playFoley(rack, name), 'registered ' + name);
      const samples = rack.foley.clips.get(id).getChannelData(0);
      let peak = 0,
        energy = 0;
      for (const v of samples) {
        peak = Math.max(peak, Math.abs(v));
        energy += v * v;
      }
      check(peak > 0.04 && peak < 0.95 && energy > 1, 'signal ' + name);
      energies.add(energy);
    }
    check(energies.size === 9, 'nine distinct clips');
    return checked.length;
  });
  assert.deepEqual(errors, []);
  console.log(result, 'road guardian checks passed.');
} finally {
  await browser.close();
}
