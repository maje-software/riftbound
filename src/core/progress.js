// Fresh per-player progress for new slots and old saves. No world or runtime dependencies.
export function newProgress() {
  return {
    discoveries: [],
    visited: ['forest'],
    waypoints: ['home'],
    events: { spore: 0, glass: 0, cinder: 0 },
    chests: 0,
    claimed: [],
    bosses: [],
    orisonHeard: false,
    helixStep: 0,
    helixDistrict: false,
    voidWins: 0,
    arenaBest: 0,
  };
}
