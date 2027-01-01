// Rebind every gameplay action with conflict swapping. Capture modified chords by physical press and release.
import { input, localSlot, state } from '../core/state.js';
import { safe } from './html.js';

// Match the visible direction and action pads, including phones turned sideways.
let padQuery;
export function touchControls() {
  padQuery ??= matchMedia(
    '(max-width:700px), (orientation:landscape) and (max-width:940px) and (max-height:540px) and (pointer:coarse)',
  );
  return padQuery.matches;
}

const movement = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
const actions = {
  w: 'Move up',
  a: 'Move left',
  s: 'Move down',
  d: 'Move right',
  ' ': 'Jump / double-tap to dash / hold to fly',
  6: 'Hold to ascend to Skyreach',
  7: 'Build, gather and mine',
  z: 'Mount',
  e: 'Interact / talk',
  home: 'Return to the Blood Court',
  r: 'Potion',
  j: 'Primary attack · tap or hold',
  i: 'Ignite wood',
  v: 'Specialisation',
  u: 'Ultimate',
  x: 'Legendary weapon art',
  p: 'Spellbook',
  y: 'Damage meter',
  '=': 'Zoom in',
  '-': 'Zoom out',
  tab: 'Cycle healing target',
  b: 'Inventory',
  c: 'Character',
  t: 'Talents',
  m: 'World map',
  reveal: 'Debug · reveal chart',
  q: 'Quest log',
  h: 'Guide',
  f: 'Forge',
  o: 'Options',
  n: 'Mute audio',
  escape: 'Pause / close',
  mouse0: 'Hold primary',
  mouse2: 'Move to cursor',
  g: 'Map shortcut',
  enter: 'Interact shortcut',
  shift: 'Dash',
  arrowup: 'Up shortcut',
  arrowleft: 'Left shortcut',
  arrowdown: 'Down shortcut',
  arrowright: 'Right shortcut',
  k: 'Debug · immunity',
  l: 'Debug · strike',
};
export const defaults = Object.fromEntries(
  ['1', '2', '3', '4', '5', ...Object.keys(actions)].map((k) => [k, k === 'reveal' ? 'shift+m' : k]),
);
let config,
  save,
  waiting = null,
  swallowUntil = 0;
const held = new Map(),
  mods = ['shift', 'control', 'alt', 'meta'];
// Autofill and some input methods send key events without a key. They match no binding, not even an empty one.
const normal = (e) =>
  e.type.startsWith('pointer')
    ? 'mouse' + e.button
    : e.code?.startsWith('Numpad')
      ? e.code.toLowerCase()
      : (e.key || 'unidentified').toLowerCase();
function chord(e) {
  const k = normal(e);
  return [
    e.ctrlKey && k !== 'control' && 'ctrl',
    e.altKey && k !== 'alt' && 'alt',
    e.shiftKey && k !== 'shift' && 'shift',
    e.metaKey && k !== 'meta' && 'meta',
    k,
  ]
    .filter(Boolean)
    .join('+');
}
export function prettyKey(id) {
  const k = config?.bindings[id] ?? id;
  return k
    .split('+')
    .map(
      (s) =>
        ({
          ' ': 'Space',
          control: 'Ctrl',
          arrowup: '↑',
          arrowleft: '←',
          arrowdown: '↓',
          arrowright: '→',
          escape: 'Esc',
          mouse0: 'LMB',
          mouse1: 'MMB',
          mouse2: 'RMB',
          mouse3: 'M4',
          mouse4: 'M5',
        })[s] || s.toUpperCase(),
    )
    .join('+');
}
// Texts name the default keys ('E · OPEN'). Shows the ones that the player has chosen in their place.
export const withKeys = (text) =>
  (text || '').replace(/\b(?:[EFTQMZWS]|SPACE)\b/g, (key) => prettyKey(key === 'SPACE' ? ' ' : key.toLowerCase()));
