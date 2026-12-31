// Makes a text safe to put into HTML, between tags as well as in an attribute.
export const safe = (v) =>
  String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Replacing an unchanged text node still invalidates layout and wakes assistive technology.
export function setText(el, value) {
  const text = String(value ?? '');
  if (el.textContent !== text) el.textContent = text;
}
