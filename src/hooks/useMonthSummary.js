import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from '../context/AuthContext';
import { getMonthSummary } from '../db/budgetRepository';

// Seçili ayın bütçe özetini yükler; ekran her odaklandığında ve ay değiştiğinde yeniler.
export function useMonthSummary(month) {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!user) return;
    try {
      const data = await getMonthSummary(db, user.id, month);
      setSummary(data);
    } catch (e) {
      console.warn('Özet yüklenemedi:', e);
    } finally {
      setLoading(false);
    }
  }, [db, user, month]);

  useEffect(() => {
    reload();
  }, [reload]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return { summary, loading, reload, db, userId: user?.id };
}
