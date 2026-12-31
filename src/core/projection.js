// Canvas world projection. The game already applies zoom and camera translation to the world drawing context.
import {spanAt,upper,riseAt} from '../world/spans.js';
import { nearbyRims } from '../world/scarps.js';
import { contains, surfaces, surfaceAt, surfaceZ, isDeck, inTrialBounds, terrainZ, naturalZ, ledgeAt } from '../world/elevation.js';
// A render loop can reuse a point when each result is consumed before projecting the next.
export function project(x, y, z = 0, out = {}) {
  out.x = x;
  out.y = y - z;
  return out;
}
export function worldToScreen(x, y, z = 0, cam = { x: 0, y: 0 }, zoom = 1) {
  const p = project(x, y, z);
  return { x: (p.x - cam.x) * zoom, y: (p.y - cam.y) * zoom };
}
// Sample after XY interpolation, without ever writing the projected position to simulation state.
export function supportHeight(a) {
  if (!upper(a.surfaceId) && !inTrialBounds(a.x, a.y)) return terrainZ(a.x, a.y);
  return surfaceZ(surfaceAt(a.x, a.y, a.surfaceId), a.x, a.y);
}
// The input here has already been converted from CSS pixels to the camera's world plane.
// In overlapping regions the lower path remains selectable from below, even through the deck.
export function pickGround(x, y, a, ground = terrainZ) {
  if (upper(a?.surfaceId)){
    const span=spanAt(a.x,a.y);
    if(span && Math.abs(x-span.cx)<=span.len){
      let v=y+riseAt(span,x);
      for(let i=0;i<10;i++)v=y+terrainZ(x,v)+riseAt(span,x);
      if(spanAt(x,v)===span)return {x,y:v};
    }
  }
  if (!inTrialBounds(x, y, 150) || x < 66950) {
    // A fixed point inverts v = y - ground(x,y). Grades stay below .45.
    // A tower is discontinuous. Prefer its level roof when aiming from the roof.
    const crown = a && ledgeAt(a.x, a.y);
    if (crown && ledgeAt(x, y + crown.z) === crown) return { x, y: y + crown.z };
    // A scarp has a steep but monotone front. Bisection stays stable even when a fixed point would oscillate.
    if (nearbyRims(x, y) && !crown) {
      let low = y,
        high = y + 280;
      for (let i = 0; i < 18; i++) {
        const mid = (low + high) / 2;
        if (mid - ground(x, mid) < y) low = mid;
        else high = mid;
      }
      return { x, y: (low + high) / 2 };
    }
    let v = y;
    for (let i = 0; i < 10; i++) {
      const next = y + ground(x, v);
      if (Math.abs(next - v) < 0.002) return { x, y: next };
      v = next;
    }
    return { x, y: v };
  }
  for (const s of surfaces) {
    if (x < s.x || x > s.x + s.w || y < s.y - s.z || y > s.y + s.h) continue;
    if (isDeck(s.id) && !(a?.z > 0)) continue;
    let v = y + surfaceZ(s, x, y);
    if (s.axis === 'N') {
      // Invert a monotone slope, including the short vertical risers between stair treads.
      let lo = s.y,
        hi = s.y + s.h;
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2;
        if (project(x, mid, surfaceZ(s, x, mid)).y < y) lo = mid;
        else hi = mid;
      }
      v = (lo + hi) * 0.5;
    }
    if (contains(s, x, v)) return { x, y: v };
  }
  return { x, y };
}
// A builder keeps the same footprint under the cursor even while the floor drops away.
export const pickPlot = (x, y, a) => pickGround(x, y, a, naturalZ);
// Anchor an effect or destination on the same level picked by the caster's cursor.
export function supportAt(x, y, a) {
  return surfaceZ(surfaceAt(x, y, upper(a?.surfaceId)?a.surfaceId:a?.z > 0 ? 'bridge' : ''), x, y);
}
