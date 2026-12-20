// Canvas, context, viewport size, camera.

export const canvas = document.getElementById('game');
const display = canvas.getContext('2d', { alpha: false });
export let ctx = display;
// Paint the landscape with extra southern overscan. The overlay and actors stay at native resolution.
let originalHeight;
export function beginGround(target, extra) {
  originalHeight = H;
  H += extra;
  ctx = target;
}
export function finishGround() {
  if (ctx === display) return;
  ctx = display;
  H = originalHeight;
}
export let W = innerWidth,
  H = innerHeight,
  DPR = 1,
  renderQuality = 1,
  zoom = 1;
export function resize() {
  // Auto paints at most about 1080p worth of pixels (more costs every frame on laptops with 125–150 % scaling).
  // High also supports 4K / Retina, with a bounded backing store.
  const budget = ultra ? 8400000 : 2100000;
  DPR = Math.min(devicePixelRatio || 1, ultra ? 2 : 1.25, Math.sqrt(budget / (innerWidth * innerHeight))) * renderQuality;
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
let ultra = false;
export function applyResolution(preset) {
  ultra = preset === 'high';
  setRenderQuality(preset === 'low' ? 0.6 : 1);
  resize();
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
