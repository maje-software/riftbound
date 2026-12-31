// Play the published encounter in a fresh solo profile and meter the browser's actual music bus.
import assert from 'node:assert/strict';
import puppeteer, { base, pickOrigin, startCampaign } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1100, height: 680 } });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (res) => {
    if (res.url().endsWith('.flac')) console.log(res.status(), res.url(), res.headers()['content-length']);
  });
  page.on('console', (m) => {
    if (/ORISON|probe|error/i.test(m.text())) console.log(m.text().slice(0, 250));
  });
  await page.evaluateOnNewDocument(() => {
    const decoded = new Set(),
      notes = [];
    const decode = OfflineAudioContext.prototype.decodeAudioData;
    OfflineAudioContext.prototype.decodeAudioData = async function (...args) {
      const buffer = await decode.apply(this, args);
      if (buffer.numberOfChannels === 2 && buffer.sampleRate === 48000) decoded.add(buffer.length);
      return buffer;
    };
    const links = new WeakMap();
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (next, ...args) {
      // Keep the dry path. Music also branches to a delay after the high shelf.
      if (!links.has(this)) links.set(this, next);
      return connect.call(this, next, ...args);
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (at, offset, ...args) {
      const b = this.buffer;
      if (
        b &&
        this.context instanceof AudioContext &&
        b.sampleRate === 48000 &&
        (decoded.has(b.length) || (b.numberOfChannels === 1 && [43200, 52800, 45120].includes(b.length)))
      ) {
        const gain = links.get(this);
        const bus = links.get(gain);
        const route = links.get(bus);
        const master = route instanceof BiquadFilterNode ? links.get(route) : route;
        const meter = this.context.createAnalyser();
        connect.call(gain, meter);
        const note = { frames: b.length, at, offset, loop: this.loop, peak: 0, ended: false };
        notes.push(note);
        console.log(
          'probe queued',
          b.length,
          at,
          offset,
          master?.constructor.name,
          links.get(master) === this.context.destination,
        );
        this.addEventListener(
          'ended',
          () => {
            note.ended = true;
            gain.disconnect(meter);
          },
          { once: true },
        );
        const samples = new Float32Array(meter.fftSize);
        const poll = setInterval(() => {
          if (note.ended) return clearInterval(poll);
          if (this.context.currentTime < at + (this.loop ? 4 : 0.08) || links.get(master) !== this.context.destination) return;
          meter.getFloatTimeDomainData(samples);

          for (const v of samples) note.peak = Math.max(note.peak, Math.abs(v) * bus.gain.value * master.gain.value);
        }, 30);
      }
      return start.call(this, at, offset, ...args);
    };
    window.probe = { notes, decoded };
  });
  await page.goto(base + '?seed=12345&check=' + Date.now(), { timeout: 90000 });
  await page.waitForFunction(() => window.__riftboundDebug?.peek, { timeout: 90000 });
  console.log('Game bundle', await page.$eval('script[type=module][src]', (s) => s.src));
  await pickOrigin(page, 'warrior');
  await startCampaign(page);
  await page.waitForFunction(() => __riftboundDebug.peek().player.originLocked);
  // The versioned script and the HTML must agree. An older cached page can still play the score.
  await page.keyboard.press('b');
  await page.waitForSelector('#bagResults:not(:empty)', { visible: true });
  await page.click('#closeBag');
  await page.waitForSelector('#bagPanel', { hidden: true });
  console.log('Started a fresh campaign and opened the current inventory');
  await page.evaluate(() => {
    __riftboundDebug.act({ type: 'debugHelix', id: 'throne' });
    __riftboundDebug.act({ type: 'godMode' });
  });
  const lengths = [3100800, 17280000, 208800, 8320000];
  await page.waitForFunction((ls) => ls.every((n) => probe.decoded.has(n)), { timeout: 120000 }, lengths);
  console.log('All four stereo masters decoded at 48 kHz');
  await page.evaluate(() => {
    const p = __riftboundDebug.peek().player;
    __riftboundDebug.teleport(p.x + 948, p.y + 160);
  });
  await page.waitForFunction(() => probe.notes.some((n) => n.frames === 17280000 && n.peak > 0.0001), { timeout: 120000 });
  await page.waitForFunction(() =>
    __riftboundDebug.peek().enemies.some((e) => e.kind === 'helixMech' && e.model === 6 && e.hp > 0),
  );
  await page.evaluate(() => {
    const boss = __riftboundDebug.peek().enemies.find((e) => e.kind === 'helixMech' && e.model === 6 && e.hp > 0);
    boss.hp = boss.max / 4;
  });
  // The same audio can still play in the old build. Check the deployed Annihilation HUD while the guns are cycling.
  const rails = '#bossCard.helix:not([hidden]) .parts [data-channel]';
  await page.waitForSelector(rails + '[data-channel=reactor]', { visible: true });
  await page.waitForSelector(rails + ':not(.resting)', { visible: true });
  const channels = await page.$$eval(rails, (nodes) =>
    nodes.filter((n) => n.offsetWidth > 0 && n.scrollWidth <= n.clientWidth + 1).map((n) => n.dataset.channel),
  );
  assert.deepEqual(channels, ['saber', 'battery', 'pinion', 'reactor']);
  console.log('All four Annihilation channels are visible and a weapon has fired or is charging.');
  await page.waitForFunction(() => probe.notes.some((n) => n.frames === 8320000 && n.peak > 0.0001));
  const notes = await page.evaluate(() => probe.notes);
  console.table(notes);
  const music = notes.filter((n) => lengths.includes(n.frames));
  assert.deepEqual(
    music.map((n) => n.frames),
    lengths,
  );
  assert.deepEqual(
    music.map((n) => n.loop),
    [false, true, false, true],
  );
  assert.deepEqual(
    music.map((n) => n.ended),
    [true, true, true, false],
  );
  assert.ok(music.every((n) => n.offset === 0 && n.peak > 0.0001));
  for (const i of [0, 2]) {
    const delta = music[i + 1].at - music[i].at + music[i].offset;
    assert.equal(Math.round(delta * 48000), lengths[i]);
  }
  const knocks = notes.filter((n) => !lengths.includes(n.frames));
  assert.deepEqual(
    knocks.map((n) => n.frames),
    [43200, 52800, 45120],
  );
  assert.deepEqual(
    knocks.map((n) => Math.round((n.at - music[0].at + music[0].offset) * 1000)),
    [48940, 49920, 51130],
  );
  assert.ok(knocks.every((n) => n.peak > 0.0001));
  assert.deepEqual(errors, []);
  console.log('Both ORISON tracks, three knocks, two drops and the handoff passed on', base);
} finally {
  await browser.close();
}
