// Lit character rigs are the campaign default. The comparison switch keeps the original canvas path accessible.
export let trialEnabled = true;
const models = new Set(['warrior', 'ranger', 'necromancer', 'hemomancer', 'mage', 'shadowstalker']);
export const hasTrialModel = (id) => models.has(id);
export const trialHero = (id) => trialEnabled && hasTrialModel(id);
export function toggleTrial() {
  trialEnabled = !trialEnabled;
  return trialEnabled;
}