// The same for use inside HTML: a key can be & or <.
export const keyHtml = (id) => safe(prettyKey(id));
export function actionKey(e) {
  if (e.riftAction) return e.riftAction;
  const raw = normal(e),
    code = e.code || raw;
  if (e.type === 'keyup') {
    const k = held.get(code);
    held.delete(code);
    return k || 'unbound';
  }
  if (e.repeat && held.has(code)) return held.get(code);
  const b = Object.entries(config?.bindings || defaults),
    full = chord(e);
  const action = (b.find(([, v]) => v === full) || b.find(([, v]) => v === raw))?.[0] || 'unbound';
  if (e.type === 'keydown') held.set(code, action);
  return action;
}
export function bindingList(names) {
  return (
    '<h3>Key bindings</h3><p>Click a key, then press a key, a combination or a mouse button. Used bindings swap places. Escape cancels capture. Release a modifier on its own to bind it.</p><div class="bindings">' +
    Object.keys(defaults)
      .map(
        (k) =>
          '<button data-setkey="' +
          k +
          '"><span>' +
          safe(actions[k] || names[Number(k) - 1]) +
          '</span><b>' +
          keyHtml(k) +
          '</b></button>',
      )
      .join('') +
    '</div><p id="bindStatus"></p>'
  );
}
function assign(e) {
  if (!waiting) return;
  e.stopImmediatePropagation();
  e.preventDefault();
  const key = normal(e);
  if (e.type === 'pointerdown') swallowUntil = performance.now() + 500;
  if (e.repeat || (mods.includes(key) && e.type === 'keydown') || (!mods.includes(key) && e.type === 'keyup')) return;
  const b = config.bindings,
    id = waiting.dataset.setkey;
  if (key !== 'escape') {
    const value = chord(e),
      other = Object.keys(b).find((k) => b[k] === value);
    if (other) b[other] = b[id];
    b[id] = value;
    save();
    document.getElementById('bindStatus').textContent = other && other !== id ? 'Bindings swapped and saved.' : 'Binding saved.';
  }
  waiting.classList.remove('listening');
  waiting = null;
  held.clear();
  for (const btn of document.querySelectorAll('[data-setkey]')) btn.lastElementChild.textContent = prettyKey(btn.dataset.setkey);
}
// The page with the bindings closes, or the window loses the keys: the next key belongs to the game again.
export function cancelCapture() {
  if (!waiting) return;
  waiting.classList.remove('listening');
  waiting.lastElementChild.textContent = prettyKey(waiting.dataset.setkey);
  waiting = null;
}
// While moving, a bare Shift reaches the controls immediately. An explicit chord
// can still claim that exact press until the next simulation tick consumes it.
let pendingDash;
export function trackShiftDash(action) {
  pendingDash = action;
}
function claimShift() {
  if (!pendingDash) return;
  const queue = localSlot.actions;
  const at = queue.indexOf(pendingDash);
  if (at >= 0) queue.splice(at, 1);
  pendingDash = null;
}
export function initBindings(settings, persist) {
  config = settings;
  save = persist;
  window.addEventListener(
    'click',
    (e) => {
      if (swallowUntil > performance.now() && e.detail) {
        swallowUntil = 0;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  const delayed = new Map();
  window.addEventListener(
    'keydown',
    (e) => {
      if (waiting || e.riftAction || e.target?.tagName === 'INPUT') return;
      const k = normal(e),
        prefix = k === 'control' ? 'ctrl' : k;
      const b = config.bindings;
      if (!mods.includes(k)) {
        if (e.repeat) return;
        const explicit = e.shiftKey && Object.values(b).includes(chord(e));
        if (explicit) claimShift();
        // When Shift came first, only an unmodified movement binding completes a dash.
        if (delayed.get('shift') === 'shift' && !explicit && movement.some((id) => b[id] === k)) {
          delayed.delete('shift');
          relayPointer('shift', true);
          relayPointer('shift', false);
        }
        delayed.clear();
        return;
      }
      const plainShift = k === 'shift' && b.shift === 'shift' && !e.altKey && !e.ctrlKey && !e.metaKey;
      // Reserve the modifier over the maps even if the reveal key has been rebound.
      // Repeats and release must never generate a second dash.
      if (
        plainShift &&
        (state.moveTarget || movement.some((id) => input.keys[id])) &&
        !document.querySelector('#mapFrame:hover, #atlas:hover')
      ) {
        delayed.delete(k);
        return;
      }
      if (plainShift || Object.values(b).some((s) => s.split('+').slice(0, -1).includes(prefix))) {
        if (!e.repeat) delayed.set(k, actionKey(e));
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  window.addEventListener(
    'keyup',
    (e) => {
      const k = normal(e);
      if (e.riftAction) return;
      if (k === 'shift') pendingDash = null;
      if (!delayed.has(k)) return;
      const action = delayed.get(k);
      delayed.delete(k);
      if (!waiting && action !== 'unbound') {
        relayPointer(action, true);
        relayPointer(action, false);
      }
    },
    true,
  );
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.shiftKey && (e.target.closest?.('#mapFrame, #atlas') || Object.values(config.bindings).includes(chord(e))))
        claimShift();
      delayed.clear();
    },
    true,
  );
  window.addEventListener('blur', () => {
    delayed.clear();
    pendingDash = null;
  });
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-setkey]');
    if (!btn) return;
    cancelCapture();
    waiting = btn;
    btn.blur();
    btn.classList.add('listening');
    btn.lastElementChild.textContent = 'Press…';
  });
  for (const type of ['keydown', 'keyup', 'pointerdown']) window.addEventListener(type, assign, true);
  window.addEventListener('blur', () => {
    held.clear();
    cancelCapture();
  });
  window.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.bindings')) e.preventDefault();
  });
}
export function relayPointer(k, down) {
  const event = new KeyboardEvent(down ? 'keydown' : 'keyup', { key: k, cancelable: true, bubbles: true });
  event.riftAction = k;
  document.body.dispatchEvent(event);
}
