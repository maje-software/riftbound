// ORISON's weapon channels. The host stamps one command per weapon. The HUD and articulated model share its clock.
export const systems = [
  { key: 'saber', color: '#ff4965', sound: 'helix-blade', wind: 0.56 },
  { key: 'battery', color: '#ffae41', sound: 'helix-battery', wind: 0.79 },
  { key: 'pinion', color: '#6deaff', sound: 'helix-feather', wind: 0.68 },
  { key: 'reactor', color: '#ec76ff', sound: 'helix-overload', wind: 0.92 },
];

export const programs = [
  ['Redline', 'Guillotine', 'Scissor Fan', 'Razor Orbit', 'Memory Cut', 'Execution'],
  ['Iron Rain', 'Bunker Buster', 'Steel Press', 'Bore Driver', 'Faultline', 'Sunfall'],
  ['Sixth Wing', 'Choir of Glass', 'Thunderhead', 'Lattice', 'Featherfall', 'Splinter Halo'],
  ['World Erasure', 'Afterlife', 'Dead Sun'],
];

// Keep independent weapon channels in the same positions between volleys. Charging starts at zero, which for a
// living rail means "just armed", never "dead". Do not expose an attack before the replicated order arrives.
const labels = ['Saber', 'Battery', 'Pinion', 'Reactor'];
export function weaponReadout(e, now) {
  const active = [];
  for (const [i, rack] of systems.entries()) {
    const order = e[rack.key];
    const elapsed = order ? now - order.at : -1;
    const idle = elapsed < 0 || elapsed > rack.wind + 0.48;
    if (idle && e.phase !== 3 && e.phase !== i) continue;
    active.push({
      name: idle ? labels[i] : programs[i][order.pattern],
      share: idle ? 0 : Math.min(1, elapsed / rack.wind),
      color: rack.color,
      channel: rack.key,
      idle,
    });
  }
  return active;
}
