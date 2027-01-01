// Makes a text safe to put into HTML, between tags as well as in an attribute.
export const safe = (v) =>
  String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Replacing an unchanged text node still invalidates layout and wakes assistive technology.
export function setText(el, value) {
  const text = String(value ?? '');
  if (el.textContent !== text) el.textContent = text;
}

// Diagonal arrows are missing from some system fonts. Use the same compass in party and objective cards.
const directions = ['East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest', 'North', 'Northeast'];
const arrows = directions.map(
  (label, i) =>
    `<svg role="img" aria-label="${label}" viewBox="0 0 24 24" width="1.1em" height="1.1em" style="vertical-align:-.18em"><path fill="currentColor" transform="rotate(${45 * i} 12 12)" d="M2 9h10V4l10 8-10 8v-5H2z"/></svg>`,
);
export const compass = (dx, dy) => arrows[(Math.round((Math.atan2(dy, dx) * 4) / Math.PI) + 8) % 8];
