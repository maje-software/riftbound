// The host shares one off-thread rasterizer. Send only the visible pixels, never the full working surface.
import { rasterEastern } from './easternArms.js';

self.onmessage = async ({ data: { key, pose } }) => {
  try {
    const frame = await rasterEastern(pose, async (surface, x, y, w, h, left, top) => ({
      canvas: await createImageBitmap(surface, x, y, w, h),
      left,
      top,
    }));
    self.postMessage({ key, ...frame }, [frame.canvas]);
  } catch {
    self.postMessage({ key, failed: true });
  }
};
