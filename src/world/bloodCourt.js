// Blackwake's inner court. The drawbridge retracts while the king lives.
import { OVERWORLD_WIDTH as W, pocketAt } from '../core/constants.js';
export const court = {
  id: 'hemon',
  name: 'The Blood Court',
  x: W + 7500,
  y: 44400,
  r: 548,
  legend: 'Claim the chalice. The edge of the dais drops into the blood river.',
  bounds: { left: W + 6590, right: W + 8410, top: 43570, bottom: 45520 },
};
export const crown = { mode: 'empty', marks: [], phase: 0, text: '', clock: 0, elapsed: 0 };
export const atCourt = (p) => pocketAt(p.x, p.y) === 'hemon';
export const ruby = (x, y) => ({ x: court.x + x, y: court.y + y });
export const bridgeEnd = ruby(0, 946);
export const throne = ruby(0, -384);
export const servants = [
  { ...ruby(-308, -85), name: 'Veyra', service: 'RESTORE VITALITY AND EMBER' },
  { ...ruby(310, -85), name: 'Corvin', service: 'RENEW ALL ABILITIES' },
  { ...ruby(185, 270), name: 'Sable', service: 'OPEN A PASSAGE TO EMBERWATCH' },
];
export const audience = () => crown.mode === 'fight';
export function courtWall(x, y, r = 0) {
  x -= court.x;
  y -= court.y;
  if (Math.hypot(x, y) <= court.r - r) return false;
  return audience() || !((Math.abs(x) < 108 - r && y > 380 && y < 975 - r) || Math.hypot(x, y - 907) < 161 - r);
}
