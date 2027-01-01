// Render real Web Audio in Chromium. Inspect the dry instrument bank as well as the busy, spatialized FX bus.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign } from './browser.mjs';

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
    playSfx('draw', { classId: 'ranger' });
    check(audio.foley?.clips.has('draw'), 'Cue never reached the game mixer');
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
    for (const weapon of ['sword', 'axe', 'knives', 'hammer', 'bow', 'crossbow', 'gun', 'staff', 'skull', 'chalice']) {
      for (const name of ['swing', 'impact', 'legendary']) instrument(name, { weapon });
      instrument('impact', { weapon, crit: true });
    }
    instrument('swing', { weapon: 'sword', finisher: true });
    for (const kind of ['pack', 'marksman', 'sentinel']) instrument('lostTrail', { kind });
    for (const name of [
      'postCall',
      'postFlight',
      'postMoon',
      'postSun',
      'postWing',
      'postSlip',
      'postSeal',
      'postClip',
      'postWire',
    ])
      instrument(name);
    instrument('draw');
    instrument('draw', { classId: 'ranger', weapon: 'crossbow' });
    const volley = { ac, fx: ac.createGain() };
    playFoley(volley, 'draw', { classId: 'ranger' });
    const bowRack = volley.foley;
    const draw = bowRack.clips.get('draw');
    check(draw.duration <= 0.12, 'draw continues after the arrow leaves');
    const releases = [];
    for (let i = 0; i < 4; i++) {
      bowRack.last.clear(); // schedule four attacks on the frozen offline clock
      playFoley(volley, 'release', { classId: 'ranger' });
      releases.push(bowRack.clips.size);
    }
    check(releases.join() === '2,3,4,4', 'bow release variations must reuse their three buffers');
    const variants = new Set();
    for (const [key, clip] of bowRack.clips) {
      if (key === 'draw') continue;
      const pcm = clip.getChannelData(0);
      const start = metrics(pcm.subarray(0, 0.041 * clip.sampleRate));
      const tail = metrics(pcm.subarray(0.15 * clip.sampleRate));
      check(clip.duration < 0.24 && start.rms > tail.rms * 4, 'undamped bowstring ' + key);
      check(metrics(pcm).peak < 0.92, 'clipped release ' + key);
      variants.add(start.signature);
    }
    check(variants.size === 3, 'identical release variations');
    for (const classId of ['warrior', 'ranger', 'shadowstalker', 'mage', 'necromancer', 'hemomancer']) {
      for (const slot of [1, 2, 3, 4, 6, 7]) instrument(slot === 7 ? 'ultimate' : 'cast', { slot, classId });
    }
    for (const ground of ['grass', 'sand', 'water', 'wood', 'stone', 'snow', 'path', 'cobble', 'metal']) {
      for (const mount of [false, true]) instrument('footstep', { ground, mount });
    }
    for (const kind of ['wolf', 'skeleton', 'guard']) {
      instrument('enemyAttack', { kind });
      instrument('enemyHit', { kind });
    }
    for (const kind of ['tree', 'crate', 'cask', 'urn']) {
      instrument('chop', { kind });
      instrument(kind === 'tree' ? 'fell' : 'shatter', { kind });
    }
    for (const name of ['ignite', 'crackle', 'heal', 'bearRoar', 'iceSpike', 'deepFreeze', 'chain']) instrument(name);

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

    // A whole quest page is readable at once while the speaker's blips animate the face.
    const { murmur, talkingMouth } = await import('/src/audio/voices.js');
    const { openDialogue, closeDialogue } = await import('/src/ui/dialogue.js');
    const { personById } = await import('/src/quests/people.js');
    const { frontSettings } = await import('/src/save/settings.js');
    const speaker = personById('mira');
    const greeting = { who: speaker, pages: ['Hello there?'] };
    const beforeVolume = frontSettings.voices;
    const start = audio.ac.createOscillator.bind(audio.ac);
    let started = 0;
    audio.ac.createOscillator = () => {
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
        started === 2 && document.querySelector('#dialogue p').textContent === greeting.pages[0],
        'Greeting chime or instant text missing',
      );
      murmur(speaker.voice);
      check(started === 4 && talkingMouth() >= 0, 'Blip missing');
      closeDialogue();
      check(!talkingMouth(), 'Portrait kept talking after close');
    } finally {
      audio.ac.createOscillator = start;
      frontSettings.voices = beforeVolume;
    }

    // Match the actual Web Audio buffer to each supplied clip, including a second visit after closing.
    const { talkFight } = await import('/src/quests/talk.js');
    const { flushEvents } = await import('/src/ui/applyEvents.js');
    const { updateAudio } = await import('/src/audio/audio.js');
    const ids = ['ferrix', 'odo', 'drowned', 'hush', 'thirdcub', 'ninth'];
    const signature = (b) => metrics(b.getChannelData(0)).signature;
    const greetings = new Map();
    for (const id of ids) {
      const response = await fetch('/assets/voice/npc-' + id + '.mp3');
      greetings.set(signature(await audio.ac.decodeAudioData(await response.arrayBuffer())), id);
    }
    check(greetings.size === ids.length, 'Missing or duplicate NPC recording');
    const heard = [];
    const makeSource = audio.ac.createBufferSource.bind(audio.ac);
    audio.ac.createBufferSource = () => {
      const source = makeSource();
      const play = source.start.bind(source);
      source.start = (...args) => {
        const id = source.buffer && greetings.get(signature(source.buffer));
        if (id) heard.push(id);
        play(...args);
      };
      return source;
    };
    const visit = (id) => {
      const p = personById(id);
      __riftboundDebug.teleport(p.x, p.y);
      talkFight.start();
      flushEvents();
      check(document.querySelector('#dialogue p').textContent.length > 0, 'Missing dialogue for ' + id);
    };
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const settings = { fx: frontSettings.fx, master: frontSettings.master };
    try {
      for (const id of [...ids, 'ferrix']) {
        const n = heard.length;
        visit(id);
        for (let i = 0; i < 100 && heard.length === n; i++) await wait(20);
        check(heard.length === n + 1 && heard[n] === id, 'Expected one greeting from ' + id + ', heard ' + heard);
        openDialogue({ who: personById(id), pages: ['Reply'], opening: false });
        await wait(25);
        check(heard.length === n + 1, 'Repeated greeting on reply');
        closeDialogue();
      }
      const n = heard.length;
      for (const key of ['fx', 'master', 'mute']) {
        if (key === 'mute') toggleGameAudio();
        else frontSettings[key] = 0;
        updateAudio();
        visit('ferrix');
        await wait(40);
        check(heard.length === n, 'Greeting ignored ' + key);
        closeDialogue();
        if (key === 'mute') toggleGameAudio();
        Object.assign(frontSettings, settings);
      }
    } finally {
      audio.ac.createBufferSource = makeSource;
      Object.assign(frontSettings, settings);
      updateAudio();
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
    for (let i = 0; i < 1000; i++) playFoley(bus, burst[i % burst.length], { x: 450, classId: 'warrior', slot: 2 }, { x: 150 });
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
