import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { THEMES, type ThemeId } from '../game/themes';
import { PALETTES, type Palette } from '../ui/palette';

export type Settings = {
  themeId: ThemeId;
  darkMode: boolean;
};

const DEFAULTS: Settings = { themeId: 'space', darkMode: true };
const SETTINGS_KEY = 'settings.v1';
const BEST_KEY = 'best.v1';

type Ctx = Settings & {
  ui: Palette;
  best: number;
  update: (patch: Partial<Settings>) => void;
  /** Saves the score if it beats the best. Returns true for a new record. */
  submitScore: (score: number) => boolean;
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

/** Loads settings and best score from the phone, then renders children. Changes are saved automatically. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [best, setBest] = useState(0);

  useEffect(() => {
    AsyncStorage.multiGet([SETTINGS_KEY, BEST_KEY])
      .then(([[, s], [, b]]) => {
        setSettings(sanitize(s ? JSON.parse(s) : null));
        setBest(Number(b) || 0);
      })
      .catch(() => setSettings(DEFAULTS));
  }, []);

  const value = useMemo<Ctx | null>(() => {
    if (!settings) return null;
    return {
      ...settings,
      ui: settings.darkMode ? PALETTES.dark : PALETTES.light,
      best,
      update: (patch) => {
        const next = { ...settings, ...patch };
        setSettings(next);
        AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next)).catch(() => {});
      },
      submitScore: (score) => {
        if (score <= best) return false;
        setBest(score);
        AsyncStorage.setItem(BEST_KEY, String(score)).catch(() => {});
        return true;
      },
    };
  }, [settings, best]);

  if (!value) return null; // a few ms while loading
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
