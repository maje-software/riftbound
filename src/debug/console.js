// Debug channels for the browser console: type `debug.fps`, `debug.packets`… to switch one on or off, `debug.help` for the list.
//
// Adding a channel (anywhere, at the top level of a module):
//   import { channel, debugOn, dlog } from '../debug/console.js';
//   channel('ai', 'Enemy decisions: target picks, path finding');
//   ...
//   if (debugOn.ai) dlog('ai', 'wolf picked', target.id);   // the check costs nothing while the channel is off
// A channel may pass { on() {}, off() {} } to start or stop work of its own (timers, observers).
// { temporary: true }: not remembered over a reload (experiments that change the game).
// Which channels are on is kept in localStorage, so they survive a reload (the log starts at once).
// Every line starts with the time (clock()): without it nobody could say when a thing happened, or lay two players' logs
// side by side.

export const debugOn = Object.create(null); // channel name -> true while on; read it before building anything to log
const channels = new Map(); // name -> { desc, hooks, color }
const COLORS = ['#7fd4ff', '#ffb35c', '#9cff8a', '#ff7fb6', '#c9a2ff', '#ffe066', '#6fffe0', '#ff8a7a'];
const STORE = 'riftbound-debug';
const TIME = 'color:#888';

// The time of day in UTC, to the millisecond: the same on every player's machine and in the relay's log (`fly logs`).
export const clock = (d = new Date()) => d.toISOString().slice(11, 23) + 'Z';

const remembered = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE) || '[]');
  } catch (_) {
    return [];
  }
};
const remember = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(Object.keys(debugOn).filter((n) => !channels.get(n)?.hooks.temporary)));
  } catch (_) {}
};

export function channel(name, desc, hooks = {}) {
  if (channels.has(name)) return;
  channels.set(name, { desc, hooks, color: COLORS[channels.size % COLORS.length] });
  if (globalThis.debug) expose(name);
  if (remembered().includes(name)) set(name, true, true);
}

// One line in the console: the time, then the channel's name in its colour. Extra arguments stay objects (expandable in
// DevTools; copied out of the console they are only "Object", so what must survive a copy is passed as text).
export function dlog(name, ...args) {
  if (!debugOn[name]) return;
  const c = channels.get(name);
  console.log(`%c${clock()} %c[${name}]`, TIME, `color:${c?.color || '#ccc'};font-weight:bold`, ...args);
}
// Something worth a look: the same line on an orange background. (Not console.warn: Chrome adds a stack trace to each one.)
export function dwarn(name, ...args) {
  if (!debugOn[name]) return;
  console.log(`%c${clock()} %c[${name}] ⚠`, TIME, 'color:#1b1b1b;background:#ffb35c;font-weight:bold;padding:0 4px', ...args);
}

function set(name, on, quiet = false) {
  const c = channels.get(name);
  if (!c || !!debugOn[name] === on) return;
  if (on) debugOn[name] = true;
  else delete debugOn[name];
  remember();
  try {
    c.hooks[on ? 'on' : 'off']?.();
  } catch (e) {
    console.error(`[debug] ${name}:`, e);
  }
  if (!quiet || on)
    console.log(
      `%c${clock()} %c[debug] ${name} ${on ? 'ON' : 'off'}%c  ${c.desc}`,
      TIME,
      `color:${c.color};font-weight:bold`,
      'color:#999',
    );
}
function expose(name) {
  Object.defineProperty(globalThis.debug, name, {
    configurable: true,
    enumerable: true,
    get() {
      set(name, !debugOn[name]);
      return debugOn[name] ? `${name}: ON` : `${name}: off`;
    },
  });
}
function help() {
  const rows = {};
  for (const [name, c] of channels) rows['debug.' + name] = { on: !!debugOn[name], what: c.desc };
  console.table(rows);
  return 'debug.<name> toggles a channel · debug.on("a", "b") · debug.off() turns all off · debug.list()';
}

// Runs once at startup, called by main.js: puts `debug` on the window.
export function setupDebugConsole() {
  const api = {
    on: (...names) =>
      names.forEach((n) => (channels.has(n) ? set(n, true) : console.warn(`[debug] no channel "${n}"`))) || help(),
    off: (...names) => {
      for (const n of names.length ? names : Object.keys(debugOn)) set(n, false);
      return 'debug: off';
    },
    list: () => [...channels.keys()],
  };
  Object.defineProperty(api, 'help', { get: help, enumerable: false });
  globalThis.debug = api;
  for (const name of channels.keys()) expose(name);
  const on = Object.keys(debugOn);
  console.log(
    `%cRiftbound debug:%c type debug.help for the channels${on.length ? ` (on: ${on.join(', ')})` : ''}` +
      ` · the times in the log are UTC, it is now ${new Date().toISOString().slice(0, 19).replace('T', ' ')}Z`,
    'color:#ffb35c;font-weight:bold',
    'color:#999',
  );
}
