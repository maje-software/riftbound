// Shared by all browser tests: Chrome, the address and the relay from the command line, pages that stand in the game with
// their hero, and pictures. The default export is a drop-in for puppeteer-core: it finds Chrome/Edge/Chromium on Windows,
// macOS and Linux (or CHROME_PATH), and adds --no-sandbox on CI machines (GitHub's Ubuntu runners can't use Chrome's sandbox).
// Puppeteer itself keeps hidden windows at full speed. net-test.mjs shows how to do without that.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];
export const chromePath = CANDIDATES.find((p) => p && fs.existsSync(p));

// node tests/<name>.mjs [address] [--relay ws://…] [--only <part>]     run-all.mjs gives the first two
const after = (flag) => (process.argv.includes(flag) ? process.argv[process.argv.indexOf(flag) + 1] : null);
export const base = process.argv.slice(2).find((a) => /^(https?|file):/.test(a)) || 'http://localhost:5173/';
export const relayQuery = after('--relay') ? '&relay=' + encodeURIComponent(after('--relay')) : '';
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
export const freePort = () =>
  new Promise((done) => {
    const s = net.createServer().listen(0, () => {
      const { port } = s.address();
      s.close(() => done(port));
    });
  });

// Runs the parts of a suite, or the one named after --only. A name that is not there is an error: otherwise a renamed part
// would silently switch its suite off.
export async function runParts(parts, run = async (name, part) => console.log(name, JSON.stringify(await part()))) {
  const only = after('--only');
  if (only && !parts[only]) throw new Error(`No part called "${only}". There are: ${Object.keys(parts).join(', ')}`);
  for (const [name, part] of Object.entries(parts)) if (!only || only === name) await run(name, part);
}

// Most suites enter gameplay immediately, as a returning player would. The prologue suite
// passes skipPrologue: false to exercise first-run behaviour with genuinely empty storage.
// fullGround restores the full-size ground texture and title video independently.
function preparePages(opener, options) {
  const newPage = opener.newPage.bind(opener);
  opener.newPage = async (...args) => {
    const page = await newPage(...args);
    // Printed at once: a wait that runs out of time afterwards would otherwise hide the real error.
    page.on('pageerror', (e) => console.error('page error: ' + e.message));
    // The game catches a broken snapshot, and a part of the tick that fails, and goes on. For a test they are page errors.
    page.on('console', (m) => {
      if (m.type() === 'error' && /^(snapshot|Riftbound ·)/.test(m.text())) page.emit('pageerror', new Error(m.text()));
    });
    await page.evaluateOnNewDocument(({ fullGround, skipPrologue }) => {
      if (!fullGround) globalThis.__fastGround = true;
      if (skipPrologue && window === window.top && location.origin !== 'null') {
        localStorage.setItem('riftbound.prologue.seen.v1', '1');
        localStorage.setItem('riftbound.prologue.seen.v2', '1');
        localStorage.setItem('riftbound.prologue.seen.v3', '1');
      }
    }, options);
    return page;
  };
  return opener;
}

// Use real controls on both solo and multiplayer pages, including after a lobby redirect.
export async function acceptOrigin(page) {
  await page.waitForSelector('#acceptOrigin:enabled', { visible: true });
  await page.click('#acceptOrigin');
  await page.waitForSelector('#backOrigin', { visible: true });
}

export async function startCampaign(page, { resume = false } = {}) {
  // Saved heroes go straight to appearance editing with their class and race locked.
  if (!resume) await acceptOrigin(page);
  await page.waitForSelector('#start:enabled', { visible: true });
  await page.click('#start');
}
export async function pickOrigin(page, classId, raceId) {
  // The debug API can be ready while the character picker is still being built.
  if (classId) await page.waitForSelector(`[data-class="${classId}"]`, { visible: true });
  if (classId) await page.click(`[data-class="${classId}"]`);
  if (raceId) await page.waitForSelector(`[data-race="${raceId}"]`, { visible: true });
  if (raceId) await page.click(`[data-race="${raceId}"]`);
}

// A page in a context of its own, so with no profile or save left over. With a classId it goes on into the world, without
// one it stays on the title. Errors of the page are added to `errors`.
export async function openGame(browser, { query = '?manual&seed=12345', classId, raceId, errors = [] } = {}) {
  const page = await (await browser.createBrowserContext()).newPage();
  page.on('pageerror', (e) => errors.push(`page error (${query.slice(0, 30)}): ${e.message}`));
  await page.goto(base + query, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__riftboundDebug?.peek, { timeout: 60000 });
  if (classId) {
    await pickOrigin(page, classId, raceId);
    await startCampaign(page);
  }
  return page;
}

