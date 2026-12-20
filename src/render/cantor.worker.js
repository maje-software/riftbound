// The renderer owns one reusable tile. Images transfer back to their requesting actor individually.
import { paintTile } from './campaignPose.js';
const target = new OffscreenCanvas(1, 1);
self.onmessage = ({ data }) => {
  const tick = performance.now();
  const frame = paintTile(target, data);
  const bitmap = target.transferToImageBitmap();
  self.postMessage({ ...frame, bitmap, cost: performance.now() - tick }, [bitmap]);
};
