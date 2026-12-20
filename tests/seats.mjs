// Isolate the seat handshake from map loading. Simulate silent tab loss before the heartbeat can expire.
import assert from 'node:assert/strict';
import puppeteer from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true });
try {
  async function open(room, fallback = false) {
    const page = await browser.newPage();
    await page.goto(base + 'src/net/seat.js');
    const id = await page.evaluate(
      async (room, fallback) => {
        if (fallback) Object.defineProperty(navigator, 'locks', { value: undefined });
        const { reserveSeat, seatKey } = await import('/src/net/seat.js');
        const key = await reserveSeat(room);
        if (seatKey() !== key || !key) throw Error('Handshake lost its seat');
        return key;
      },
      room,
      fallback,
    );
    return { page, id };
  }
  const first = await open('ALPHA');
  const second = await open('ALPHA');
  assert.notEqual(second.id, first.id);
  // Never take over a live document with throttled timers.
  await second.page.evaluate((id) => {
    const seats = JSON.parse(localStorage.getItem('riftbound.seats'));
    if (!seats[id].lease) throw Error('Web Locks unavailable');
    seats[id].at -= 9000;
    localStorage.setItem('riftbound.seats', JSON.stringify(seats));
  }, first.id);
  const third = await open('ALPHA');
  assert.ok(![first.id, second.id].includes(third.id));
  await second.page.close();
  // Recreate the persisted heartbeat that is left behind when pagehide didn't run.
  await first.page.evaluate((id) => {
    const seats = JSON.parse(localStorage.getItem('riftbound.seats'));
    Object.assign(seats[id], { gone: false, at: Date.now() });
    localStorage.setItem('riftbound.seats', JSON.stringify(seats));
  }, second.id);
  const back = await open('ALPHA');
  assert.ok(back.id === second.id, 'quick reopen allocated a new character');
  const other = await open('BRAVO', true),
    sibling = await open('BRAVO', true);
  assert.ok(other.id !== back.id && other.id !== sibling.id, 'room or fallback collision');
  console.log('Live tabs, silent close, immediate return, different rooms and heartbeat fallback passed');
} finally {
  await browser.close();
}
