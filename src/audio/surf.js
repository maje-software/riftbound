// Wave sets follow the coastline. Ice, spectral hulls, volcanic steam and the western tide have different overtones.
import { shoal } from '../world/continent.js';
import { coast, inlandDistance } from '../world/tide.js';
import { regionAt } from '../world/regions.js';
import { world, pocketAt, OVERWORLD_WIDTH } from '../core/constants.js';
export function breakers(audio, p, tone, noise) {
  const now = audio.ac.currentTime;
  if (audio.nextSurf > now) return;
  audio.nextSurf = now + 0.34;
  const { x, y } = p,
    west = pocketAt(x, y) === 'tide';
  if (y < 0 || y > world.h || (!west && x > OVERWORLD_WIDTH)) return;
  const beach = west ? coast(x, y) : null,
    d = west ? (beach ? inlandDistance(beach, x, y) : 5) : shoal(x, y);
  if (d > 570 || d < -680) return;
  const id = west ? 'west' : regionAt(x, y).id,
    k = Math.max(0, 1 - Math.abs(d) / 680);
  audio.nextSurf = now + 3 + Math.cos(now * 0.71) * 0.67;
  noise(2.5, k * 0.056, 490, 0, 'ambience');
  noise(1.46, k * 0.024, 1800, 0.73, 'ambience');
  if (id === 'pale' || id === 'abyss') {
    tone(985, 307, k * 0.7 + 0.21, 0.016 * k, 'sine', 'ambience', 0.45);
    noise(0.16, k * 0.04, 3180, 0.52, 'ambience');
  } else if (id === 'shadow' || id === 'march') tone(111, 58, 2.4, k * 0.038, 'triangle', 'ambience', 0.22);
  else if (id === 'cinder' || id === 'ashfall') noise(1.1, k * 0.052, 4100, 0.4, 'ambience');
  else if (id === 'spore')
    for (let j = 0; j < 3; j++) tone(331 + j * 100, 392 + j * 110, 0.23, k * 0.019, 'sine', 'ambience', 0.4 * j);
  else if (west) tone(276, 274, 1.2, k * 0.019, 'sine', 'ambience', 1.21);
}
