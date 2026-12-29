// Birikim ekranındaki toplamlar, aylık grafik ve ay grupları.
// items: listSavings sonucu, yeniden eskiye sıralı.
import { shiftMonth } from './money';

function sum(items) {
  return items.reduce((total, s) => total + s.amount, 0);
}

export function savingsStats(items, currentMonth, chartMonths = 6) {
  const byMonth = new Map();
  items.forEach((s) => {
    if (!byMonth.has(s.month)) byMonth.set(s.month, []);
    byMonth.get(s.month).push(s);
  });

  const total = sum(items);
  const fromWishes = sum(items.filter((s) => s.wishTitle));
  return {
    total,
    thisMonth: sum(byMonth.get(currentMonth) ?? []),
    fromWishes,
    fromRemaining: total - fromWishes,
    // Grafik: son N ay, eskiden yeniye; birikim olmayan aylar 0
    history: Array.from({ length: chartMonths }, (_, i) => {
      const month = shiftMonth(currentMonth, i - chartMonths + 1);
      return { month, total: sum(byMonth.get(month) ?? []) };
    }),
    // Hareketler: en yeni ay üstte
    groups: [...byMonth.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([month, data]) => ({ month, total: sum(data), data })),
  };
}
