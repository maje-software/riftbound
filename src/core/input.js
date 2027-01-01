// Reset live controls or the current simulation tick without importing the action handlers.
import { emit } from './events.js';
import { localSlot, state } from './state.js';

// Where the movement keys point, [0, 0] when none is held.
export function keysPoint(k = state.input.keys) {
  const on = (a, b) => (k[a] || k[b] ? 1 : 0);
  return [on('d', 'arrowright') - on('a', 'arrowleft'), on('s', 'arrowdown') - on('w', 'arrowup')];
}

// The browser may have several buttons down. Nothing survives opening a menu or changing tool.
export function releasePrimary(live) {
  live.primaryButtons?.clear();
  live.holdAttack = false;
  live.forwardAttack = false;
}
export function clearInput(slot = localSlot) {
  slot.live.keys = {};
  releasePrimary(slot.live);
}
// Simulation-side: clears this tick's input copy and the move target, and tells the client to drop its live input.
export function clearControls() {
  state.input.keys = {};
  releasePrimary(state.input);
  state.moveTarget = null;
  emit({ type: 'clearInput' });
}
