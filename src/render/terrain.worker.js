// Off-thread terrain refinement. The player can already play on a preview of the same seeded map.
import { paintTerrain, paintCorruption } from './terrain.js';
self.onmessage = ({ data }) => {
  if (data.blood) paintCorruption(data);
  else paintTerrain(data);
  self.postMessage(data, [data.pixels.buffer]);
};
