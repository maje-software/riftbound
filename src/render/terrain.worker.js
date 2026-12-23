// A band of the ground, or the blood world, painted off the main thread (render/ground.js).
import { paintTerrain, paintCorruption } from './terrain.js';
self.onmessage = ({ data }) => {
  if (data.blood) paintCorruption(data);
  else paintTerrain(data);
  self.postMessage(data, [data.pixels.buffer]);
};
