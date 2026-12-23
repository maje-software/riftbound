// Emitters: how game logic asks for toasts, sounds, particles, shake and UI refreshes.
import { curSlot } from './state.js';
import { blood } from '../encounters/blood.js';
import { refreshAppearance } from '../player/origins.js';

// Muted while a guest runs its copy of the simulation: the host's events are the ones that count (net/guest.js).
export let emitMuted = false;
export const simEvents = [];
export function emit(e) {
  if (emitMuted) return;
  if (curSlot && e.pid === undefined) e.pid = curSlot.id;
  simEvents.push(e);
}
export function setShake(v) {
  emit({ type: 'shake', v, mode: 'set' });
}
export function shakeAtLeast(v) {
  emit({ type: 'shake', v, mode: 'atLeast' });
}
export function uiChanged(what) {
  if (what === 'gear' && curSlot) refreshAppearance();
  emit({ type: 'ui', what });
}
export function addDamageNumber(n) {
  emit({ type: 'damageNumber', n });
}
export function toast(text) {
  emit({ type: 'toast', text });
}
export function burst(x, y, color, n = 8) {
  emit({ type: 'burst', x, y, color, n });
}
export function bloodVoice(n) {
  const lines = [
    'VRAKTHÛR... ZHÂL MORVEK.',
    'KRAZH VEL... NARÛM AKH.',
    'THRÂK ZHUR... VEKH AMATHIS.',
    'DRAKHÛM... VOR ZHAL KETH.',
    'MORVAK... KHAL ZHÛR NATH.',
  ];
  blood.voice = lines[n];
  blood.voiceTime = 3.5;
  playBloodVoice(n);
}
export function bloodScreech() {
  emit({ type: 'sfx', name: 'bloodScreech' });
}
export function spawnBloodArc(x1, y1, x2, y2, power = 1) {
  emit({ type: 'bloodArc', fx: { x1, y1, x2, y2, life: 0.22, max: 0.22, power } });
}
export function playBloodVoice(i) {
  emit({ type: 'voice', i });
}
// A boss speaks: the words on screen and, with clip, the recorded line (audio/bossVoices.js).
export function bossSay(who, text, clip) {
  emit({ type: 'speech', who, text, clip });
}
export function gameSfx(name) {
  emit({ type: 'sfx', name });
}
export function setEmitMuted(v) {
  return (emitMuted = v);
}
