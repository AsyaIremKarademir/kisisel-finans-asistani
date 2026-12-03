import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from './AuthContext';
import { getUserSettings, updateUserSettings } from '../db/userRepository';
import { buildColors, DEFAULT_PATTERN, DEFAULT_THEME, PATTERNS, THEMES } from '../theme/themes';

// Her kullanıcının tema, vurgu rengi ve motif tercihi veritabanında saklanır.
// Giriş yapılmamışken varsayılan siyah tema kullanılır.

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const [appearance, setAppearance] = useState({
    theme: DEFAULT_THEME,
    pattern: DEFAULT_PATTERN,
    accent: null,
  });
  const appearanceRef = useRef(appearance);
  appearanceRef.current = appearance;

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setAppearance({ theme: DEFAULT_THEME, pattern: DEFAULT_PATTERN, accent: null });
      return undefined;
    }
    getUserSettings(db, user.id).then((settings) => {
      if (cancelled || !settings) return;
      setAppearance({
        theme: THEMES[settings.theme] ? settings.theme : DEFAULT_THEME,
        pattern: PATTERNS[settings.pattern] ? settings.pattern : DEFAULT_PATTERN,
        accent: settings.accent ?? null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [db, user]);

  // Kısmi güncelleme: saveAppearance({ theme: 'okyanus' }) gibi
  const saveAppearance = useCallback(
    async (changes) => {
      const next = { ...appearanceRef.current, ...changes };
      setAppearance(next);
      if (user) await updateUserSettings(db, user.id, next);
    },
    [db, user]
  );

  const value = useMemo(
    () => ({
      theme: THEMES[appearance.theme],
      colors: buildColors(appearance.theme, appearance.accent),
      themeKey: appearance.theme,
      patternKey: appearance.pattern,
      accent: appearance.accent,
      saveAppearance,
    }),
    [appearance, saveAppearance]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useAppTheme, ThemeProvider içinde kullanılmalı.');
  return ctx;
}
