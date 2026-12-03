import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from './AuthContext';
import { getUserSettings, updateUserSettings } from '../db/userRepository';
import { DEFAULT_PATTERN, DEFAULT_THEME, PATTERNS, THEMES } from '../theme/themes';

// Her kullanıcının kendi tema ve motif tercihi veritabanında saklanır.
// Giriş yapılmamışken varsayılan siyah tema kullanılır.

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const [themeKey, setThemeKey] = useState(DEFAULT_THEME);
  const [patternKey, setPatternKey] = useState(DEFAULT_PATTERN);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setThemeKey(DEFAULT_THEME);
      setPatternKey(DEFAULT_PATTERN);
      return undefined;
    }
    getUserSettings(db, user.id).then((settings) => {
      if (cancelled || !settings) return;
      setThemeKey(THEMES[settings.theme] ? settings.theme : DEFAULT_THEME);
      setPatternKey(PATTERNS[settings.pattern] ? settings.pattern : DEFAULT_PATTERN);
    });
    return () => {
      cancelled = true;
    };
  }, [db, user]);

  const saveAppearance = useCallback(
    async ({ theme = themeKey, pattern = patternKey }) => {
      setThemeKey(theme);
      setPatternKey(pattern);
      if (user) await updateUserSettings(db, user.id, { theme, pattern });
    },
    [db, user, themeKey, patternKey]
  );

  const value = useMemo(
    () => ({
      theme: THEMES[themeKey],
      colors: THEMES[themeKey].colors,
      themeKey,
      patternKey,
      saveAppearance,
    }),
    [themeKey, patternKey, saveAppearance]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useAppTheme, ThemeProvider içinde kullanılmalı.');
  return ctx;
}
