// Dedicated portrait surface. The main thread owns the clock, movement and hit detection.
import { drawRelic } from './src/render/relic.js';
let canvas,
  brush,
  detail = 4,
  budget = 0,
  count = 0;
self.onmessage = ({ data }) => {
  const { kind, pose } = data;
  const now = performance.now(),
    left = kind === 'null' ? 85 : 68,
    top = 116,
    w = left + 136,
    h = 156;
  const k = (pose.detail = detail);
  if (!canvas || canvas.width !== w * k) {
    canvas = new OffscreenCanvas(w * k, h * k);
    brush = canvas.getContext('2d');
  }
  brush.setTransform(k, 0, 0, k, left * k, top * k);
  const anchors = drawRelic(brush, kind, pose);
  const frame = canvas.transferToImageBitmap();
  self.postMessage({ left, top, w, h, frame, anchors }, [frame]);
  const cost = performance.now() - now;
  if (++count > 8) budget += cost;
  if (count === 30) {
    const avg = budget / 22;
    if (avg > 32 && detail > 3) detail--;
    else if (avg < 14 && detail < 5) detail++;
    count = budget = 0;
  }
};
