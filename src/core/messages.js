// Shared snapshot and item quote normalization. Call plain on a copy when the source must stay unchanged.

// Deep copy with numbers rounded to 2 decimals (non-finite -> null), so tiny float noise doesn't count as a
// change and messages stay short.
export function compact(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 100) / 100 : null;
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(compact);
  const o = {};
  for (const k in v) {
    const x = v[k];
    if (typeof x !== 'function' && x !== undefined) o[k] = compact(x);
  }
  return o;
}

// Everything that other machines send passes here before the game reads it. Names, titles and colours can end up in the markup
// of the page: the characters that could open a tag or end an attribute become look-alikes.
export function plain(v) {
  if (typeof v === 'string') return /[<"]/.test(v) ? v.replaceAll('<', '‹').replaceAll('"', '”') : v;
  if (v === null || typeof v !== 'object') return v;
  for (const k of Object.keys(v)) {
    if (!Array.isArray(v) && /[<"]|^__proto__$/.test(k)) delete v[k];
    else if (typeof v[k] === 'string' || typeof v[k] === 'object') v[k] = plain(v[k]);
  }
  return v;
}
