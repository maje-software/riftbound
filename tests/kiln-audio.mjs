// Two browsers hear the Kiln through their own mixers. Drive the host's transitions and verify both sides over the relay.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { openPair } from './browser.mjs';

const names = readdirSync('public/assets/kiln').map((file) => file.replace(/\.mp3$/, ''));
assert.equal(names.length, 25);
const setup = (page) =>
  page.evaluate(async (files) => {
    const { clip, lineReady } = await import('/src/audio/bossVoices.js');
    const buffers = new Map();
    const heard = [];
    const active = new Set();
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const name = buffers.get(this.buffer);
      if (name) {
        heard.push(name);
        active.add(this);
        this.addEventListener('ended', () => active.delete(this));
      }
      return start.apply(this, args);
    };
    const { interactHint } = await import('/src/player/interact.js');
    const { personById } = await import('/src/quests/people.js');
    const { asPlayer, slots, player, state, bag } = await import('/src/core/state.js');
    const { aerie: w, dens, denAt } = await import('/src/world/bellCaves.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { enemies } = await import('/src/world/map.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { hurtPlayer } = await import('/src/player/damage.js');
    const { toggleGameAudio, updateAudio } = await import('/src/audio/audio.js');
    const { frontSettings } = await import('/src/save/settings.js');
    const den = dens[2];
    buffers.set(await clip('voice/npc-ferrix'), 'ferrix');
    const boss = () => enemies.find((e) => e.kind === 'hearthwyrm' && e.hp > 0);
    const each = (fn) => slots.forEach((s) => asPlayer(s, fn));
    setInterval(updateAudio, 30); // The manually driven clock omits presentation.
    window.K = {
      w,
      joined: () => slots.length === 2 && slots.every((s) => s.avatar.originLocked),
      hasMantle: () => bag.some((item) => item.name === 'Wyrmheart Mantle'),
      den,
      player,
      state,
      boss,
      frontSettings,
      toggleGameAudio,
      heard,
      active,
      interactHint,
      ferrix: personById('ferrix'),
      ready: () => files.every((name) => lineReady('kiln/' + name)),
      async identify() {
        for (const name of files) buffers.set(await clip('kiln/' + name), name);
      },
      sound: __riftboundDebug.sound,
      dragon: () => __riftboundDebug.sound().song?.file === 'the-black-procession.wav',
      inside: () => denAt(player.x, player.y) === den,
      warp: (at) => each(() => teleportTo(at.x, at.y)),
      wipe: () => each(() => {
        player.inv = 0;
        player.godMode = false;
        hurtPlayer(player.max * 10, 0.4, 0, 'Wipe');
      }),
      kill: () => {
        const e = boss();
        e.hp = 0;
        defeatEnemy(e);
      },
    };
  }, names);
