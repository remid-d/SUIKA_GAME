import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DAILY_BONUS, gameReward, THEME_PRICES, today, type Reward } from '../game/economy';
import { THEMES, type ThemeId } from '../game/themes';
import { PALETTES, type Palette } from '../ui/palette';

export type Settings = {
  themeId: ThemeId;
  darkMode: boolean;
};

/** What the player has earned: coins, unlocked themes, last daily bonus day. */
export type Progress = {
  coins: number;
  unlocked: ThemeId[];
  lastDaily: string | null;
};

const DEFAULTS: Settings = { themeId: 'fruits', darkMode: true };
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
    /** Saves the score if it beats the best and pays the coins for the game. Call once per game. */
    finishGame: (score: number, highestTier: number) => GameResult;
    /** Spends coins to unlock a theme and selects it. False if not enough coins. */
    buyTheme: (id: ThemeId) => boolean;
    dailyAvailable: boolean;
    /** Gives the daily bonus if not taken today. Returns the coins given (0 if already taken). */
    claimDaily: () => number;
  };

const SettingsContext = createContext<Ctx | null>(null);

/** Keep only known keys with valid values (old saves may contain removed settings). */
function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Settings>;
  return {
    themeId: r.themeId && r.themeId in THEMES ? r.themeId : DEFAULTS.themeId,
    darkMode: typeof r.darkMode === 'boolean' ? r.darkMode : DEFAULTS.darkMode,
  };
}

/**
 * Progress from storage. A player who played before coins existed keeps the theme they had selected.
 */
function sanitizeProgress(raw: unknown, settings: Settings, hadSettings: boolean): Progress {
  const r = (raw && typeof raw === 'object' ? raw : null) as Partial<Progress> | null;
  const unlocked = new Set<ThemeId>(FREE_THEMES);
  if (r && Array.isArray(r.unlocked)) for (const id of r.unlocked) if (id in THEMES) unlocked.add(id);
  if (!r && hadSettings) unlocked.add(settings.themeId);
  return {
    coins: r && typeof r.coins === 'number' && r.coins >= 0 ? Math.floor(r.coins) : 0,
    unlocked: [...unlocked],
    lastDaily: r && typeof r.lastDaily === 'string' ? r.lastDaily : null,
  };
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
        const prog = sanitizeProgress(p ? JSON.parse(p) : null, loaded, !!s);
        // Never start on a locked theme.
        if (!prog.unlocked.includes(loaded.themeId)) loaded.themeId = DEFAULTS.themeId;
        setSettings(loaded);
        setProgress(prog);
        setBest(Number(b) || 0);
      })
      .catch(() => {
        setSettings(DEFAULTS);
        setProgress({ coins: 0, unlocked: FREE_THEMES, lastDaily: null });
      });
  }, []);

  const value = useMemo<Ctx | null>(() => {
    if (!settings || !progress) return null;

    const saveProgress = (next: Progress) => {
      setProgress(next);
      AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(next)).catch(() => {});
    };
    const saveSettings = (next: Settings) => {
      setSettings(next);
      AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next)).catch(() => {});
    };

    return {
      ...settings,
      ...progress,
      ui: settings.darkMode ? PALETTES.dark : PALETTES.light,
      best,
      update: (patch) => saveSettings({ ...settings, ...patch }),
      finishGame: (score, highestTier) => {
        const newBest = score > best;
        if (newBest) {
          setBest(score);
          AsyncStorage.setItem(BEST_KEY, String(score)).catch(() => {});
        }
        const reward = gameReward(score, highestTier, newBest);
        if (reward.total > 0) saveProgress({ ...progress, coins: progress.coins + reward.total });
        return { newBest, reward };
      },
      buyTheme: (id) => {
        if (progress.unlocked.includes(id)) {
          saveSettings({ ...settings, themeId: id });
          return true;
        }
        const price = THEME_PRICES[id];
        if (progress.coins < price) return false;
        saveProgress({ ...progress, coins: progress.coins - price, unlocked: [...progress.unlocked, id] });
        saveSettings({ ...settings, themeId: id });
        return true;
      },
      dailyAvailable: progress.lastDaily !== today(),
      claimDaily: () => {
        if (progress.lastDaily === today()) return 0;
        saveProgress({ ...progress, coins: progress.coins + DAILY_BONUS, lastDaily: today() });
        return DAILY_BONUS;
      },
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
