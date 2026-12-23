// A shipment belongs to a state, even if its army subsequently loses the crossing. Only the host awards one.
import { state } from '../core/state.js';
import { disputeState } from './disputes.js';

export const supplyDuration = 12 * 60;
export const routes = {
  isle: { name: 'Bellwake', cargo: 'Sea freight', discount: 10 },
  weir: { name: 'Glass Weir', cargo: 'Mill grain', discount: 5 },
};
export const prosperityNames = ['Ordinary trade', 'Supplied', 'Prosperous'];
const sides = ['sun', 'moon'];
const routeIds = Object.keys(routes);

export function routeSeconds(id, side) {
  return Math.max(0, (disputeState[id].supplies[side] || 0) - state.time);
}
export function prosperityLevel(side) {
  return Number(routeSeconds('isle', side) > 0) + Number(routeSeconds('weir', side) > 0);
}
// Is it worth guarding another convoy? Only when hardly anything is left of the last shipment.
export const needsShipment = (id, side) => routeSeconds(id, side) <= 120;
export function marketDiscount(side) {
  return (routeSeconds('isle', side) ? routes.isle.discount : 0) + (routeSeconds('weir', side) ? routes.weir.discount : 0);
}
export function secureRoute(id, side) {
  if (sides.includes(side) && routeIds.includes(id)) disputeState[id].supplies[side] = state.time + supplyDuration;
}
export function routeClock(id, side) {
  const left = Math.ceil(routeSeconds(id, side));
  return Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
}

// Save seconds of play, never wall time, the session clock, or the short-lived battle state.
export function saveRoutes() {
  return Object.fromEntries(routeIds.map((id) => [id, Object.fromEntries(sides.map((side) => [side, routeSeconds(id, side)]))]));
}
export function restoreRoutes(saved) {
  for (const id of routeIds) {
    for (const side of sides) {
      const left = saved?.[id]?.[side];
      disputeState[id].supplies[side] = Number.isFinite(left) && left > 0 ? state.time + Math.min(supplyDuration, left) : 0;
    }
  }
}
