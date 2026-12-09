// Harcama listesini arama metni, kategori ve sıralamaya göre süzer.

export const SORT_OPTIONS = [
  { key: 'newest', label: 'En yeni' },
  { key: 'oldest', label: 'En eski' },
  { key: 'highest', label: 'En yüksek' },
  { key: 'lowest', label: 'En düşük' },
];

const COMPARATORS = {
  newest: (a, b) => b.spentOn.localeCompare(a.spentOn) || b.id - a.id,
  oldest: (a, b) => a.spentOn.localeCompare(b.spentOn) || a.id - b.id,
  highest: (a, b) => b.amount - a.amount,
  lowest: (a, b) => a.amount - b.amount,
};

function normalize(text) {
  return text.trim().toLocaleLowerCase('tr-TR');
}

export function filterExpenses(expenses, { query = '', category = null, sort = 'newest' } = {}) {
  const needle = normalize(query);
  const filtered = expenses.filter(
    (e) =>
      (!category || e.category === category) &&
      (!needle || normalize(e.title).includes(needle))
  );
  return filtered.sort(COMPARATORS[sort] ?? COMPARATORS.newest);
}
