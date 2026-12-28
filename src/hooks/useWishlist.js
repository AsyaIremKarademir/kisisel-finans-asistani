import { useCallback, useEffect, useState } from 'react';
import { getEffectiveIncome } from '../db/budgetRepository';
import { listRescuedWishes, listWaitingWishes } from '../db/wishlistRepository';
import { currentMonthKey } from '../utils/money';
import { isWishDue } from '../utils/wishlist';

const TICK_MS = 30 * 1000;

// Bekletme listesini ve saat hesabı için aylık geliri yükler.
// "now" düzenli ilerler; böylece kalan süreler ekran açıkken de güncellenir.
export function useWishlist(db, userId) {
  const [data, setData] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    Promise.all([
      listWaitingWishes(db, userId),
      listRescuedWishes(db, userId),
      getEffectiveIncome(db, userId, currentMonthKey()),
    ])
      .then(([waiting, rescued, income]) => {
        if (cancelled) return;
        setNow(Date.now());
        setData({ waiting, rescued, income });
      })
      .catch((e) => {
        console.warn('Bekletme listesi yüklenemedi:', e);
        if (!cancelled) setData((current) => current ?? { waiting: [], rescued: [], income: null });
      });
    return () => {
      cancelled = true;
    };
  }, [db, userId, version]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const dueCount = (data?.waiting ?? []).filter((w) => isWishDue(w, now)).length;
  return { data, now, dueCount, reload };
}
