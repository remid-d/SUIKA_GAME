import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { cheatReward, DAILY_BONUS, gameReward, THEME_PRICES, today, type Reward } from '../game/economy';
import { setFeedbackOptions } from '../game/feedback';
import {
  achievementLadder,
  addGame,
  addMerge,
  addPiece,
  dailyMissions,
  EMPTY_STATS,
  missionProgress,
  type Stats,
} from '../game/missions';
import { THEMES, type ThemeId } from '../game/themes';
import { PALETTES, type Palette } from '../ui/palette';

export type Settings = {
  themeId: ThemeId;
  darkMode: boolean;
  sound: boolean;
  vibration: boolean;
};

/** Per theme: best score and how many pieces of each tier were created. */
export type ThemeRecord = { best: number; made: number[] };

/** What the player has earned and done. */
export type Progress = {
  coins: number;
  unlocked: ThemeId[];
  lastDaily: string | null;
  /** Counters since the app was installed. */
  life: Stats;
  /** Counters for `day` only (daily missions). */
  day: string;
  today: Stats;
  dailyClaimed: string[];
  /** Achievement ids already paid. */
  achievements: string[];
  records: Partial<Record<ThemeId, ThemeRecord>>;
};

const DEFAULTS: Settings = { themeId: 'fruits', darkMode: true, sound: true, vibration: false };
const SETTINGS_KEY = 'settings.v1';
const BEST_KEY = 'best.v1';
const PROGRESS_KEY = 'progress.v1';

const FREE_THEMES = (Object.keys(THEME_PRICES) as ThemeId[]).filter((id) => THEME_PRICES[id] === 0);

export type GameResult = { newBest: boolean; reward: Reward };

type Ctx = Settings &
  Progress & {
    ui: Palette;
    best: number;
    update: (patch: Partial<Settings>) => void;
    /** A piece appeared (drop) or was created (merge). */
    recordPiece: (tier: number) => void;
    recordMerge: (tier: number, combo: number) => void;
    /** Saves the score, updates records and pays the coins for the game. Call once per game. */
    finishGame: (score: number, highestTier: number) => GameResult;
    /** Spends coins to unlock a theme and selects it. False if not enough coins. */
    buyTheme: (id: ThemeId) => boolean;
    dailyAvailable: boolean;
    /** Gives the daily bonus if not taken today. Returns the coins given. */
    claimDaily: () => number;
    /** Applies a secret code. Returns the coins given (0 for an unknown code). */
    redeemCode: (code: string) => number;
    /** Pays a finished, unclaimed mission. Returns the coins given (0 if not claimable). */
    claimMission: (id: string) => number;
    /** Number of missions done but not yet claimed (for a badge). */
    claimable: number;
  };

const SettingsContext = createContext<Ctx | null>(null);

function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Settings>;
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  return {
    themeId: r.themeId && r.themeId in THEMES ? r.themeId : DEFAULTS.themeId,
    darkMode: bool(r.darkMode, DEFAULTS.darkMode),
    sound: bool(r.sound, DEFAULTS.sound),
    vibration: bool(r.vibration, DEFAULTS.vibration),
  };
}

function sanitizeStats(raw: unknown): Stats {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Stats>;
  const n = (v: unknown, d: number) => (typeof v === 'number' && isFinite(v) ? v : d);
  return {
    games: n(r.games, 0),
    merges: n(r.merges, 0),
    bestScore: n(r.bestScore, 0),
    bestTier: n(r.bestTier, -1),
    bestCombo: n(r.bestCombo, 0),
    giants: n(r.giants, 0),
    totalScore: n(r.totalScore, 0),
  };
}

/** Progress from storage. A player who played before coins existed keeps the theme they had selected. */
function sanitizeProgress(raw: unknown, settings: Settings, hadSettings: boolean, best: number): Progress {
  const r = (raw && typeof raw === 'object' ? raw : null) as Partial<Progress> | null;
  const unlocked = new Set<ThemeId>(FREE_THEMES);
  if (r && Array.isArray(r.unlocked)) for (const id of r.unlocked) if (id in THEMES) unlocked.add(id);
  if (!r && hadSettings) unlocked.add(settings.themeId);
  const records: Progress['records'] = {};
  if (r?.records && typeof r.records === 'object') {
    for (const [id, rec] of Object.entries(r.records)) {
      if (!(id in THEMES) || !rec) continue;
      const made = Array.from({ length: 11 }, (_, i) => Number(rec.made?.[i]) || 0);
      records[id as ThemeId] = { best: Number(rec.best) || 0, made };
    }
  }
  const life = sanitizeStats(r?.life);
  life.bestScore = Math.max(life.bestScore, best);
  // Biggest pieces made before this counter existed are in the per-theme records.
  const giantsInRecords = Object.values(records).reduce((sum, rec) => sum + (rec?.made[10] ?? 0), 0);
  life.giants = Math.max(life.giants, giantsInRecords);
  return {
    coins: r && typeof r.coins === 'number' && r.coins >= 0 ? Math.floor(r.coins) : 0,
    unlocked: [...unlocked],
    lastDaily: typeof r?.lastDaily === 'string' ? r.lastDaily : null,
    life,
    day: typeof r?.day === 'string' ? r.day : today(),
    today: sanitizeStats(r?.today),
    dailyClaimed: Array.isArray(r?.dailyClaimed) ? r.dailyClaimed.filter((x) => typeof x === 'string') : [],
    achievements: Array.isArray(r?.achievements) ? r.achievements.filter((x) => typeof x === 'string') : [],
    records,
  };
}

