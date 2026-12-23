// The signs that every chart shares: dots, letters, diamonds, camps and arrows, sized in pixels.
export const dot = (g, x, y, r, color) => {
  g.fillStyle = color;
  g.strokeStyle = '#0a0c12';
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(x, y, r, 0, 6.283);
  g.fill();
  g.stroke();
};
export function sign(g, x, y, text, color, size = 15) {
  g.font = `900 ${size}px Georgia`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = text.length > 1 ? 3 : 4;
  g.strokeStyle = '#15111cf5';
  g.strokeText(text, x, y);
  g.fillStyle = color;
  g.fillText(text, x, y);
}
export function diamond(g, x, y, r, color) {
  g.fillStyle = color;
  g.strokeStyle = '#0a0c12';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(x, y - r);
  g.lineTo(x + r, y);
  g.lineTo(x, y + r);
  g.lineTo(x - r, y);
  g.closePath();
  g.fill();
  g.stroke();
}
// A tent or a crenellated keep above the defenders. No loot information.
export function campSign(g, x, y, fort, small) {
  g.save();
  g.translate(x, y);
  if (small) g.scale(0.76, 0.76);
  g.lineJoin = 'round';
  g.lineWidth = 2;
  g.strokeStyle = '#23121b';
  g.fillStyle = fort ? '#ff9775' : '#f3bc73';
  g.beginPath();
  const shape = fort
    ? [
        [-7, -6],
        [-4, -6],
        [-4, -3],
        [-1.5, -3],
        [-1.5, -6],
        [1.5, -6],
        [1.5, -3],
        [4, -3],
        [4, -6],
        [7, -6],
        [6, 6],
        [-6, 6],
      ]
    : [
        [0, -6],
        [8, 5],
        [-8, 5],
      ];
  for (const [u, v] of shape) g.lineTo(u, v);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = g.strokeStyle;
  g.beginPath();
  g.moveTo(-2.5, 6);
  if (fort) g.arc(0, 2, 2.5, Math.PI, 2 * Math.PI);
  else g.lineTo(0, -1);
  g.lineTo(2.5, 6);
  g.fill();
  g.restore();
}
export function arrow(g, x, y, a, color, r = 7) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = color;
  g.strokeStyle = '#0a0c12';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(r * 1.35, 0);
  g.lineTo(-r, r * 0.85);
  g.lineTo(-r * 0.45, 0);
  g.lineTo(-r, -r * 0.85);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}
