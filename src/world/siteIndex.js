// Stable draw order for stationary sites. Build after placement, never while generating the map.
const CELL = 512;
const cell = (n) => Math.floor(n / CELL);
const ascending = (a, b) => a - b;

// Sites keep their coordinates through destruction, regrowth and chest openings.
// Appending or retiring sites rebuilds the index. Moving actors must not use it.
export function indexSites(sites) {
  const columns = new Map();
  let size = -1;
  function build() {
    columns.clear();
    size = sites.length;
    for (let i = 0; i < size; i++) {
      const x = cell(sites[i].x), y = cell(sites[i].y);
      if (!columns.has(x)) columns.set(x, new Map());
      const column = columns.get(x);
      if (!column.has(y)) column.set(y, []);
      column.get(y).push(i);
    }
  }
  return (left, top, right, bottom) => {
    if (sites.length !== size) build();
    const indices = [];
    for (let x = cell(left); x <= cell(right); x++) {
      const column = columns.get(x);
      if (!column) continue;
      for (let y = cell(top); y <= cell(bottom); y++) {
        const bucket = column.get(y);
        if (bucket) for (const i of bucket) indices.push(i);
      }
    }
    // A chest on a cell boundary must never change layers when the camera pans.
    return indices.sort(ascending).map((i) => sites[i]);
  };
}
