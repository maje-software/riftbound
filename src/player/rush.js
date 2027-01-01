// Ember Rush rewards three consecutive enemy kills with one empowered secondary skill.
import { learned } from './training.js';
import { player, state } from '../core/state.js';
import { gameSfx } from '../core/events.js';

export const rushWindow = 6;
export const rushReady = (i) => i > 0 && i < 5 && player.rushUntil > state.time && learned(i);
export function claimEmber(enemy) {
  const now = state.time;
  if (
    player.hp <= 0 ||
    player.voyage ||
    state.dead ||
    state.downed ||
    enemy.friend ||
    enemy.practice ||
    enemy.kind === 'resident' ||
    player.rushUntil > now
  )
    return;
  player.embers = player.chainUntil > now ? player.embers + 1 : 1;
  player.chainUntil = now + rushWindow;
  if (player.embers === 3) {
    player.embers = 0;
    player.chainUntil = 0;
    player.rushUntil = now + rushWindow;
    gameSfx('rush-awake');
  }
}
export function spendRush() {
  player.rushUntil = 0;
  player.rushSpent = state.time;
  gameSfx('rush-spent');
}
