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
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
];
export const chromePath = CANDIDATES.find(p => p && fs.existsSync(p));

// Pages load in a fraction of the time with a coarse ground texture (looks only). launch({ fullGround: true }) turns it off.
function useFastGround(opener) {
  const newPage = opener.newPage.bind(opener);
  opener.newPage = async (...a) => { const p = await newPage(...a); await p.evaluateOnNewDocument(() => { globalThis.__fastGround = true; }); return p; };
  return opener;
}

export default {
  async launch({ fullGround = false, ...opts } = {}) {
    const executablePath = opts.executablePath && fs.existsSync(opts.executablePath) ? opts.executablePath : chromePath;
    if (!executablePath) throw new Error('Chrome not found. Install Google Chrome or set CHROME_PATH to its executable.');
    const args = [...(opts.args || []), ...(process.env.CI ? ['--no-sandbox', '--disable-dev-shm-usage'] : [])];
    const browser = await puppeteer.launch({ ...opts, executablePath, args });
    if (fullGround) return browser;
    const createContext = browser.createBrowserContext.bind(browser);
    browser.createBrowserContext = async (...a) => useFastGround(await createContext(...a));
    return useFastGround(browser);
  },
};
