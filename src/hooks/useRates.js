import { useCallback, useEffect, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from 'expo-router';
import { fetchRates } from '../services/ratesService';
import { getCachedRates, saveRates } from '../db/ratesRepository';

// Önce önbellekteki kurları gösterir; ekran her odaklandığında internetten günceller.
export function useRates() {
  const db = useSQLiteContext();
  const [rates, setRates] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const refresh = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setRefreshing(true);
      setError(null);
      try {
        const fresh = await fetchRates();
        const saved = await saveRates(db, fresh);
        setRates(saved);
      } catch (e) {
        setError('Kurlar güncellenemedi. İnternet bağlantını kontrol et.');
        console.warn('Kur hatası:', e);
      } finally {
        setRefreshing(false);
        setLoading(false);
      }
    },
    [db]
  );

  useEffect(() => {
    let cancelled = false;
    getCachedRates(db).then((cached) => {
      if (cancelled) return;
      if (cached) {
        setRates(cached);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [db]);

  // Sekmeler açık kaldığı için yalnızca ilk açılışta değil, sekmeye her dönüldüğünde yenilenir.
  useFocusEffect(
    useCallback(() => {
      refresh({ silent: true });
    }, [refresh])
  );

  return { rates, loading, refreshing, error, refresh };
}
