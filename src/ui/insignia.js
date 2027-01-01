// Tiny enamel stamps identify where a piece came from. The armour art remains visible below the stamp.
import { cuts } from '../render/sourceMarks.js';
export const insignia = ({ mark, color }) =>
  `<svg class="originSeal" viewBox="-4 -4 32 32" aria-hidden="true" style="color:${color}"><circle cx="12" cy="12" r="15" fill="#0a1222" stroke="currentColor" stroke-width="1.5"/><path d="${cuts[mark]}" fill="currentColor" fill-rule="evenodd"/></svg>`;
