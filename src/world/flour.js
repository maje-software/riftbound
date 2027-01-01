// Barleycross shares one rescue across the world. Only its story stage belongs in a campaign save.
const start = {
  stage: 'quiet',
  x: 0,
  y: 0,
  dx: 0,
  dy: 1,
  walking: false,
  step: 0,
  carrier: 0,
  blocked: false,
  bell: false,
  retryAt: 0,
};
export const flour = { ...start };
export const validFlourStage = (stage) => ['quiet', 'trail', 'cornered', 'return', 'home', 'bread', 'seed'].includes(stage);

export function restoreFlour(stage) {
  // Restart a chase at the tracks. A loaded world has no previous pursuers, escort or carrier.
  Object.assign(flour, start);
  if (validFlourStage(stage)) flour.stage = stage === 'cornered' || stage === 'return' ? 'trail' : stage;
}

export const mill = { x: 6112, y: 10224 };
export const supper = { x: 5635, y: 10191 };
export const nest = { x: 6730, y: 10200 };
