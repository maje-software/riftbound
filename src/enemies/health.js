// Scale low-health enemies once at creation, before any regional level adjustment.
export const fieldHealth = (base) => (base <= 100 ? Math.round(base * 2.5) : base);
