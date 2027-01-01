// Project construction markers onto the tool plane, allowing a fingertip of clearance around the HUD.
import { cam, zoom } from '../render/canvas.js';
import { naturalZ } from '../world/elevation.js';

// Targets use the tool plane. The cursor must keep hitting the same cell as it gets deeper.
export function toolScreen(x, y) {
  return [(x - cam.x) * zoom, (y - naturalZ(x, y) - cam.y) * zoom];
}
export function toolSight() {
  const blocked = [];
  for (const element of document.querySelectorAll(
    '#top,#construction,#hearthLesson,#campPlan,#buildUse,#mobile .pad,#mapFrame',
  )) {
    const b = element.getBoundingClientRect();
    if (b.width && b.height && getComputedStyle(element).visibility !== 'hidden') blocked.push(b);
  }
  return (x, y) => {
    const [u, v] = toolScreen(x, y);
    const r = 27;
    return (
      u > r &&
      u < innerWidth - r &&
      v > 68 &&
      v < innerHeight - r &&
      !blocked.some((b) => u > b.left - r && u < b.right + r && v > b.top - r && v < b.bottom + r)
    );
  };
}
