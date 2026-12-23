// Numbers that tell creatures apart: for the network, and for blows and warnings that must know whom they belong to.
let next = 1;
export const eidOf = (e) => (e.eid ??= next++);
