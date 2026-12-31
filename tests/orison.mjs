// Render real stereo samples across all four joins, then drive the actual host and AudioContext through resets.
import assert from 'node:assert/strict';
import puppeteer, { openGame } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const errors = [];
  const page = await openGame(browser, { classId: 'warrior', errors });
  await page.evaluate(async () => {
    const a = await import('/src/audio/audio.js');
    const { helix: h, roomAt, addressEnd, knocking, address } = await import('/src/world/helix.js');
    const { helixFight: raid, debugHelix } = await import('/src/encounters/helix.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { localSlot, state } = await import('/src/core/state.js');
    const { enemies } = await import('/src/world/map.js');
    const { frontSettings } = await import('/src/save/settings.js');
    const { queueAction } = await import('/src/core/actions.js');
    const { followOrison, stopOrison } = await import('/src/audio/orisonScore.js');
    const { simEvents } = await import('/src/core/events.js');
    const effects = await import('/src/render/effects.js');
    frontSettings.shake = false;
    effects.setShakeValue(14);
    if (effects.shake !== 0) throw Error('Camera impact ignored the shake setting');
    frontSettings.shake = true;
    const { openPauseMenu } = await import('/src/ui/pauseMenu.js');
    const { flushEvents } = await import('/src/ui/applyEvents.js');
    const check = (ok, message) => {
      if (!ok) throw Error(message);
    };
    a.initAudio();
    a.updateAudio();
    const audio = a.audio;
    check(!audio.orisonLibrary, 'Loaded the finale in the starting zone');
    debugHelix({ id: 'throne' });
    a.updateAudio();
    check(!audio.orison, 'Playback started before the audience');
    Object.assign(window, {
      O: {
        a,
        audio,
        h,
        roomAt,
        raid,
        debugHelix,
        teleportTo,
        localSlot,
        state,
        enemies,
        frontSettings,
        queueAction,
        followOrison,
        stopOrison,
        simEvents,
        check,
        addressEnd,
        knocking,
        address,
        openPauseMenu,
        flushEvents,
      },
    });
  });
  await page.waitForFunction(() => O.audio.orisonLibrary?.ready(), { timeout: 60000 });

  await page.evaluate(async () => {
    const { check, audio, followOrison, stopOrison, address, knocking } = O;
    const lib = audio.orisonLibrary;
    const lengths = { awakening: 3100800, calculation: 17280000, warning: 208800, annihilation: 8320000 };
    for (const [key, n] of Object.entries(lengths)) {
      const b = lib.get(key);
      check(b.length === n && b.numberOfChannels === 2 && b.sampleRate === 48000, 'Format or length of ' + key);
    }
    for (const [name, silent] of [
      ['awakening', 15360],
      ['warning', 12480],
    ]) {
      const b = lib.get(name);
      for (let ch = 0; ch < 2; ch++)
        check(!b.getChannelData(ch).subarray(-silent).some(Boolean), 'Missing pre-drop silence in ' + name);
    }
    const render = async (phase, elapsed, seconds, bus) => {
      const ac = new OfflineAudioContext(2, Math.round(seconds * 48000), 48000);
      const mix = { ac, orisonLibrary: lib, fx: ac.createGain(), voice: ac.createGain(), music: ac.createGain() };
      mix[bus].connect(ac.destination);
      const h = { scoreAt: 0, phase, mode: phase || elapsed >= 64.6 ? 'battle' : 'throne' };
      followOrison(mix, h, elapsed);
      const run = mix.orison;
      followOrison(mix, h, elapsed);
      check(run === mix.orison, 'Re-entered an active movement');
      const nodes = [...run.playing.values()];
      const downbeat = Math.round((run.origin + elapsed) * 48000);
      const out = await ac.startRendering();
      return { out, downbeat, nodes };
    };
    // Let the frame clock move ahead while the audio thread is stalled immediately before the drop.
    // The incoming battle call must wait for the kick, and the original score must stay scheduled.
    {
      const ac = new OfflineAudioContext(2, 24000, 48000);
      const mix = { ac, orisonLibrary: lib, fx: ac.createGain(), voice: ac.createGain(), music: ac.createGain() };
      const h = { scoreAt: 0, mode: 'throne', phase: 0 };
      followOrison(mix, h, 64.3);
      const run = mix.orison;
      for (const time of [64.4, 64.5, 64.55]) followOrison(mix, h, time);
      Object.assign(h, { mode: 'battle', radio: 'boss6', radioAt: 64.6 });
      followOrison(mix, h, 64.6);
      check(run === mix.orison, 'Device drift cut the intro');
      check(run.playing.get('boss6@64.6').when === run.playing.get('calculation@64.6').when, 'Call broke the silence');
      stopOrison(mix);
    }
    // Even on a slow opening frame the first attack of each recording must survive intact.
    for (const [phase, entry, first] of [
      [0, 0, 'awakening'],
      [0, 64.6, 'calculation'],
      [3, 0, 'warning'],
    ]) {
      const { nodes, downbeat } = await render(phase, entry + 5 / 60, 0.1, 'music');
      const node = nodes.find((n) => n.source.buffer === lib.get(first));
      check(node && Math.round(node.when * 48000) === 384 && downbeat === 4384, 'First frame clipped ' + first);
    }
    // Check every output sample around the cuts and both natural loop wraps against the actual masters.
    for (const [intro, loop, phase] of [
      ['awakening', 'calculation', 0],
      ['warning', 'annihilation', 3],
    ]) {
      for (const wrap of [false, true]) {
        const before = lib.get(wrap ? loop : intro),
          after = lib.get(loop);
        const elapsed = lib.get(intro).duration + (wrap ? after.duration : 0) - 0.125;
        const { out, downbeat, nodes } = await render(phase, elapsed, 0.27, 'music');
        const music = nodes.filter((n) => n.bus === 'music');
        check(music.length === (wrap ? 1 : 2) && music.at(-1).source.loop, 'Unexpected sources for ' + loop);
        let error = 0;
        for (let ch = 0; ch < 2; ch++) {
          const a = before.getChannelData(ch),
            b = after.getChannelData(ch),
            mix = out.getChannelData(ch);
          for (let i = -6000; i < 6000; i++) {
            const expected = i < 0 ? a[a.length + i] : b[i];
            error = Math.max(error, Math.abs(mix[downbeat + 6000 + i] - expected * 0.4));
          }
        }
        check(error < 0.000001, loop + (wrap ? ' wrap' : ' drop') + ' PCM error ' + error);
      }
    }
    const { out, downbeat, nodes } = await render(0, 0, 65, 'fx');
    const blows = ['knock', 'knock2', 'knock3'].map((key) => lib.get(key));
    const events = nodes.filter((n) => blows.includes(n.source.buffer));
    check(events.length === 3, 'Duplicate or missing knock');
    const signal = out.getChannelData(0);
    for (const [i, time] of [48.94, 49.92, 51.13].entries()) {
      const knocks = blows[i].getChannelData(0);
      const start = downbeat + Math.round(time * 48000);
      check(knocks.some((v) => Math.abs(v) > 0.2) && knocks.every((v) => Math.abs(v) < 0.91), 'Silent or clipped knock');
      check(knocking[i] === time && Math.round(events[i].when * 48000) === start, 'Knock shifted');
      for (let j = 0; j < knocks.length; j++) check(signal[start + j] === knocks[j], 'Changed or doubled knock ' + i);
    }
    check(!signal.subarray(downbeat + 52.1 * 48000, downbeat + 64.6 * 48000).some(Boolean), 'Extra lead-in effect');
    const voices = nodes.filter((n) => n.bus === 'voice');
    check(voices.length === 11, 'Address recordings missing');
    for (const [i, n] of voices.entries()) {
      check(Math.round(n.when * 48000) === downbeat + Math.round(address[i] * 48000), 'Shifted recording ' + i);
      check(n.end < downbeat / 48000 + (address[i + 1] ?? 64.28), 'Overlapping recording ' + i);
    }
    check(voices.at(-1).end - downbeat / 48000 > 63.7, 'Truncated final words');
    const warning = await render(3, 0, 4.6, 'voice');
    const voice = warning.nodes.filter((n) => n.bus === 'voice');
    check(voice.length === 1 && voice[0].source.buffer === lib.get('phase3'), 'Annihilation double voice');
    check(
      voice[0].when === warning.nodes[0].when && voice[0].end - voice[0].when > 4.09 && voice[0].end - voice[0].when < 4.35,
      'Voice and warning drift',
    );
    check(
      warning.nodes.filter((n) => n.bus === 'fx').every((n) => n.end - voice[0].when < 4.09),
      'Effect over final word',
    );
  });

  await page.evaluate(() => {
    const {
      a,
      audio,
      h,
      roomAt,
      raid,
      teleportTo,
      state,
      enemies,
      frontSettings,
      queueAction,
      check,
      localSlot,
      simEvents,
      flushEvents,
    } = O;
    const dt = 1 / 60,
      D = __riftboundDebug;
    const tick = () => {
      state.time += dt;
      raid.update(dt);
    };
    const boss = () => enemies.find((e) => e.kind === 'helixMech' && e.model === 6 && e.hp > 0);
    const enter = () => {
      const c = roomAt();
      teleportTo(c.x, c.y + 160);
      tick();
      flushEvents();
      a.updateAudio();
    };
    Object.assign(O, { tick, boss, enter });
    enter();
    check(h.mode === 'throne' && !raid.bar() && !boss() && audio.orison.playing.size === 18, 'Premature combat or no score');
    const run = audio.orison;
    a.updateAudio();
    check(run === audio.orison, 'Double start');
    queueAction({ type: 'menuPause', open: true });
    D.step(dt);
    a.updateAudio();
    check(!audio.orison && !run.playing.size && h.timer === 0, 'Paused scene leaked sources');
    queueAction({ type: 'menuPause', open: false });
    D.step(dt);
    a.updateAudio();
    check(audio.orison && h.timer > 0, 'Failed resume');
    const before = state.time;
    O.openPauseMenu();
    D.step(dt, 20);
    a.updateAudio();
    check(!audio.orison && state.time === before, 'Escape did not freeze the sequence');
    document.querySelector('#resume').click();
    a.updateAudio();
    check(audio.orison && audio.orison.playing.has('knock@48.94'), 'Escape failed to resume');
    for (let i = 1; i < 3875; i++) tick();
    a.updateAudio();
    check(
      h.mode === 'throne' && h.knocks === 3 && !simEvents.some((e) => e.name === 'helix-knock'),
      'Legacy collisions or early end',
    );
    const waiting = audio.orison;
    tick();
    flushEvents();
    a.updateAudio();
    check(
      waiting === audio.orison &&
        h.mode === 'battle' &&
        localSlot.progress.orisonHeard &&
        raid.bar()?.share === 1 &&
        boss().max === 601200,
      'Downbeat handoff',
    );
    check(Math.abs(state.time - h.scoreAt - 64.6) < 1e-7, 'Boss spawn tick');
    const b = boss();
    for (let p = 1; p <= 3; p++) {
      b.hp = (b.max * (4 - p)) / 4 + 1;
      raid.updateMob(b, dt);
      check(b.phase === p - 1, 'Early change');
      b.hp--;
      raid.updateMob(b, dt);
      flushEvents();
      a.updateAudio();
      check(b.phase === p && (p === 3 ? audio.orison.final : !audio.orison.final), 'Health gate ' + p);
      if (p < 3) {
        for (let i = 0; i < 181; i++) {
          state.time += dt;
          raid.updateMob(b, dt);
        }
        check(h.scoreAt === waiting.stamp, 'Main score reset');
      }
    }
    check(!waiting.playing.size && h.morph === 4.35, 'Interrupted music');
    const final = audio.orison;
    for (let i = 0; i < 260; i++) {
      state.time += dt;
      raid.updateMob(b, dt);
    }
    a.updateAudio();
    check(h.morph > 0 && b.morph > 0 && audio.orison.final, 'Short warning');
    state.time += dt;
    raid.updateMob(b, dt);
    a.updateAudio();
    check(!h.morph && Math.abs(state.time - h.scoreAt - 4.35) < 1e-7, 'Final attack tick');
    frontSettings.music = 0;
    frontSettings.fx = 0;
    frontSettings.voices = 0;
    frontSettings.master = 0;
    a.updateAudio();
    check(
      ['music', 'fx', 'voice', 'master'].every((bus) => audio[bus].level === 0),
      'Mixer isolation',
    );
    Object.assign(frontSettings, { music: 0.38, fx: 0.56, voices: 0.8, master: 1 });
    a.toggleGameAudio();
    a.updateAudio();
    check(!audio.orison && !final.playing.size && audio.master.level === 0, 'Mute');
    a.toggleGameAudio();
    a.updateAudio();
    check(audio.orison.final && audio.orison.playing.size === 1, 'Replayed activation after mute');
    const loop = audio.orison;
    state.time += 1;
    a.updateAudio();
    check(loop === audio.orison, 'Combat loop was requeued during frame drift');
  });

  await page.evaluate(async () => {
    const { a, audio, h, raid, state, localSlot, enter, tick, queueAction, boss, check, teleportTo, flushEvents } = O;
    const dt = 1 / 60;
    raid.reset();
    const saved = localSlot.progress.helixStep;
    const { mountDebug } = await import('/src/ui/debugMenu.js');
    const panel = document.createElement('div');
    mountDebug(panel);
    panel.querySelector('[data-helix="replay"]').click();
    __riftboundDebug.step(dt);
    a.updateAudio();
    check(localSlot.progress.orisonHeard && localSlot.progress.helixStep === saved, 'Replay changed progress');
    check(h.mode === 'throne' && h.timer < 0.1 && !boss() && audio.orison.playing.size === 18, 'Replay missed intro');
    for (let i = 0; i < 3876; i++) tick();
    flushEvents();
    a.updateAudio();
    check(h.mode === 'battle' && boss() && h.knocks === 3, 'Replay did not reach combat');
    raid.reset();
    localSlot.progress.orisonHeard = false;
    enter();
    for (let i = 0; i < 48 * 60; i++) tick();
    a.updateAudio();
    const scheduled = audio.orison;
    queueAction({ type: 'interact' });
    __riftboundDebug.step(dt);
    a.updateAudio();
    check(
      h.mode === 'battle' && !scheduled.playing.size && !audio.orison.final && audio.orison.playing.has('calculation@64.6'),
      'Skip',
    );
    const b = boss();
    b.phase = h.phase = 2;
    b.hp = b.max / 4;
    raid.updateMob(b, dt);
    flushEvents();
    a.updateAudio();
    const cancelled = audio.orison;
    check(cancelled.final && cancelled.playing.has('phase3@0'), 'Missing warning');
    state.dead = true;
    a.updateAudio();
    check(!audio.orison && !cancelled.playing.size, 'Death while transforming');
    raid.reset();
    state.dead = false;
    enter();
    check(h.phase === 0 && !h.morph && !audio.orison.final && !audio.orison.playing.has('awakening@0'), 'Retry replayed lead-in');
    const won = audio.orison;
    const killed = boss();
    killed.hp = 0;
    raid.kill(killed);
    flushEvents();
    a.updateAudio();
    check(h.mode === 'fall' && !audio.orison && !audio.orisonLibrary && !won.playing.size, 'Combat score in defeat cinematic');
    const { clip } = await import('/src/audio/bossVoices.js');
    const { songNow } = await import('/src/audio/tracks.js');
    const last = await clip('voice/helix-victory');
    for (let i = 0; i < 48; i++) tick();
    flushEvents();
    a.updateAudio();
    const line = audio.lastWords?.node;
    check(last && line?.source.buffer === last && songNow()?.file === 'helix-fall.mp3', 'Missing closing speech or score');
    const filmTime = h.timer;
    queueAction({ type: 'menuPause', open: true });
    __riftboundDebug.step(dt, 5);
    a.updateAudio();
    check(h.timer === filmTime && !audio.lastWords && !songNow(), 'Paused film leaked speech or score');
    queueAction({ type: 'menuPause', open: false });
    __riftboundDebug.step(dt);
    a.updateAudio();
    const resumed = audio.lastWords?.node;
    check(resumed && resumed !== line && songNow()?.file === 'helix-fall.mp3', 'Closing film did not resume');
    check(Math.abs(resumed.end - resumed.when - (last.duration - (h.timer - 0.42))) < 0.001, 'Closing line restarted');
    for (const [at, key] of [[3.04, 'below'], [5.53, 'free']]) {
      const expected = await clip('voice/helix-' + key);
      while (h.timer < at) tick();
      flushEvents();
      a.updateAudio();
      check(expected && audio.lastWords?.node?.source.buffer === expected, 'Missing closing line ' + key);
    }
    teleportTo(730, 550);
    a.updateAudio();
    check(!audio.orison && !audio.orisonLibrary && !audio.lastWords, 'Leaked score or speech after evacuation');
  });
  assert.deepEqual(errors, []);
  console.log('ORISON stereo cuts, both wraps, speech, knocks, phase gates, skip, pause, mute, retry and teardown passed');
} finally {
  await browser.close();
}
