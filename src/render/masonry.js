// Matte stone, timber, roof tiles and mineral formations. One shared set of pre-lit surfaces for every layer.
import { models } from './masonryData.js';
const modelsByName = new Map();
export async function setupMasonry() {
  await Promise.allSettled(
    Object.keys(models).map(async (id) => {
      const image = new Image();
      image.src = globalThis.__riftArt?.['built-' + id] || './assets/built-' + id + '.webp';
      await image.decode();
      const art = { image };
      modelsByName.set(id, art);
      if (typeof createImageBitmap === 'function') {
        art.small = await createImageBitmap(image, {
          resizeWidth: Math.round(image.width * 0.48),
          resizeHeight: Math.round(image.height * 0.48),
          resizeQuality: 'high',
        });
      }
    }),
  );
}
export function structure(g, id, x, y, width, height = 0, flip = false) {
  const entry = modelsByName.get(id);
  if (!entry) return false;
  const [ax, ay, sw, sh] = models[id];
  const w = width || (height * sw) / sh,
    h = height || (width * sh) / sw;
  const bitmap = (h < 149 && entry.small) || entry.image;
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  // The foot shadow belongs to the model's base, even for an asymmetric roof.
  if (id !== 'solgate' && id !== 'archway') {
    const c = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    c.addColorStop(0, '#090714a0');
    c.addColorStop(0.6, '#100c226f');
    c.addColorStop(1, '#14112000');
    g.save();
    g.scale(w * 0.65, w * 0.16);
    g.fillStyle = c;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  g.drawImage(bitmap, -w * ax, -h * ay, w, h);
  g.restore();
  return true;
}
const roofNames = ['guild', 'wineshop', 'inn', 'bough', 'tilehall', 'inn'];
export function dwelling(g, w, h, i, roof) {
  const style = roofNames[Math.abs(roof) % 6] || 'inn';
  return structure(g, style, 0, 1, w * 1.12, Math.max(0.88 * w, Math.min(h * 1.22, w * 1.27)), !!(i % 2));
}
// Release graphics on permanent navigation. A cached page can be restored intact.
if (typeof window !== 'undefined')
  window.addEventListener('pagehide', ({ persisted }) => {
    if (persisted) return;
    for (const { small } of modelsByName.values()) small?.close();
    modelsByName.clear();
  });
