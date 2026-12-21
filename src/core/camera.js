// Where the camera stands for a player, and moving it there.
import { court, audience, hallAt } from '../world/bloodCourt.js';
import { titan } from '../encounters/titan.js';
import { palaces } from '../world/palaces.js';
import { courtSide } from '../world/states.js';
import { keepWeight } from '../world/citadel.js';
import {liftOf} from '../world/air.js';
import {upper} from '../world/spans.js';
import { focus } from './scout.js';
import { world, pocketAt, MAW_GATE } from './constants.js';
import { clamp, terrainSmooth } from './math.js';
import { player } from './state.js';
import { cameraRight } from '../encounters/dungeon.js';
import { H, W, cam } from '../render/canvas.js';
import { layerTop } from '../world/layers.js';

// Leave room for Orun’s raised arms on short windows. Ease out before the hero leaves the fight.
export function titanWeight(p) {
  if (p !== player || (titan.mode !== 'hunt' && titan.mode !== 'roam')) return 0;
  return 1 - terrainSmooth(220, 520, Math.hypot(p.x - titan.x, p.y - titan.y));
}
export function cameraFor(p) {
  const top = layerTop(p.y);
  // The top-down camera follows physical ground coordinates. Only on very short viewports,
  // leave enough headroom to see a rider on a ledge. The scout camera has no altitude.
  const lift=liftOf(p);
  const headroom = Math.max(0, (p.z||0) + lift + 103 - H / 2, .56 * lift, upper(p.surfaceId) ? (p.z||0)*.58 : 0);
  // Leave room for the bosses' silhouettes and overhead warnings without changing the map scout's centre.
  const realm = p===player && pocketAt(p.x,p.y);
  if(realm==='hemon'&&audience()){
    const rx=Math.max(0,court.r+94-W/2),ry=Math.max(0,court.r+116-H/2);
    return {x:court.x+clamp(p.x-court.x,-rx,rx)-W/2,y:court.y+clamp(p.y-court.y,-ry,ry)-H/2};
  }
  const hall=realm==='hemon'?hallAt(p):palaces[courtSide(pocketAt(p.x,p.y))];
  if(hall){
    const rx=Math.max(0,hall.width+322-W/2),ry=Math.max(0,hall.height+398-H/2);
    return {x:clamp(p.x,hall.x-rx,hall.x+rx)-W/2,y:clamp(p.y-70,hall.y-ry,hall.y+ry)-H/2};
  }
  const framing=realm&&realm!=='tide'?Math.min(H*.15,(p.z||0)+86):0;
  // Raise the view smoothly on the Maw plateau so the spires and labels clear the HUD at the door.
  const approach = p === player && Math.abs(p.x - MAW_GATE.x) < 900
    ? 1 - terrainSmooth(240, 900, Math.hypot(p.x - MAW_GATE.x, p.y - MAW_GATE.y))
    : 0;
  const hold = p === player ? keepWeight(p) * Math.min(H * 0.26, (p.z||0) + 154) : 0;
  const liftForTitan = titanWeight(p) * clamp(p.y - titan.y + titan.z + 275 - H * 0.38, 0, H * 0.17 + (p.z || 0));
  const gate = approach * Math.min(H * 0.34, (p.z || 0) + H * 0.054);
  return {
    x: clamp(p.x - W / 2, 0, Math.max(0, cameraRight() - W)),
    y: clamp(p.y - H / 2 - Math.max(headroom, framing, gate, hold, liftForTitan), top, top + Math.max(0, world.h - H)),
  };
}
export function followPlayer() {
  const a = focus();
  Object.assign(cam, cameraFor(a ? { x: a.x, y: a.y + layerTop(player.y) } : player));
}
