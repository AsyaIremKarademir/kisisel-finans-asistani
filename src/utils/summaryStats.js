import { getCategory } from '../constants/categories';

// Kategori bazında toplamlar (sabit + taksit + tek seferlik), büyükten küçüğe.
// Özet ekranındaki grafik ve PDF rapor aynı hesabı kullanır.
export function categoryTotals(summary) {
  const totals = {};
  [...summary.fixed, ...summary.installments, ...summary.expenses].forEach((item) => {
    totals[item.category] = (totals[item.category] ?? 0) + item.amount;
  });
  return Object.entries(totals)
    .map(([key, total]) => ({ ...getCategory(key), total }))
    .sort((a, b) => b.total - a.total);
}
