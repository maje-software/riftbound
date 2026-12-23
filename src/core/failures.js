// Reports what went wrong inside the tick once, not sixty times a second. The caller goes on without the part that failed.
const told = new Set();
export function report(where, error) {
  const what = where + ': ' + (error?.stack || error);
  if (told.has(what)) return;
  if (told.size < 200) told.add(what);
  console.error(`Riftbound · ${where} failed`, error);
}
