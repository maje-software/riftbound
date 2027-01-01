// The machinery in each trial projects its own hazards across the active floor.
import { shape } from '../combat/shapes.js';
import { simRng } from '../core/seed.js';
import { helix as h, node, objective } from '../world/helix.js';

export function pressure(c, group) {
  const a = simRng() * 6.283;
  const at = objective();
  function mark(pos, kind, opts) {
    shape({
      helix: true,
      warns: true,
      x: pos.x,
      y: pos.y,
      label: c.name,
      damage: 4,
      share: 0.18,
      delay: 1.48,
      kind,
      color: c.color,
      ...opts,
    });
  }
  switch (c.deck) {
    case 0:
      mark(c, 'wave', { speed: 280, width: 44, until: 730, gaps: [a, a + Math.PI], gap: 0.51, lowPulse: true });
      break;
    case 1:
      if (c.task === 'vent') for (const s of group) mark(s.avatar, 'pool', { r: 102, lasts: 2.3 });
      else mark(at, 'pool', { r: 81, lasts: 2.3 });
      break;
    case 2:
      for (const dir of [a, a + Math.PI]) mark(c, 'beam', { a: dir, spin: 1.16, len: 735, half: 28, lasts: 2.3 });
      break;
    case 3:
      for (let j = 0; j < 4; j++)
        if (j !== h.target && !(h.locks & (1 << j))) mark(node(c, j), 'circle', { r: 172, delay: 1 + j * 0.26 });
      break;
    case 4:
      mark(c, 'blades', { a, reach: 479, count: 4, radius: 28, spin: 2.1, lasts: 3.1 });
      break;
    case 5:
      mark(at, 'donut', { r0: 144, r: 460 });
      mark(at, 'circle', { r: 134, delay: 2.34 });
      break;
    case 6:
      mark(c, 'gate', { a, span: 730, reach: 691, half: 25, gap: 117, offset: 70, drift: -133, lasts: 2.61 });
      break;
  }
}
