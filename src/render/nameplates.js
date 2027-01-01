// Reserve space in projected world units for heroes, party names and the signs above townspeople.
export class TownLabels {
  constructor(left, top, width) {
    this.left = left;
    this.top = top;
    this.right = left + width;
    this.boxes = [];
    this.party = new Map();
  }

  protect(x, y, half, above, below) {
    this.boxes.push({ left: x - half, right: x + half, top: y - above, bottom: y + below });
  }

  // Shift a sign the smallest distance out of the way. The name and the
  // entire bobbing range of the quest mark move together. Prefer straight up.
  place(x, y, width, above, below, slide = false) {
    const half = width / 2 + 3;
    const { boxes, top, left, right } = this;
    let dx = 0,
      dy = 0;
    function raise(cx) {
      let base = y;
      for (;;) {
        const was = base;
        for (const b of boxes) {
          if (cx + half <= b.left || cx - half >= b.right || base - above >= b.bottom || base + below <= b.top) continue;
          base = b.top - below;
        }
        if (base === was) return base - y;
      }
    }
    dy = raise(x);
    if (slide && dy < -6) {
      const penalty = (shift) => Math.abs(shift) + 3 * Math.max(0, top + above - y - shift);
      let best = penalty(dy);
      for (const b of boxes) {
        if (b.bottom <= y + dy - above || b.top >= y + below) continue;
        for (const cx of [b.left - half, b.right + half]) {
          const across = cx - x;
          if (Math.abs(across) > Math.min(60, best) || cx - half < left || cx + half > right) continue;
          const up = raise(cx);
          const cost = penalty(up) + Math.abs(across) * 1.3 + 6;
          if (cost < best) {
            best = cost;
            dx = across;
            dy = up;
          }
        }
      }
    }
    this.protect(x + dx, y + dy, half, above, below);
    return { dx, dy };
  }
}