// Two players in two browsers, connected through the relay and both in the world.
//   classes   [host, guest]; null keeps the class that the title shows
//   query     what else stands in the address
//   setup     (page) => …, called once per page as soon as its hero is chosen
//   driven    milliseconds between two steps of 0.03 s: the pages get ?manual and this clock instead of the browser's frames,
//             and window.pauseStep = true holds it
// Returns both pages, the errors of both, the room code, enter(room, classId) for coming back as the guest, and close().
export async function openPair({ classes = [], query = '&seed=12345', setup, driven = 0, width = 1280, height = 800 } = {}) {
  const errors = [],
    browsers = [];
  const close = () => Promise.all(browsers.map((b) => b.close()));
  async function enter(room, classId, browser = browsers[1]) {
    const page = await browser.newPage();
    page.on('pageerror', (e) => errors.push((browser === browsers[0] ? 'host: ' : 'guest: ') + e.message));
    await page.goto(base + (driven ? '?manual&mp=' : '?mp=') + room + query + relayQuery);
    await page.waitForSelector('#roomInfo .code');
    await pickOrigin(page, classId);
    await startCampaign(page);
    await setup?.(page);
    if (driven)
      await page.evaluate(async (every) => {
        const { netFrame } = await import('/src/net/replication.js');
        setInterval(() => {
          if (window.pauseStep) return;
          __riftboundDebug.step(0.03);
          netFrame(0.03);
        }, every);
      }, driven);
    await page.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
    return page;
  }
  try {
    for (let i = 0; i < 2; i++) browsers.push(await launch({ headless: true, defaultViewport: { width, height } }));
    const host = await enter('new', classes[0], browsers[0]);
    const code = await host.$eval('#roomInfo .code', (e) => e.textContent);
    const guest = await enter(code, classes[1]);
    // Closing the guest's title screen queues a choice. Until the host applies
    // both choices, a homeland teleport can overwrite the test's first move.
    await host.waitForFunction(() => {
      const { slots } = __riftboundDebug.peek();
      return slots.length === 2 && slots.some((s) => s.remote) && slots.every((s) => s.avatar.originLocked);
    });
    return { host, guest, code, errors, enter, close };
  } catch (e) {
    await close();
    throw e;
  }
}

// Start with the real guest profile, then wait for the host's legacy-kit change to replicate.
export async function veteranGuest(host, guest) {
  await guest.waitForFunction(async () => (await import('/src/core/state.js')).localSlot.progress.training?.v === 1);
  const id = await guest.evaluate(() => __riftboundDebug.net().myId);
  await host.evaluate(async (id) => {
    const { veteranKit } = await import('/tests/veteran.mjs');
    const slot = __riftboundDebug.peek().slots.find((s) => s.remote && s.id === id);
    if (!slot) throw Error('Guest slot not found on host');
    veteranKit(slot);
  }, id);
  await guest.waitForFunction(async () => !(await import('/src/core/state.js')).localSlot.progress.training);
}

// Pictures for the eye. SHOTS=1 puts them into the temporary folder of the system, SHOTS=<folder> into that folder.
// Without SHOTS nothing is taken; no check may depend on them.
const album = process.env.SHOTS === '1' ? path.join(os.tmpdir(), 'riftbound') : process.env.SHOTS;
export const wantsPictures = !!album;
export async function takePicture(page, name) {
  if (!album) return;
  fs.mkdirSync(album, { recursive: true });
  const file = path.join(album, name.replaceAll(' ', '') + '.jpg');
  await page.screenshot({ path: file, quality: 93 });
  console.log('picture:', file);
}

async function launch({ fullGround = false, skipPrologue = true, ...opts } = {}) {
  const executablePath = opts.executablePath && fs.existsSync(opts.executablePath) ? opts.executablePath : chromePath;
  if (!executablePath) throw new Error('Chrome not found. Install Google Chrome or set CHROME_PATH to its executable.');
  const args = [...(opts.args || []), ...(process.env.CI ? ['--no-sandbox', '--disable-dev-shm-usage'] : [])];
  const browser = await puppeteer.launch({ ...opts, executablePath, args });
  const options = { fullGround, skipPrologue };
  const createContext = browser.createBrowserContext.bind(browser);
  browser.createBrowserContext = async (...a) => preparePages(await createContext(...a), options);
  return preparePages(browser, options);
}
export default { launch };
