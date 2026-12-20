// Render real Web Audio in Chromium. Inspect the dry instrument bank as well as the busy, spatialized FX bus.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1200, height: 720 } });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await page.waitForSelector('[data-class=warrior]');
  await startCampaign(page);
  const report = await page.evaluate(async () => {
    const { playFoley } = await import('/src/audio/foley.js');
    const { audio, playSfx, toggleGameAudio } = await import('/src/audio/audio.js');
    function check(condition, msg) {
      if (!condition) throw new Error(msg);
    }
    // The new bank plays decoded stereo samples via the mixer. Only classic cues create a synth cache entry.
    const model = await import('/src/ui/modelTrial.js');
    check(model.trialEnabled, 'Expected 3D preview on first launch');
    const sources = [],
      makeSource = audio.ac.createBufferSource.bind(audio.ac);
    audio.ac.createBufferSource = () => {
      const source = makeSource();
      sources.push(source);
      return source;
    };
    try {
      playSfx('draw', { classId: 'ranger' });
      check(
        audio.foley?.last.has('draw') &&
          sources.some(
            (s) =>
              s.buffer?.sampleRate === 32000 &&
              s.buffer.numberOfChannels === 2 &&
              metrics(s.buffer.getChannelData(0)).rms > 0.001,
          ),
        '3D bow sample never reached the game mixer',
      );
    } finally {
      audio.ac.createBufferSource = makeSource;
    }
    const sampleAc = new OfflineAudioContext(2, 24000, 24000);
    const sampleBus = { ac: sampleAc, fx: sampleAc.createGain() };
    sampleBus.fx.connect(sampleAc.destination);
    for (const [name, event] of [
      ['draw', { classId: 'ranger' }],
      ['swing', { classId: 'warrior', weapon: 'sword' }],
      ['enemyHit', { kind: 'stalker' }],
    ]) {
      check(playFoley(sampleBus, name, event), 'Missing cue ' + name);
    }
    check(sampleBus.foley.active === 3 && !sampleBus.foley.clips.size, 'Incorrect 3D sound route');
    check(metrics((await sampleAc.startRendering()).getChannelData(0)).rms > 0.001, 'Silent 3D combat sample');
    model.toggleTrial();
    const classic = { ac: audio.ac, fx: audio.ac.createGain() };
    playFoley(classic, 'draw', { classId: 'ranger' });
    check(classic.foley?.clips.has('draw'), 'Classic draw missing after switching back');
    toggleGameAudio();
    const before = audio.foley.clips.size;
    playSfx('ultimate', { classId: 'mage' });
    check(before === audio.foley.clips.size, 'Muted game still producing sounds');
    toggleGameAudio();
    function metrics(samples) {
      let power = 0,
        peak = 0,
        signature = 0;
      for (const x of samples) {
        power += x * x;
        peak = Math.max(peak, Math.abs(x));
        signature = (Math.imul(signature, 31) + Math.round(x * 1024)) | 0;
      }
      return { rms: Math.sqrt(power / samples.length), peak, signature };
    }

    const ac = new OfflineAudioContext(2, 24000 * 3, 24000);
    // Disconnected output isolates the instrument checks from the listening test.
    const silent = { ac, fx: ac.createGain() };
    const times = [],
      hashes = new Set();
    function instrument(name, event = {}) {
      const start = performance.now();
      check(playFoley(silent, name, event), 'Unhandled ' + name);
      times.push(performance.now() - start);
      const entry = [...silent.foley.clips.entries()][0];
      check(entry, 'No instrument for ' + name);
      const [key, b] = entry,
        { rms, peak, signature } = metrics(b.getChannelData(0));
      check(rms > 0.009 && rms < 0.16 && peak < 0.92, key + ' invalid level: ' + rms + '/' + peak);
      check(!hashes.has(signature), 'Duplicate instrument: ' + key);
      hashes.add(signature);
      // Each isolated bus starts with a fresh voice budget and cooldowns.
      silent.foley = null;
    }
    for (const weapon of ['sword', 'axe', 'knives', 'hammer', 'bow', 'staff', 'skull', 'chalice']) {
      for (const name of ['swing', 'impact', 'legendary']) instrument(name, { weapon });
      instrument('impact', { weapon, crit: true });
    }
    instrument('swing', { weapon: 'sword', finisher: true });
    instrument('draw');
    for (const classId of ['warrior', 'ranger', 'shadowstalker', 'mage', 'necromancer', 'hemomancer']) {
      for (const slot of [1, 2, 3, 4, 6, 7]) instrument(slot === 7 ? 'ultimate' : 'cast', { slot, classId });
    }
    for (const ground of ['grass', 'sand', 'water', 'wood', 'stone', 'snow', 'path', 'cobble', 'metal']) {
      for (const mount of [false, true]) instrument('footstep', { ground, mount });
    }
    for (const kind of ['wolf', 'skeleton', 'guard', 'ghost']) {
      instrument('enemyAttack', { kind });
      instrument('enemyHit', { kind });
    }
    for (const kind of ['tree', 'crate', 'cask', 'urn']) {
      instrument('chop', { kind });
      instrument(kind === 'tree' ? 'fell' : 'shatter', { kind });
    }
    for (const name of ['ignite', 'crackle', 'heal', 'bearRoar', 'iceSpike', 'icegrind', 'deepFreeze', 'chain'])
      instrument(name);

    // Compare actual mixer levels after normalisation, including the delayed cave tail.
    const { footing } = await import('/src/world/footing.js');
    const { bridges } = await import('/src/world/rivers.js');
    const { roads, CITY } = await import('/src/world/city.js');
    const { DEEP, shadowBorder } = await import('/src/core/constants.js');
    const { chapelPools, decks, port } = await import('/src/world/tide.js');
    const { coastTrails } = await import('/src/world/coast.js');
    const pool = chapelPools[0];
    const midpoint = (points) => points[Math.floor(points.length / 2)];
    for (const [where, expected] of [
      [CITY, 'cobble'],
      [port, 'wood'],
      [decks[1], 'wood'],
      [{ x: decks[1].x + pool.x, y: decks[1].y + pool.y }, 'water'],
      [{ x: 42200, y: 13520 }, 'snow'],
      [{ x: 9404, y: 9114 }, 'grass'],
      [midpoint(roads[1].points), 'path'],
      [midpoint(coastTrails()[1]), 'path'],
      [{ x: 35000, y: 19705, surfaceId: 'bridge' }, 'wood'],
      [{ x: 35000, y: 19705, surfaceId: 'strand' }, 'sand'],
      ...bridges.map((p) => [p, p.x > shadowBorder ? 'cobble' : 'wood']),
    ])
      check(footing(where).ground === expected, 'Incorrect footing at ' + where.x + ', ' + where.y);
    check(footing({ x: 4500, y: DEEP + 3200 }).cave, 'Missing echo below ground');
    async function walk(ground, cave = false) {
      const ac = new OfflineAudioContext(2, 16800, 24000),
        fx = ac.createGain();
      fx.connect(ac.destination);
      playFoley({ ac, fx }, 'footstep', { ground, cave });
      const x = (await ac.startRendering()).getChannelData(0);
      return { body: metrics(x.slice(0, 4800)).rms, tail: metrics(x.slice(6300)).rms };
    }
    const grass = await walk('grass'),
      cobbles = await walk('cobble');
    const rock = await walk('stone'),
      cave = await walk('stone', true);
    check(grass.body > 0.0005 && grass.body < cobbles.body * 0.72, 'Grass should be softly audible');
    check(
      cave.tail > rock.tail * 2 && cave.tail > 0.00005 && cave.tail < cave.body * 0.29,
      'Cave reflections missing or too loud',
    );

    // A whole quest page is readable while a bounded, wordless phrase animates the face.
    const { renderBabble, talkingMouth } = await import('/src/audio/voices.js');
    const { openDialogue, closeDialogue } = await import('/src/ui/dialogue.js');
    const { personById } = await import('/src/quests/people.js');
    const { frontSettings } = await import('/src/ui/frontierPanel.js');
    const speaker = personById('mira');
    const clip = renderBabble(ac, speaker, 460, true),
      other = renderBabble(ac, personById('hale'), 460, true);
    const voice = metrics(clip.buffer.getChannelData(0));
    check(voice.rms > 0.015 && voice.peak < 0.48 && clip.buffer.duration < 2, 'Invalid chatter level or timing');
    check(voice.signature !== metrics(other.buffer.getChannelData(0)).signature, 'Identical greetings');
    const greeting = { who: speaker, pages: ['Hello there?'] };
    const beforeVolume = frontSettings.voices;
    const start = audio.ac.createBufferSource.bind(audio.ac);
    let started = 0;
    audio.ac.createBufferSource = () => {
      started++;
      return start();
    };
    try {
      frontSettings.voices = 0;
      openDialogue(greeting);
      check(!started, 'Voices slider ignored');
      closeDialogue();
      frontSettings.voices = 0.8;
      openDialogue(greeting);
      check(
        started === 1 && document.querySelector('#dialogue p').textContent === greeting.pages[0],
        'Greeting or instant text missing',
      );
      closeDialogue();
      check(!talkingMouth(), 'Portrait kept talking after close');
    } finally {
      audio.ac.createBufferSource = start;
      frontSettings.voices = beforeVolume;
    }

    const bus = { ac, fx: ac.createGain() };
    bus.fx.connect(ac.destination);
    playFoley(bus, 'release', { x: 5, z: 1800 }, { x: 5, z: 10 });
    check(!bus.foley, 'Distant sound was audible');
    bus.fx.gain.value = 0;
    playFoley(bus, 'swing');
    check(!bus.foley, 'Muted FX still generated sound');
    bus.fx.gain.value = 1;
    const party = { ac, fx: ac.createGain() };
    playFoley(party, 'swing', { classId: 'warrior' }, {}, 40, true);
    playFoley(party, 'swing', { classId: 'ranger' });
    check(party.foley.active === 2, 'Remote player suppressed the local attack');
    const burst = [
      'impact',
      'swing',
      'release',
      'draw',
      'chop',
      'fell',
      'ignite',
      'crackle',
      'footstep',
      'kill',
      'enemyAttack',
      'ultimate',
      'cast',
      'legendary',
      'storm',
      'roar',
      'hit',
      'chain',
      'loot',
      'iceslash',
      'meteor',
      'hurt',
    ];
    for (let i = 0; i < 1000; i++)
      playFoley(bus, burst[i % burst.length], { x: 450, classId: 'warrior', slot: 2 }, { x: 150 });
    const count = bus.foley.active;
    check(count >= 10 && count <= 16, 'Unexpected burst voice count ' + count);
    const output = await ac.startRendering();
    await new Promise((resolve) => setTimeout(resolve, 0));
    check(bus.foley.active === 0, 'Finished sounds did not return their voices');
    const l = metrics(output.getChannelData(0)),
      r = metrics(output.getChannelData(1));
    check(r.rms > 0.015 && r.rms > l.rms * 1.5, 'Incorrect pan or silence');
    check(r.peak < 0.73 && l.peak < 0.73, 'Bus overdriven');
    times.sort((a, b) => a - b);
    return {
      grass,
      cobbles,
      rock,
      cave,
      voice,
      instruments: hashes.size,
      burst: count,
      peak: r.peak,
      p95ms: times[Math.floor(times.length * 0.95)],
    };
  });
  assert.deepEqual(errors, []);
  console.log('Foley passed', report);
} finally {
  await browser.close();
}
