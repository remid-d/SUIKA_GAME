// Coins: earned by playing, spent to unlock themes. Pure data + rules, no storage here
// (SettingsContext saves the balance).

import type { ThemeId } from './themes';

/** Theme prices in coins. 0 = free from the start. */
export const THEME_PRICES: Record<ThemeId, number> = {
  fruits: 0,
  space: 0,
  ocean: 150,
  animals: 300,
  sports: 500,
  gems: 800,
  monkeys: 1200,
};

/** Coins given once a day from the menu. */
export const DAILY_BONUS = 25;

export type Reward = { fromScore: number; bigPiece: number; record: number; total: number };

/**
 * Coins for a finished game:
 * - 1 coin per 40 points,
 * - 5 coins per tier above the 7th for the biggest piece made (rewards going far),
 * - 20 coins for a new best score.
 */
export function gameReward(score: number, highestTier: number, newBest: boolean): Reward {
  const fromScore = Math.floor(score / 40);
  const bigPiece = Math.max(0, highestTier - 6) * 5;
  const record = newBest && score > 0 ? 20 : 0;
  return { fromScore, bigPiece, record, total: fromScore + bigPiece + record };
}

/** Local calendar day, e.g. "2026-12-12" (the daily bonus resets at local midnight). */
export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
