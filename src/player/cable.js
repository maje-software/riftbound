// A single host-timed crossing, with the same eased path on the passenger’s client and on the host.
import { state, player } from '../core/state.js';
import { gameSfx, toast } from '../core/events.js';
import { NET } from '../core/session.js';
import { kestrel, liftPosition, LIFT_TIME, landing, tower } from '../world/kestrel.js';
import { footing } from '../world/bellSite.js';
import { setSupport } from '../world/elevation.js';
import { teleportTo } from './teleport.js';

export const movingCable = () => kestrel.depart >= 0 && state.time - kestrel.depart < LIFT_TIME;

export function rideCable(south) {
  if (movingCable()) return toast('THE CAGE IS CROSSING');
  if (!footing(south ? landing : tower)) return toast('CLEAR THE FAR LANDING FIRST');
  kestrel.depart = state.time;
  kestrel.south = south;
  const start = south ? tower : landing;
  teleportTo(start.x, start.y);
  player.cable = true;
  player.walkBlend = 0;
  gameSfx('cableRide');
}

export function carryRider() {
  const { x, y, rise } = liftPosition(state.time);
  player.x = x;
  player.y = y;
  player.cableRise = rise;
  setSupport(player);
  // The guest waits at the destination until the host confirms the arrival via tp.
  if (movingCable() || NET.role === 'guest') return;
  const at = footing(kestrel.south ? landing : tower) || (kestrel.south ? tower : landing);
  teleportTo(at.x, at.y);
  gameSfx('cableLatch');
}
