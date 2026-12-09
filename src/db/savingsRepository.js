// Birikim tablosuyla ilgili veritabanı işlemleri.
// Her kayıt, bir ayın kalan parasından birikime ayrılan tutardır; o ayın kalan
// parasından düşülür. Kayıt silinirse para o ayın kalan parasına geri döner.

function mapSaving(row) {
  return { id: row.id, month: row.month, amount: row.amount, createdAt: row.created_at };
}

export async function addSaving(db, userId, month, amount) {
  await db.runAsync('INSERT INTO savings (user_id, month, amount) VALUES (?, ?, ?)', [
    userId,
    month,
    amount,
  ]);
}

export async function listSavings(db, userId) {
  const rows = await db.getAllAsync(
    'SELECT * FROM savings WHERE user_id = ? ORDER BY created_at DESC, id DESC',
    [userId]
  );
  return rows.map(mapSaving);
}

export async function deleteSaving(db, userId, id) {
  await db.runAsync('DELETE FROM savings WHERE id = ? AND user_id = ?', [id, userId]);
}

export async function getMonthSavedTotal(db, userId, month) {
  const row = await db.getFirstAsync(
    'SELECT COALESCE(SUM(amount), 0) AS total FROM savings WHERE user_id = ? AND month = ?',
    [userId, month]
  );
  return row?.total ?? 0;
}
