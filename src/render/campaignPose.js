// One lighting and pose pass for any hero, on a worker tile or a cached portrait.
import { drawAdept } from './adepts.js';
import { drawFighter } from './forgeArt.js';
import { drawRelic } from './relic.js';
import { cantorFrame } from './cantorFrame.js';

export function paintPose(g, p) {
  const kind = p.hero.classId;
  if (kind === 'necromancer') return drawRelic(g, kind, p);
  if (kind === 'warrior' || kind === 'ranger') return drawFighter(g, kind, p);
  return drawAdept(g, kind, p);
}

export function paintTile(target, p) {
  const g = target.getContext('2d');
  // Never promote a pose to portrait detail because of the previous tile's transform.
  g.resetTransform();
  let rect;
  p.capture = (...args) => {
    rect = cantorFrame(target, p, ...args);
  };
  const points = paintPose(g, p);
  if (!rect) throw Error('Incomplete hero pose');
  return { ...rect, points: points?.palm ? { palm: points.palm } : null };
}
