import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from './AuthContext';
import { getUserSettings, updateUserSettings } from '../db/userRepository';
import { buildColors, DEFAULT_PATTERN, DEFAULT_THEME, PATTERNS, THEMES } from '../theme/themes';

// Her kullanıcının tema, vurgu rengi ve motif tercihi veritabanında saklanır.
// Giriş yapılmamışken varsayılan siyah tema kullanılır.

const ThemeContext = createContext(null);

const DEFAULT_APPEARANCE = { theme: DEFAULT_THEME, pattern: DEFAULT_PATTERN, accent: null };

export function ThemeProvider({ children }) {
  const db = useSQLiteContext();
  const { user } = useAuth();
  // Yüklenen tercih, ait olduğu kullanıcının kimliğiyle birlikte tutulur; başka bir
  // kullanıcıya ait ya da hiç yüklenmemişse varsayılan görünüm kullanılır.
  const [stored, setStored] = useState(null);
  const appearance = user && stored?.userId === user.id ? stored : DEFAULT_APPEARANCE;

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    getUserSettings(db, user.id).then((settings) => {
      if (cancelled) return;
      setStored({
        userId: user.id,
        theme: THEMES[settings?.theme] ? settings.theme : DEFAULT_THEME,
        pattern: PATTERNS[settings?.pattern] ? settings.pattern : DEFAULT_PATTERN,
        accent: settings?.accent ?? null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [db, user]);

  // Kısmi güncelleme: saveAppearance({ theme: 'okyanus' }) gibi
  const saveAppearance = useCallback(
    async (changes) => {
      const next = {
        theme: appearance.theme,
        pattern: appearance.pattern,
        accent: appearance.accent,
        ...changes,
      };
      if (user) setStored({ ...next, userId: user.id });
      if (user) await updateUserSettings(db, user.id, next);
    },
    [db, user, appearance]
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
