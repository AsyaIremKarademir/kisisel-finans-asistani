// Bütçe, sabit gider ve harcama tablolarıyla ilgili veritabanı işlemleri.
// "month" alanı her zaman "YYYY-AA" biçimindedir (ör. 2026-12).

import { listInstallmentPlans } from './installmentRepository';
import { getMonthSavedTotal } from './savingsRepository';
import { installmentsDueIn } from '../utils/installments';
import { roundMoney } from '../utils/money';

function sumAmounts(items) {
  return items.reduce((sum, item) => sum + item.amount, 0);
}

// ---- Aylık gelir / bütçe ----

async function getMonthlyIncome(db, userId, month) {
  const row = await db.getFirstAsync('SELECT income FROM budgets WHERE user_id = ? AND month = ?', [
    userId,
    month,
  ]);
  return row ? row.income : null;
}

// Bu ay için bütçe girilmemişse en son girilen ayın gelirini öner.
async function getLatestIncomeBefore(db, userId, month) {
  const row = await db.getFirstAsync(
    'SELECT income FROM budgets WHERE user_id = ? AND month < ? ORDER BY month DESC LIMIT 1',
    [userId, month]
  );
  return row ? row.income : null;
}

// Bu ayın geliri; girilmemişse en son girilen gelir. Hiç bütçe yoksa null.
export async function getEffectiveIncome(db, userId, month) {
  return (await getMonthlyIncome(db, userId, month)) ?? getLatestIncomeBefore(db, userId, month);
}

export async function setMonthlyIncome(db, userId, month, income) {
  await db.runAsync(
    `INSERT INTO budgets (user_id, month, income) VALUES (?, ?, ?)
     ON CONFLICT(user_id, month) DO UPDATE SET income = excluded.income`,
    [userId, month, income]
  );
}

// ---- Sabit giderler (her ay tekrar eden) ----

function mapFixed(row) {
  return {
    id: row.id,
    name: row.name,
    amount: row.amount,
    category: row.category,
    dueDay: row.due_day,
  };
}

export async function listFixedExpenses(db, userId) {
  const rows = await db.getAllAsync(
    `SELECT * FROM fixed_expenses WHERE user_id = ?
     ORDER BY CASE WHEN due_day IS NULL THEN 99 ELSE due_day END, name COLLATE NOCASE`,
    [userId]
  );
  return rows.map(mapFixed);
}

export async function addFixedExpense(db, userId, { name, amount, category, dueDay }) {
  await db.runAsync(
    'INSERT INTO fixed_expenses (user_id, name, amount, category, due_day) VALUES (?, ?, ?, ?, ?)',
    [userId, name.trim(), amount, category, dueDay ?? null]
  );
}

export async function updateFixedExpense(db, userId, id, { name, amount, category, dueDay }) {
  await db.runAsync(
    `UPDATE fixed_expenses SET name = ?, amount = ?, category = ?, due_day = ?
     WHERE id = ? AND user_id = ?`,
    [name.trim(), amount, category, dueDay ?? null, id, userId]
  );
}

export async function deleteFixedExpense(db, userId, id) {
  await db.runAsync('DELETE FROM fixed_expenses WHERE id = ? AND user_id = ?', [id, userId]);
}

// ---- Tek seferlik harcamalar ----

function mapExpense(row) {
  return {
    id: row.id,
    title: row.title,
    amount: row.amount,
    category: row.category,
    spentOn: row.spent_on,
    receiptFile: row.receipt_file ?? null,
  };
}

async function listExpenses(db, userId, month) {
  const rows = await db.getAllAsync(
    'SELECT * FROM expenses WHERE user_id = ? AND month = ? ORDER BY spent_on DESC, id DESC',
    [userId, month]
  );
  return rows.map(mapExpense);
}

