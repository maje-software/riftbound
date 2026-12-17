// Canvas, context, viewport size, camera.

export const canvas = document.getElementById('game'),
  ctx = canvas.getContext('2d', { alpha: false });
export let W = innerWidth,
  H = innerHeight,
  DPR = 1,
  renderQuality = 1;
export function resize() {
  W = innerWidth;
  H = innerHeight;
  DPR = Math.min(devicePixelRatio || 1, 1, Math.sqrt(1050000 / (W * H))) * renderQuality;
  canvas.width = Math.max(1, Math.round(W * DPR));
  canvas.height = Math.max(1, Math.round(H * DPR));
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'low';
}
function screen(p) {
  return { x: p.x - cam.x, y: p.y - cam.y };
}
export let cam = { x: 0, y: 0 };
export function setRenderQuality(v) {
  return (renderQuality = v);
}

// Runs once at startup, called by main.js.
export function setupCanvas() {
  addEventListener('resize', resize);
  resize();
}
