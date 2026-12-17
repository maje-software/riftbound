// Canvas, context, viewport size, camera.

export const canvas = document.getElementById('game'),
  ctx = canvas.getContext('2d', { alpha: false });
export let W = innerWidth,
  H = innerHeight,
  DPR = 1,
  renderQuality = 1,
  zoom = 1;
export function resize() {
  DPR = Math.min(devicePixelRatio || 1, 1, Math.sqrt(1050000 / (innerWidth * innerHeight))) * renderQuality;
  canvas.width = Math.max(1, Math.round(innerWidth * DPR));
  canvas.height = Math.max(1, Math.round(innerHeight * DPR));
  canvas.style.width = innerWidth + 'px';
  canvas.style.height = innerHeight + 'px';
  setZoom(zoom);
}
// W and H are how much of the world is visible: more than the screen when zoomed out (flying high).
export function setZoom(z) {
  zoom = z;
  W = innerWidth / z;
  H = innerHeight / z;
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
