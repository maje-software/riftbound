// Outlined words that stay as they are, such as the names over people: painted once, two pixels to a unit, then stamped.
import { ctx, stillCanvas } from './canvas.js';

const SHARP = 2,
  pictures = new Map(); // text and style -> { canvas, w, h, up }
// What was painted before the game's own letters had arrived is in others: paint it again.
document.fonts.addEventListener('loadingdone', () => pictures.clear());
// The words centred on x, their letters standing on y. style: { font, size, edge, width }; every font keeps to one edge.
export function wordPicture(text, style, fill) {
  const key = `${style.font}|${style.width}|${fill}|${text}`;
  let picture = pictures.get(key);
  if (!picture) {
    ctx.font = style.font;
    const w = Math.ceil(ctx.measureText(text).width) + 2 * style.width,
      up = Math.ceil(style.size + style.width),
      h = up + Math.ceil(style.size * 0.35 + style.width),
      canvas = stillCanvas(w * SHARP, h * SHARP),
      g = canvas.getContext('2d');
    g.scale(SHARP, SHARP);
    g.translate(w / 2, up);
    g.font = style.font;
    g.textAlign = 'center';
    g.lineJoin = 'round';
    g.lineWidth = style.width;
    g.strokeStyle = style.edge;
    g.strokeText(text, 0, 0);
    g.fillStyle = fill;
    g.fillText(text, 0, 0);
    if (pictures.size >= 300) pictures.delete(pictures.keys().next().value);
    pictures.set(key, (picture = { canvas, w, h, up }));
  }
  return picture;
}
export function word(text, x, y, style, fill) {
  const picture = wordPicture(text, style, fill);
  ctx.drawImage(picture.canvas, x - picture.w / 2, y - picture.up, picture.w, picture.h);
}
