// Shared Chrome launcher for all tests. Drop-in replacement for `import puppeteer from 'puppeteer-core'`:
// finds Chrome/Edge/Chromium on Windows, macOS and Linux (or CHROME_PATH), and adds --no-sandbox on CI
// machines (GitHub's Ubuntu runners can't use Chrome's sandbox).
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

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

// Most suites enter gameplay immediately, as a returning player would. The prologue suite
// passes skipPrologue: false to exercise first-run behaviour with genuinely empty storage.
// fullGround restores the full-size ground texture and title video independently.
function preparePages(opener, options) {
  const newPage = opener.newPage.bind(opener);
  opener.newPage = async (...args) => {
    const page = await newPage(...args);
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

export default {
  async launch({ fullGround = false, skipPrologue = true, ...opts } = {}) {
    const executablePath = opts.executablePath && fs.existsSync(opts.executablePath) ? opts.executablePath : chromePath;
    if (!executablePath) throw new Error('Chrome not found. Install Google Chrome or set CHROME_PATH to its executable.');
    const args = [...(opts.args || []), ...(process.env.CI ? ['--no-sandbox', '--disable-dev-shm-usage'] : [])];
    const browser = await puppeteer.launch({ ...opts, executablePath, args });
    const options = { fullGround, skipPrologue };
    const createContext = browser.createBrowserContext.bind(browser);
    browser.createBrowserContext = async (...a) => preparePages(await createContext(...a), options);
    return preparePages(browser, options);
  },
};
