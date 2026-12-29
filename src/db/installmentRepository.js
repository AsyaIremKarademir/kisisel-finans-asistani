// Taksitli alışverişlerle ilgili veritabanı işlemleri.
// Her kayıt bir plandır; aylık taksitler plandan hesaplanır (bkz. utils/installments.js).

function mapPlan(row) {
  return {
    id: row.id,
    title: row.title,
    totalAmount: row.total_amount,
    downPayment: row.down_payment,
    downPaymentMonth: row.down_payment_month,
    count: row.installment_count,
    firstMonth: row.first_month,
    category: row.category,
  };
}

export async function listInstallmentPlans(db, userId) {
  const rows = await db.getAllAsync(
    'SELECT * FROM installments WHERE user_id = ? ORDER BY first_month DESC, id DESC',
    [userId]
  );
  return rows.map(mapPlan);
}

// Sütun sırası: ekleme ve güncelleme sorgularıyla aynı olmalı.
function planValues({ title, totalAmount, downPayment = 0, downPaymentMonth = null, count, firstMonth, category }) {
  return [
    title.trim(),
    totalAmount,
    downPayment,
    downPayment > 0 ? downPaymentMonth : null,
    count,
    firstMonth,
    category,
  ];
}

export async function addInstallmentPlan(db, userId, plan) {
  await db.runAsync(
    `INSERT INTO installments (title, total_amount, down_payment, down_payment_month,
       installment_count, first_month, category, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [...planValues(plan), userId]
  );
}

export async function updateInstallmentPlan(db, userId, id, plan) {
  await db.runAsync(
    `UPDATE installments SET title = ?, total_amount = ?, down_payment = ?, down_payment_month = ?,
       installment_count = ?, first_month = ?, category = ?
     WHERE id = ? AND user_id = ?`,
    [...planValues(plan), id, userId]
  );
}

export async function deleteInstallmentPlan(db, userId, id) {
  await db.runAsync('DELETE FROM installments WHERE id = ? AND user_id = ?', [id, userId]);
}
