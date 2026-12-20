// Rasterise one evolving pose into a reusable depth buffer. Transfer only its tight visible rectangle.
import { sculpt } from './sovereignMesh.js';
self.onmessage = async ({ data: p }) => {
  try {
    const { bitmap, left, top } = await sculpt(p, async (surface, x, y, w, h, left, top) => ({
      bitmap: await createImageBitmap(surface, x, y, w, h),
      left,
      top,
    }));
    self.postMessage({ bitmap, left, top }, [bitmap]);
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
