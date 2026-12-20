// debug.canvas: canvas 2D work per frame, the part of the frame cost that debug.fps cannot time (the GPU draws after our code
// returns). Counts draw calls per canvas, and the costly kinds: drawn with shadowBlur, with a filter, getImageData/putImageData,
// the pixels copied by drawImage, and the strokes that Firefox paints with the processor (render/canvas.js says which).
// While it is on, the canvas methods are wrapped (a little slower); off puts them back.
import { channel, dlog, dwarn } from './console.js';
import { stills } from '../render/canvas.js';

const DRAWS = ['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'drawImage', 'putImageData', 'getImageData'];
let originals = null,
  stats = null,
  frames = 0,
  raf = 0,
  timer = 0;

const fresh = () => Object.create(null); // canvas name -> { calls, shadow, filter, soft, pixels, readback, byKind }
function nameOf(canvas) {
  if (!canvas) return '?';
  if (canvas.id) return '#' + canvas.id;
  return `offscreen ${canvas.width}×${canvas.height}`;
}
function wrap() {
  const P = CanvasRenderingContext2D.prototype;
  originals = {};
  for (const m of DRAWS) {
    const orig = (originals[m] = P[m]);
    P[m] = function (...a) {
      const key = nameOf(this.canvas);
      const s = (stats[key] ??= { calls: 0, shadow: 0, filter: 0, soft: 0, pixels: 0, readback: 0, byKind: Object.create(null) });
      s.calls++;
      s.byKind[m] = (s.byKind[m] || 0) + 1;
      if (this.shadowBlur > 0 && this.shadowColor !== 'rgba(0, 0, 0, 0)') s.shadow++;
      if (this.filter && this.filter !== 'none') s.filter++;
      if (m === 'stroke' || m === 'strokeRect') {
        // Dashed, with a gradient or a pattern, or under a transform that is wider than it is tall: not the card's work.
        const t = this.getTransform(),
          sx = Math.hypot(t.a, t.b),
          sy = Math.hypot(t.c, t.d);
        if (typeof this.strokeStyle !== 'string' || this.getLineDash().length || Math.abs(sx - sy) > 1e-5 * Math.max(sx, sy))
          s.soft++;
      }
      if (m === 'drawImage') {
        const img = a[0],
          w = a.length >= 5 ? a[a.length === 9 ? 7 : 3] : img?.width || 0,
          h = a.length >= 5 ? a[a.length === 9 ? 8 : 4] : img?.height || 0;
        const px = Math.abs(w * h) || 0;
        s.pixels += px;
        // Which pictures cost the most: grouped by the source's size (and id, if it is a canvas on the page).
        const src = img
          ? `${img.id ? '#' + img.id + ' ' : img.src ? img.src.split('/').pop().slice(0, 24) + ' ' : ''}${img.width}×${img.height}`
          : '?';
        const t = (s.sources ??= Object.create(null));
        const e = (t[src] ??= { n: 0, px: 0 });
        e.n++;
        e.px += px;
      }
      if (m === 'getImageData' || m === 'putImageData') s.readback++;
      return orig.apply(this, a);
    };
  }
}
function unwrap() {
  if (!originals) return;
  const P = CanvasRenderingContext2D.prototype;
  for (const m in originals) P[m] = originals[m];
  originals = null;
}
function report() {
  if (!frames) return;
  const rows = Object.entries(stats)
    .map(([k, s]) => [k, s])
    .sort((a, b) => b[1].calls - a[1].calls);
  const per = (v) => (v / frames).toFixed(v / frames < 10 ? 1 : 0);
  const lines = rows.slice(0, 6).map(([k, s]) => {
    const kinds = Object.entries(s.byKind)
      .sort((a, b) => b[1] - a[1])
      .map(([m, n]) => `${m} ${per(n)}`)
      .join(', ');
    return (
      `${k}: ${per(s.calls)} draws/frame (${kinds})` +
      (s.shadow ? ` · ${per(s.shadow)} with shadowBlur` : '') +
      (s.filter ? ` · ${per(s.filter)} with filter` : '') +
      (s.soft ? ` · ${per(s.soft)} strokes Firefox paints with the processor` : '') +
      (s.pixels ? ` · drawImage ${(s.pixels / frames / 1e6).toFixed(2)} Mpx/frame` : '') +
      (s.readback ? ` · ${per(s.readback)} get/putImageData` : '') +
      (s.sources
        ? '\n      biggest copies: ' +
          Object.entries(s.sources)
            .sort((x, y) => y[1].px - x[1].px)
            .slice(0, 5)
            .map(([src, e]) => `${src} ${per(e.n)}× = ${(e.px / frames / 1e6).toFixed(2)} Mpx`)
            .join(' · ')
        : '')
    );
  });
  const heavy = rows.some(([, s]) => s.shadow / frames > 20 || s.filter / frames > 5 || s.readback / frames >= 1);
  // Firefox only (see render/canvas.js): many draws a frame straight from a still canvas mean one that never stops changing.
  if (stills.raw || stills.copies)
    lines.push(`still canvases: ${per(stills.raw)} draws/frame not from a copy, ${stills.copies} copies made`);
  stills.raw = stills.copies = 0;
  (heavy ? dwarn : dlog)('canvas', `${frames} frames\n   ` + lines.join('\n   '));
  stats = fresh();
  frames = 0;
}

// Runs once at startup, called by main.js.
export function setupCanvasDebug() {
  channel('canvas', 'Canvas draw calls per frame and the costly ones (shadowBlur, filters, image copies, pixel reads)', {
    on() {
      if (typeof CanvasRenderingContext2D === 'undefined') return;
      stats = fresh();
      frames = 0;
      wrap();
      const count = () => {
        frames++;
        raf = requestAnimationFrame(count);
      };
      raf = requestAnimationFrame(count);
      timer = setInterval(report, 1000);
    },
    off() {
      cancelAnimationFrame(raf);
      clearInterval(timer);
      unwrap();
    },
  });
}
