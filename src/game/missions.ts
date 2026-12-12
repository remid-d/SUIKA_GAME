// Missions: daily ones (3 per day, picked from a pool) and one-time achievements.
// Pure data + rules; progress is stored by SettingsContext.

import type { Theme } from './themes';

const TOP_TIER = 10;

/** Counters a mission can look at. Kept for the whole life of the app and for the current day. */
export type Stats = {
  games: number;
  merges: number;
  bestScore: number;
  /** Highest tier index created (0 = smallest). */
  bestTier: number;
  bestCombo: number;
  /** How many of the biggest piece were made. */
  giants: number;
  /** Sum of the scores of all finished games. */
  totalScore: number;
};

export const EMPTY_STATS: Stats = { games: 0, merges: 0, bestScore: 0, bestTier: -1, bestCombo: 0, giants: 0, totalScore: 0 };

export type Mission = {
  id: string;
  /** Text shown to the player; may use the current theme's piece names. */
  title: (theme: Theme) => string;
  reward: number;
  metric: keyof Stats;
  /** Value to reach. For bestTier it's a tier index, shown as done/not done. */
  target: number;
  /** Achievements only: steps of the same chain are shown one at a time, easiest first. */
  chain?: string;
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

const fmt = (n: number) => n.toLocaleString('en-US');
const plural = (name: string) => (/(s|x|sh|ch)$/i.test(name) ? `${name}es` : `${name}s`);

/** Steps of one achievement chain (same counter, growing targets). */
function chain(
  name: string,
  metric: keyof Stats,
  title: (target: number) => (theme: Theme) => string,
  steps: [target: number, reward: number, id?: string][],
): Mission[] {
  return steps.map(([target, reward, id]) => ({
    id: id ?? `a-${name}-${target}`,
    title: title(target),
    reward,
    metric,
    target,
    chain: name,
  }));
}

/**
 * Long-term goals over the whole life of the app, in chains that get extreme
 * (1,000 biggest pieces, 10 million points...). Older ids are kept so claims stay valid.
 */
export const ACHIEVEMENTS: Mission[] = [
  ...chain('giants', 'giants', (n) => (t) => `Make ${fmt(n)} ${n > 1 ? plural(t.tiers[10].name) : t.tiers[10].name}`, [
    [1, 300, 'a-tier10'],
    [10, 800],
    [100, 3000],
    [1000, 15000],
  ]),
  ...chain('tier9', 'bestTier', () => tierTitle(9), [[9, 150, 'a-tier9']]),
  ...chain('games', 'games', (n) => () => `Play ${fmt(n)} games`, [
    [10, 50, 'a-games10'],
    [50, 150, 'a-games50'],
    [200, 400],
    [1000, 1500],
    [5000, 6000],
  ]),
  ...chain('merges', 'merges', (n) => () => `Make ${fmt(n)} merges`, [
    [500, 100, 'a-merges500'],
    [2000, 250, 'a-merges2000'],
    [10000, 600],
    [50000, 2000],
    [250000, 8000],
  ]),
  ...chain('score', 'bestScore', (n) => () => `Score ${fmt(n)} in one game`, [
    [3000, 150, 'a-score3000'],
    [5000, 300, 'a-score5000'],
    [7500, 800],
    [10000, 2000],
  ]),
  ...chain('total', 'totalScore', (n) => () => `Score ${fmt(n)} points in total`, [
    [100000, 300],
    [1000000, 1500],
    [10000000, 10000],
  ]),
  ...chain('combo', 'bestCombo', (n) => () => `Make a ×${n} combo`, [
    [15, 150, 'a-combo15'],
    [20, 500],
    [30, 2000],
  ]),
];

/**
 * The achievements to show: for each chain, its first step not claimed yet
 * (or its last step once all are claimed), with the step number.
 */
export function achievementLadder(claimed: string[]): { mission: Mission; step: number; steps: number; claimed: boolean }[] {
  const chains = new Map<string, Mission[]>();
  for (const m of ACHIEVEMENTS) chains.set(m.chain ?? m.id, [...(chains.get(m.chain ?? m.id) ?? []), m]);
  return [...chains.values()].map((steps) => {
    const i = steps.findIndex((m) => !claimed.includes(m.id));
    const at = i < 0 ? steps.length - 1 : i;
    return { mission: steps[at], step: at + 1, steps: steps.length, claimed: i < 0 };
  });
}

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
    giants: s.giants + (tier === TOP_TIER ? 1 : 0),
    bestTier: Math.max(s.bestTier, tier),
    bestCombo: Math.max(s.bestCombo, combo),
  };
}
export function addPiece(s: Stats, tier: number): Stats {
  return tier > s.bestTier ? { ...s, bestTier: tier } : s;
}
export function addGame(s: Stats, score: number): Stats {
  return { ...s, games: s.games + 1, bestScore: Math.max(s.bestScore, score), totalScore: s.totalScore + score };
}
