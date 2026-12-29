import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from '../context/AuthContext';
import { getStatement } from '../db/statementRepository';

// Seçili ayın ekstresini yükler; ekran odaklandığında ve ay değiştiğinde yeniler.
export function useStatement(month) {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const userId = user?.id;
  const [statement, setStatement] = useState(null);
  const [failed, setFailed] = useState(false);
  // Aylar arasında hızlı geçişte geç gelen eski sonuç yenisinin üzerine yazmasın.
  const lastRequest = useRef(0);

  const reload = useCallback(async () => {
    if (!userId) return;
    const request = ++lastRequest.current;
    try {
      const data = await getStatement(db, userId, month);
      if (request !== lastRequest.current) return;
      setStatement(data);
      setFailed(false);
    } catch (e) {
      console.warn('Ekstre yüklenemedi:', e);
      if (request === lastRequest.current) setFailed(true);
    }
  }, [db, userId, month]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return { statement, failed, reload, db, userId };
}