/** Starts a new day for daily missions when the date changed. */
function rolled(p: Progress): Progress {
  const d = today();
  return p.day === d ? p : { ...p, day: d, today: EMPTY_STATS, dailyClaimed: [] };
}

function themeRecord(p: Progress, id: ThemeId): ThemeRecord {
  return p.records[id] ?? { best: 0, made: Array(11).fill(0) };
}

/** Loads settings, best score and progress from the phone, then renders children. Changes are saved automatically. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [best, setBest] = useState(0);

  useEffect(() => {
    AsyncStorage.multiGet([SETTINGS_KEY, BEST_KEY, PROGRESS_KEY])
      .then(([[, s], [, b], [, p]]) => {
        const loaded = sanitize(s ? JSON.parse(s) : null);
        const savedBest = Number(b) || 0;
        const prog = sanitizeProgress(p ? JSON.parse(p) : null, loaded, !!s, savedBest);
        if (!prog.unlocked.includes(loaded.themeId)) loaded.themeId = DEFAULTS.themeId;
        setSettings(loaded);
        setProgress(prog);
        setBest(savedBest);
      })
      .catch(() => {
        setSettings(DEFAULTS);
        setProgress(sanitizeProgress(null, DEFAULTS, false, 0));
      });
  }, []);

  // Save progress shortly after it changes (merges come in bursts).
  useEffect(() => {
    if (!progress) return;
    const t = setTimeout(() => AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)).catch(() => {}), 600);
    return () => clearTimeout(t);
  }, [progress]);

  useEffect(() => {
    if (!settings) return;
    setFeedbackOptions({ sound: settings.sound, vibration: settings.vibration });
  }, [settings]);

  const value = useMemo<Ctx | null>(() => {
    if (!settings || !progress) return null;
    const p = rolled(progress);

    /** Update progress from its latest value (several events can happen before a re-render). */
    const mutate = (fn: (p: Progress) => Progress) => setProgress((prev) => (prev ? fn(rolled(prev)) : prev));
    const saveSettings = (next: Settings) => {
      setSettings(next);
      AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next)).catch(() => {});
    };
    const bumpMade = (q: Progress, tier: number): Progress['records'] => {
      const id = settings.themeId;
      const rec = themeRecord(q, id);
      const made = rec.made.slice();
      made[tier] = (made[tier] ?? 0) + 1;
      return { ...q.records, [id]: { ...rec, made } };
    };

    const daily = dailyMissions(p.day);
    const claimable =
      daily.filter((m) => !p.dailyClaimed.includes(m.id) && missionProgress(m, p.today).done).length +
      achievementLadder(p.achievements).filter((a) => !a.claimed && missionProgress(a.mission, p.life).done).length +
      (p.lastDaily !== today() ? 1 : 0);

    return {
      ...settings,
      ...p,
      ui: settings.darkMode ? PALETTES.dark : PALETTES.light,
      best,
      update: (patch) => saveSettings({ ...settings, ...patch }),
      recordPiece: (tier) =>
        mutate((q) => ({
          ...q,
          life: addPiece(q.life, tier),
          today: addPiece(q.today, tier),
          records: bumpMade(q, tier),
        })),
      recordMerge: (tier, combo) =>
        mutate((q) => ({
          ...q,
          life: addMerge(q.life, tier, combo),
          today: addMerge(q.today, tier, combo),
          records: bumpMade(q, tier),
        })),
      finishGame: (score, highestTier) => {
        const newBest = score > best;
        if (newBest) {
          setBest(score);
          AsyncStorage.setItem(BEST_KEY, String(score)).catch(() => {});
        }
        const reward = gameReward(score, highestTier, newBest);
        mutate((q) => {
          const id = settings.themeId;
          const rec = themeRecord(q, id);
          return {
            ...q,
            coins: q.coins + reward.total,
            life: addGame(q.life, score),
            today: addGame(q.today, score),
            records: { ...q.records, [id]: { ...rec, best: Math.max(rec.best, score) } },
          };
        });
        return { newBest, reward };
      },
      buyTheme: (id) => {
        if (p.unlocked.includes(id)) {
          saveSettings({ ...settings, themeId: id });
          return true;
        }
        const price = THEME_PRICES[id];
        if (p.coins < price) return false;
        mutate((q) => ({ ...q, coins: q.coins - price, unlocked: [...q.unlocked, id] }));
        saveSettings({ ...settings, themeId: id });
        return true;
      },
      dailyAvailable: p.lastDaily !== today(),
      redeemCode: (code) => {
        const coins = cheatReward(code);
        if (coins > 0) mutate((q) => ({ ...q, coins: q.coins + coins }));
        return coins;
      },
      claimDaily: () => {
        if (p.lastDaily === today()) return 0;
        mutate((q) => ({ ...q, coins: q.coins + DAILY_BONUS, lastDaily: today() }));
        return DAILY_BONUS;
      },
      claimMission: (id) => {
        const d = daily.find((m) => m.id === id);
        if (d && !p.dailyClaimed.includes(id) && missionProgress(d, p.today).done) {
          mutate((q) => ({ ...q, coins: q.coins + d.reward, dailyClaimed: [...q.dailyClaimed, id] }));
          return d.reward;
        }
        const a = achievementLadder(p.achievements).find((x) => !x.claimed && x.mission.id === id)?.mission;
        if (a && !p.achievements.includes(id) && missionProgress(a, p.life).done) {
          mutate((q) => ({ ...q, coins: q.coins + a.reward, achievements: [...q.achievements, id] }));
          return a.reward;
        }
        return 0;
      },
      claimable,
    };
  }, [settings, progress, best]);

  if (!value) return null; // a few ms while loading
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
