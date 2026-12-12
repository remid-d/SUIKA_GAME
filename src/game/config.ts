// All gameplay numbers live here so they can be tuned in one place.
// Positions and sizes are in "world units", independent of the phone's screen.
// The renderer scales the world to fit the screen.

export const WORLD = {
  width: 400,
  height: 620,
  wallThickness: 40,
  container: { left: 20, right: 380, top: 120, floor: 600 },
  dropY: 70, // where a new piece appears
  dangerY: 120, // pieces resting above this line too long = game over (milestone 5)
};

// Radius of each tier, smallest to largest (11 tiers).
// ~10% bigger than the first version, to make the jar fill up faster.
export const TIER_RADII = [14, 20, 26, 33, 41, 50, 58, 68, 79, 91, 105];
export const TIER_COUNT = TIER_RADII.length;

// Only the smallest tiers can be dropped.
export const DROPPABLE_TIERS = 5;

// Wait between two drops, so pieces can't be spammed.
export const DROP_COOLDOWN_MS = 500;

export const SCORING = {
  /** Points for creating a piece of tier t (t ≥ 1): 1, 3, 6, 10, … 55. */
  forTier: (t: number) => (t * (t + 1)) / 2,
  /** Two max-tier pieces merging make both vanish and give this bonus. */
  maxMergeBonus: 100,
  /** Merges closer together than this count as one combo chain. */
  comboWindowMs: 700,
  /** Each extra merge in a chain adds this much to the multiplier… */
  comboStep: 0.5,
  /** …up to this cap. */
  comboMaxMultiplier: 3,
};

export const GAME_OVER = {
  /** A piece is ignored this long after it appears (a fresh drop starts above the line). */
  graceMs: 1000,
  /** Game over when a piece stays above the danger line this long. */
  limitMs: 2000,
};

export const EFFECTS = {
  popMs: 180, // new piece grows in with a small overshoot
  burstMs: 600, // ring + particles + sparkles after a merge
  jellyMs: 520, // a new piece wobbles like jelly after popping in
  shakeFromTier: 6, // merges making this tier or bigger shake the screen
};

export const PHYSICS = {
  gravity: 1,
  restitution: 0.15, // bounciness
  friction: 0.1,
  frictionAir: 0.01,
  density: 0.001,
  wallFriction: 0.2,
  stepMs: 1000 / 60, // fixed physics time step
  maxStepsPerFrame: 5, // avoids a "spiral of death" after a lag spike
};

export function randomDropTier(): number {
  return Math.floor(Math.random() * DROPPABLE_TIERS);
}
