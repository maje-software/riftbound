// Project the visor and nape around the same shell so horns stay attached to the turning head.
import { paintRelic } from './relicArt.js';

function panel(g, v, plate, width, x) {
  if (width < 0.015) return;
  g.save();
  g.translate(x, 0);
  // Tuck the last sliver into the shell instead of leaving a full-height line at its edge.
  g.scale(width, Math.min(1, width * 5));
  paintRelic(g, plate, v.t, v.rig.focus);
  g.restore();
}

export function enclosed(g, b, v, piece) {
  const { design } = piece;
  const { depth, side } = v;
  if (side < 0.003) {
    const back = depth < 0;
    paintRelic(g, back ? design.rear : design, v.t, v.rig.focus);
    if (piece.socket) b.jewel(0, back ? 4 : -10, 2.7, piece.gem);
    return;
  }
  // Never slice a crest or scale the whole drawing into a profile. The silhouette
  // stays broad while the guard rolls off the cheek and the nape comes into view.
  const center = -2 * side;
  const scale = 1 - 0.13 * side;
  g.save();
  g.translate(center, 0);
  g.scale(scale, 1);
  paintRelic(g, design.casing || design.rear, v.t);
  g.restore();
  const forward = Math.min(1, Math.max(0, (depth + 0.65) / 1.3));
  const width = forward * forward * (3 - 2 * forward);
  // As a panel turns out of sight it must stay inside the moving shell. The muzzle sits on a narrower mask.
  const edge = (design.neck ? 16 : 11) * scale;
  const nape = (center - edge) * width - side * (1 - width);
  const brow = (center + edge) * (1 - width) + 2 * side * width;
  if (design.neck) panel(g, v, design.neck, 1 - width, nape);
  panel(g, v, design.visor, width, brow);
  // One socket rides the shell, even on masks without a neck plate. Arc above the eyes in profile.
  if (piece.socket) b.jewel(nape + (brow - nape) * width, 4 - 14 * width * (2 - width), 2.7, piece.gem);
}

// The irregular edge of a lock of hair, travelling from behind the ear to the far temple.
export function templeClip(g, temple, side) {
  const edge = temple * 37 - 19;
  g.beginPath();
  g.moveTo(-32, -29);
  g.lineTo(edge - side * 11, -29);
  g.lineTo(edge - side * 8, -15);
  g.lineTo(edge - side * 4, -12);
  g.lineTo(edge - side * 7, -12);
  g.lineTo(edge + 2, -8);
  g.lineTo(edge, -3);
  g.lineTo(edge + 1, 4);
  g.lineTo(edge - 2, 2);
  g.lineTo(edge + 1, 19);
  g.lineTo(-32, 19);
  g.clip();
}
