// Bake both map layers without any world-sized pixel transfers back to the game thread.
import { paintCorruption } from './terrain.js';
import { bakeMap } from './riverbed.js';
self.onmessage = ({ data }) => {
  try {
    const { width, height, seed, step, scenery } = data;
    const c = new OffscreenCanvas(width, height);
    bakeMap(c, step, seed, scenery);
    scenery?.shadowSprite.close();
    const g = c.getContext('2d');
    const im = g.getImageData(0, 0, width, height);
    const normal = c.transferToImageBitmap();
    paintCorruption({ width, height, pixels: im.data, seed, step });
    g.putImageData(im, 0, 0);
    const red = c.transferToImageBitmap();
    self.postMessage({ layers: [normal, red] }, [normal, red]);
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