export async function addExpense(db, userId, { title, amount, category, spentOn, receiptFile = null }) {
  await db.runAsync(
    `INSERT INTO expenses (user_id, month, title, amount, category, spent_on, receipt_file)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [userId, spentOn.slice(0, 7), title.trim(), amount, category, spentOn, receiptFile]
  );
}

export async function updateExpense(db, userId, id, { title, amount, category, spentOn }) {
  await db.runAsync(
    `UPDATE expenses SET month = ?, title = ?, amount = ?, category = ?, spent_on = ?
     WHERE id = ? AND user_id = ?`,
    [spentOn.slice(0, 7), title.trim(), amount, category, spentOn, id, userId]
  );
}

export async function deleteExpense(db, userId, id) {
  await db.runAsync('DELETE FROM expenses WHERE id = ? AND user_id = ?', [id, userId]);
}

// Kullanıcının bütün fiş fotoğraflarının dosya adları (hesap silinirken dosyaları temizlemek için).
export async function listReceiptFiles(db, userId) {
  const rows = await db.getAllAsync(
    'SELECT receipt_file FROM expenses WHERE user_id = ? AND receipt_file IS NOT NULL',
    [userId]
  );
  return rows.map((r) => r.receipt_file);
}

// ---- Geçmiş aylar (grafik için) ----

// Verilen aylar için gelir ve toplam gider. Sabit giderler her aya, taksitler kendi aylarına eklenir.
export async function getMonthlyHistory(db, userId, months) {
  if (months.length === 0) return [];
  const placeholders = months.map(() => '?').join(',');
  const [incomes, spent, fixedRow, plans] = await Promise.all([
    db.getAllAsync(
      `SELECT month, income FROM budgets WHERE user_id = ? AND month IN (${placeholders})`,
      [userId, ...months]
    ),
    db.getAllAsync(
      `SELECT month, SUM(amount) AS total FROM expenses
       WHERE user_id = ? AND month IN (${placeholders}) GROUP BY month`,
      [userId, ...months]
    ),
    db.getFirstAsync('SELECT COALESCE(SUM(amount), 0) AS total FROM fixed_expenses WHERE user_id = ?', [
      userId,
    ]),
    listInstallmentPlans(db, userId),
  ]);
  const incomeBy = Object.fromEntries(incomes.map((r) => [r.month, r.income]));
  const spentBy = Object.fromEntries(spent.map((r) => [r.month, r.total]));

  return months.map((month) => {
    const hasData = incomeBy[month] !== undefined || spentBy[month] !== undefined;
    return {
      month,
      income: incomeBy[month] ?? 0,
      // Hiç veri olmayan aylarda sabit gideri de gösterme
      spent:
        (hasData ? (spentBy[month] ?? 0) + fixedRow.total : 0) + sumAmounts(installmentsDueIn(plans, month)),
    };
  });
}

// ---- Özet ----

export async function getMonthSummary(db, userId, month) {
  const [income, suggestedIncome, fixed, plans, expenses, savedTotal] = await Promise.all([
    getMonthlyIncome(db, userId, month),
    getLatestIncomeBefore(db, userId, month),
    listFixedExpenses(db, userId),
    listInstallmentPlans(db, userId),
    listExpenses(db, userId, month),
    getMonthSavedTotal(db, userId, month),
  ]);

  const fixedTotal = sumAmounts(fixed);
  const installments = installmentsDueIn(plans, month);
  const installmentTotal = sumAmounts(installments);
  const expenseTotal = sumAmounts(expenses);
  const spentTotal = fixedTotal + installmentTotal + expenseTotal;
  const hasBudget = income !== null;
  const effectiveIncome = income ?? 0;

  return {
    month,
    hasBudget,
    income: effectiveIncome,
    suggestedIncome,
    fixed,
    installments,
    expenses,
    fixedTotal,
    installmentTotal,
    expenseTotal,
    spentTotal,
    // Birikime ayrılan para harcama sayılmaz ama kalan paradan düşülür.
    savedTotal,
    remaining: roundMoney(effectiveIncome - spentTotal - savedTotal),
  };
}
