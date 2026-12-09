import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from '../context/AuthContext';
import { getMonthlyHistory, getMonthSummary } from '../db/budgetRepository';
import { shiftMonth } from '../utils/money';

// Seçili ayın bütçe özetini yükler; ekran her odaklandığında ve ay değiştiğinde yeniler
// (useFocusEffect, ekran odaktayken reload değişince de yeniden çalışır).
// historyMonths > 0 ise grafik için son N ayın gelir/gider geçmişini de getirir.
export function useMonthSummary(month, { historyMonths = 0 } = {}) {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!user) return;
    try {
      const months = Array.from({ length: historyMonths }, (_, i) =>
        shiftMonth(month, i - historyMonths + 1)
      );
      const [data, hist] = await Promise.all([
        getMonthSummary(db, user.id, month),
        historyMonths > 0 ? getMonthlyHistory(db, user.id, months) : Promise.resolve([]),
      ]);
      setSummary(data);
      setHistory(hist);
    } catch (e) {
      console.warn('Özet yüklenemedi:', e);
    } finally {
      setLoading(false);
    }
  }, [db, user, month, historyMonths]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return { summary, history, loading, reload, db, userId: user?.id };
}