const { host, guest, close, errors } = await openPair({ classes: ['ranger', 'ranger'], driven: 25, setup });
const both = (fn, ...args) => Promise.all([host, guest].map((page) => page.waitForFunction(fn, {}, ...args)));
const wipe = async () => {
  await host.evaluate(() => K.wipe());
  // Death freezes the world's pending marks. Stop audio now and check mark removal on respawn.
  await both(() => K.state.dead && !K.active.size && K.sound().fx < 0.01);
  await both(() => !K.state.dead && !K.dragon() && K.w.mode === 'idle' && !K.w.marks.length && !K.boss());
};
const pull = async (mode = 'hunt') => {
  await host.evaluate(() => K.warp(K.den.gate));
  await both(() => Math.hypot(K.player.x - K.den.gate.x, K.player.y - K.den.gate.y) < 20);
  await both(() => K.interactHint().startsWith('E · KILN OF KINGS'));
  await host.keyboard.press('e');
  await host.waitForFunction(() => K.inside());
  await guest.waitForFunction(
    () => K.w.mode === 'ready' && K.interactHint().includes('KILN') && document.getElementById('overlay').style.display === 'none',
  );
  await guest.keyboard.press('e');
  await both(() => K.inside() && K.w.mode === 'ready' && !K.dragon());
  await both(() => K.ready());
  for (const page of [host, guest]) await page.evaluate(() => K.identify());
  await host.evaluate(() => K.warp(K.den));
  await both((m) => K.w.mode === m && K.dragon() === (m === 'hunt') && K.sound().song?.ready && K.sound().song.at > 0, mode);
  for (const page of [host, guest]) await page.evaluate(() => (K.player.godMode = true));
};
try {
  // An origin choice still in flight would move the guest back to their home after this warp.
  await host.waitForFunction(() => K.joined());
  await host.evaluate(() => K.warp(K.ferrix));
  await both(() => Math.hypot(K.player.x - K.ferrix.x, K.player.y - K.ferrix.y) < 35);
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => K.heard.includes('ferrix'));
  await guest.evaluate(() => __riftboundDebug.closeTalk());
  assert.deepEqual(await guest.evaluate(() => K.heard.splice(0)), ['ferrix']);
  assert.deepEqual(await host.evaluate(() => K.heard), []);
  await pull();
  await both(() => K.heard.includes('Vaelrath-Awaken'));
  await guest.evaluate(() => K.toggleGameAudio());
  await guest.waitForFunction(() => K.sound().master < 0.01);
  assert(await host.evaluate(() => K.sound().master > 0.1 && K.dragon()));
  await guest.evaluate(() => K.toggleGameAudio());
  await wipe();
  await pull();
  await host.evaluate(() => (K.frontSettings.music = 0));
  await host.waitForFunction(() => K.sound().music < 0.01);
  assert(await guest.evaluate(() => K.sound().music > 0.05 && K.dragon()));
  await host.evaluate(() => (K.frontSettings.music = 0.5));
  await both(() => K.heard.includes('Vaelrath-Cinder-Breath'));
  for (const mode of ['hunt', 'hydra']) {
    if (mode === 'hydra') {
      await both(() => K.heard.includes('Vorrakai-Aftershock'));
      await wipe();
      // Personal loot follows each survivor out on a later update. Confirm both
      // pickups at the waystone so neither can consume the E meant for the door.
      await both(() => K.interactHint() === 'E · TAKE Wyrmheart Mantle');
      for (const page of [host, guest]) await page.keyboard.press('e');
      await both(() => K.hasMantle());
      await pull('hydra');
      await both(() => K.heard.filter((c) => c === 'Vorrakai-Heart').length === 2);
    }
    for (const phase of [2, 3]) {
      await host.evaluate((hp) => (K.boss().hp = K.boss().max * hp), phase === 2 ? 0.58 : 0.21);
      await both((stage, n) => K.w.mode === stage && K.w.phase === n && K.dragon() === (stage === 'hunt'), mode, phase);
    }
    await host.evaluate(() => K.kill());
    if (mode === 'hunt') {
      await both(() => K.w.mode === 'dead' && !K.dragon());
      await both(() => K.w.mode === 'fall' && !K.dragon());
      await both(() => K.w.mode === 'hydra' && K.sound().song?.file === 'last_man_standing_v2.mp3' && K.sound().song.ready);
    }
  }
  await both(() => K.w.mode === 'quench' && !K.dragon());
  await both(() => K.w.mode === 'clear' && !K.w.marks.length && !K.dragon());
  const cues = (page) => page.evaluate(() => K.heard);
  const hostCues = await cues(host);
  assert.deepEqual(await cues(guest), hostCues);
  for (const name of ['Vaelrath-Awaken', 'Vorrakai-Rise', 'Vorrakai-Heart'])
    assert.equal(hostCues.filter((c) => c === name).length, 2, name);
  for (const name of ['Vaelrath-Last-Ember', 'Vaelrath-Seal-Fall', 'Vorrakai-Quench'])
    assert.equal(hostCues.filter((c) => c === name).length, 1, name);
  assert(hostCues.some((c) => c.endsWith('-Tell')));
  assert.deepEqual(errors, []);
} catch (e) {
  for (const page of [host, guest])
    console.error(
      await page.evaluate(() => ({
        mode: K.w.mode,
        phase: K.w.phase,
        dead: K.state.dead,
        hint: K.interactHint(),
        mix: K.sound(),
        heard: K.heard,
        ready: K.ready(),
      })),
    );
  throw e;
} finally {
  await close();
}
