// Reuse a static painting at its exact screen transform while the camera rests.
import { stillCanvas } from './canvas.js';

// One RGBA surface per cache, at most 10 MiB each. Keep the original draw for
// large displays and for changing opacity, where an extra blend can round colours.
export function viewCache() {
  let surface, source, matrix, ready = false;
  return (g, key, paint) => {
    const { width, height } = g.canvas;
    if (
      width * height > 2621440 ||
      g.globalAlpha !== 1 ||
      g.globalCompositeOperation !== 'source-over' ||
      !g.imageSmoothingEnabled
    ) return paint(g);

    // Even a fractional pan or a camera shake must redraw from the original.
    // Wait for a repeated view before spending anything on a new surface.
    const m = g.getTransform();
    if (
      source !== key || !matrix ||
      matrix.a !== m.a || matrix.b !== m.b || matrix.c !== m.c ||
      matrix.d !== m.d || matrix.e !== m.e || matrix.f !== m.f
    ) {
      source = key;
      matrix = m;
      ready = false;
      return paint(g);
    }
    if (!ready || surface.width !== width || surface.height !== height) {
      ready = false;
      surface ??= stillCanvas(width, height);
      if (surface.width !== width) surface.width = width;
      if (surface.height !== height) surface.height = height;
      const out = surface.getContext('2d');
      out.resetTransform();
      out.clearRect(0, 0, width, height);
      out.setTransform(m);
      paint(out);
      ready = true;
    }
    g.save();
    g.resetTransform();
    g.drawImage(surface, 0, 0);
    g.restore();
  };
}

// Both are large, mutually distant pictures. A view with both just draws them directly.
export const backdrop = viewCache();
