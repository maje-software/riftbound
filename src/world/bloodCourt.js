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
export const ALERT_LINE = 295; // in a room of the ascent: this far below its middle runs the line that wakes the guards
export const atCourt = (p) => pocketAt(p.x, p.y) === 'hemon';
export const ruby = (x, y) => ({ x: court.x + x, y: court.y + y });
export const bridgeEnd = ruby(0, 946);
export const throne = ruby(0, -384);
export const mirror = ruby(0, -181);
export const servants = [
  { ...ruby(-308, -85), name: 'Veyra', service: 'RESTORE VITALITY AND EMBER' },
  { ...ruby(310, -85), name: 'Corvin', service: 'RENEW ALL ABILITIES' },
  { ...ruby(185, 270), name: 'Sable', service: 'OPEN A PASSAGE TO EMBERWATCH' },
];
// A room occupies its own part of the palace pocket. Local doors, walls and both maps
// consume these dimensions, independent of whichever floor the host is viewing.
export const ascent = [
  ['The Hall of Blades', -1020, -1800, 804, 'Evade the charge. Strike when the gold wards fall.'],
  ['The Sanguine Library', 1020, -1800, 882, 'Kill the cantors. Keep moving as each rune is copied.'],
  ['The Chapel of the Pulse', 975, 2010, 770, 'Jump the golden pulses. Stay clear of the executioner.'],
].map(([name, dx, dy, width, brief], i) => {
  const { x, y } = ruby(dx, dy),
    height = 510;
  return {
    id: 'hemon',
    index: i,
    name,
    width,
    height,
    x,
    y,
    r: 1120,
    brief,
    exit: { x, y: y + 468 },
    stairs: { x, y: y - 603 },
    legend: brief + ' Climb the north stairs once the room is clear.',
    bounds: { left: x - width - 84, right: x + width + 84, top: y - 805, bottom: y + 617 },
  };
});
export const hallAt = (p) => ascent.find((room) => Math.abs(p.x - room.x) < room.width + 90 && Math.abs(p.y - room.y) < 805);
export const onDais = (p) => atCourt(p) && !hallAt(p);
export const ascentRoom = () => (crown.mode === 'ascent' ? ascent[crown.floor] : null);
export const stairOpen = (room) => ascentRoom() === room && crown.cleared;
export const audience = () => crown.mode === 'fight';
// The bridge is drawn in while the king lives, and until his crown has passed on.
export const bridgeOut = () => audience() || crown.mode === 'coronation';
export function courtWall(x, y, r = 0) {
  const hall = hallAt({ x, y });
  if (hall) {
    const dx = Math.abs(x - hall.x) + r,
      dy = y - hall.y;
    if (dx > hall.width || dy + r > hall.height) return true;
    if (dy - r < -hall.height) return !stairOpen(hall) || dx > 111 || dy - r < -649;
    return false;
  }
  x -= court.x;
  y -= court.y;
  if (Math.hypot(x, y) <= court.r - r) return false;
  return bridgeOut() || !((Math.abs(x) < 108 - r && y > 380 && y < 975 - r) || Math.hypot(x, y - 907) < 161 - r);
}
