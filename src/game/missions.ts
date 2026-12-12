// Missions: daily ones (3 per day, picked from a pool) and one-time achievements.
// Pure data + rules; progress is stored by SettingsContext.

import type { Theme } from './themes';

/** Counters a mission can look at. Kept for the whole life of the app and for the current day. */
export type Stats = {
  games: number;
  merges: number;
  bestScore: number;
  /** Highest tier index created (0 = smallest). */
  bestTier: number;
  bestCombo: number;
};

export const EMPTY_STATS: Stats = { games: 0, merges: 0, bestScore: 0, bestTier: -1, bestCombo: 0 };

export type Mission = {
  id: string;
  /** Text shown to the player; may use the current theme's piece names. */
  title: (theme: Theme) => string;
  reward: number;
  metric: keyof Stats;
  /** Value to reach. For bestTier it's a tier index, shown as done/not done. */
  target: number;
};

const tierTitle = (tier: number) => (theme: Theme) => `Make a ${theme.tiers[tier].name}`;

/** Pool of daily missions. Three are picked each day, each on a different counter. */
const DAILY_POOL: Mission[] = [
  { id: 'd-games3', title: () => 'Play 3 games', reward: 30, metric: 'games', target: 3 },
  { id: 'd-games5', title: () => 'Play 5 games', reward: 50, metric: 'games', target: 5 },
  { id: 'd-merges40', title: () => 'Make 40 merges', reward: 30, metric: 'merges', target: 40 },
  { id: 'd-merges100', title: () => 'Make 100 merges', reward: 60, metric: 'merges', target: 100 },
  { id: 'd-score1500', title: () => 'Score 1,500 in one game', reward: 40, metric: 'bestScore', target: 1500 },
  { id: 'd-score2500', title: () => 'Score 2,500 in one game', reward: 70, metric: 'bestScore', target: 2500 },
  { id: 'd-tier7', title: tierTitle(7), reward: 40, metric: 'bestTier', target: 7 },
  { id: 'd-tier8', title: tierTitle(8), reward: 70, metric: 'bestTier', target: 8 },
  { id: 'd-combo6', title: () => 'Make a ×6 combo', reward: 40, metric: 'bestCombo', target: 6 },
  { id: 'd-combo10', title: () => 'Make a ×10 combo', reward: 70, metric: 'bestCombo', target: 10 },
];

/** One-time goals over the whole life of the app. */
export const ACHIEVEMENTS: Mission[] = [
  { id: 'a-games10', title: () => 'Play 10 games', reward: 50, metric: 'games', target: 10 },
  { id: 'a-games50', title: () => 'Play 50 games', reward: 150, metric: 'games', target: 50 },
  { id: 'a-merges500', title: () => 'Make 500 merges', reward: 100, metric: 'merges', target: 500 },
  { id: 'a-merges2000', title: () => 'Make 2,000 merges', reward: 250, metric: 'merges', target: 2000 },
  { id: 'a-score3000', title: () => 'Score 3,000 in one game', reward: 150, metric: 'bestScore', target: 3000 },
  { id: 'a-score5000', title: () => 'Score 5,000 in one game', reward: 300, metric: 'bestScore', target: 5000 },
  { id: 'a-tier9', title: tierTitle(9), reward: 150, metric: 'bestTier', target: 9 },
  { id: 'a-tier10', title: (t) => `Make the biggest piece: ${t.tiers[10].name}`, reward: 300, metric: 'bestTier', target: 10 },
  { id: 'a-combo15', title: () => 'Make a ×15 combo', reward: 150, metric: 'bestCombo', target: 15 },
];

/** Same three missions all day long, different ones the next day. */
export function dailyMissions(day: string): Mission[] {
  let h = 0;
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0;
  h ||= 1;
  const picked: Mission[] = [];
  const used = new Set<keyof Stats>();
  for (let i = 0; picked.length < 3 && i < DAILY_POOL.length * 4; i++) {
    // xorshift: well mixed even for dates that differ by one character
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    h >>>= 0;
    const m = DAILY_POOL[h % DAILY_POOL.length];
    if (!used.has(m.metric)) {
      used.add(m.metric);
      picked.push(m);
    }
  }
  return picked;
}

/** Progress toward a mission, from 0 to 1. */
export function missionProgress(m: Mission, stats: Stats): { value: number; ratio: number; done: boolean } {
  if (m.metric === 'bestTier') {
    const done = stats.bestTier >= m.target;
    return { value: done ? 1 : 0, ratio: done ? 1 : 0, done };
  }
  const value = Math.min(stats[m.metric], m.target);
  return { value, ratio: value / m.target, done: value >= m.target };
}

/** Stats after one more created piece / merge / finished game. */
export function addMerge(s: Stats, tier: number, combo: number): Stats {
  return {
    ...s,
    merges: s.merges + 1,
    bestTier: Math.max(s.bestTier, tier),
    bestCombo: Math.max(s.bestCombo, combo),
  };
}
export function addPiece(s: Stats, tier: number): Stats {
  return tier > s.bestTier ? { ...s, bestTier: tier } : s;
}
export function addGame(s: Stats, score: number): Stats {
  return { ...s, games: s.games + 1, bestScore: Math.max(s.bestScore, score) };
}
