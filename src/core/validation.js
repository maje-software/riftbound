// Campaign, visitor and storage records use the same item shape, including historical gear with no stats.
export const BAG_LIMIT = 10000;
export const record = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
export const nonnegative = (n) => Number.isFinite(n) && n >= 0;
export const numbers = (o) => record(o) && Object.values(o).every(Number.isFinite);
export const validItem = (o) =>
  record(o) &&
  typeof o.id === 'string' &&
  typeof o.name === 'string' &&
  (o.stats == null || numbers(o.stats)) &&
  (o.qty == null || nonnegative(o.qty));
