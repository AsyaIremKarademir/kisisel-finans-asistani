// Birikim tablosuyla ilgili veritabanı işlemleri.
// Her kayıt, bir ayın kalan parasından birikime ayrılan tutardır; o ayın kalan
// parasından düşülür. Kayıt silinirse para o ayın kalan parasına geri döner.

function mapSaving(row) {
  return {
    id: row.id,
    month: row.month,
    amount: row.amount,
    createdAt: row.created_at,
    // Vazgeçilen bir istekten geldiyse isteğin adı, yoksa null
    wishTitle: row.wish_title ?? null,
  };
}

export async function addSaving(db, userId, month, amount, wishId = null) {
  await db.runAsync('INSERT INTO savings (user_id, month, amount, wish_id) VALUES (?, ?, ?, ?)', [
    userId,
    month,
    amount,
    wishId,
  ]);
}

export async function listSavings(db, userId) {
  const rows = await db.getAllAsync(
    `SELECT s.*, w.title AS wish_title FROM savings s LEFT JOIN wishlist w ON w.id = s.wish_id
     WHERE s.user_id = ? ORDER BY s.created_at DESC, s.id DESC`,
    [userId]
  );
  return rows.map(mapSaving);
}

export async function deleteSaving(db, userId, id) {
  await db.runAsync('DELETE FROM savings WHERE id = ? AND user_id = ?', [id, userId]);
}

// Vazgeçilen istek listeye geri alınınca ondan gelen birikim de geri döner.
export async function deleteSavingByWish(db, userId, wishId) {
  await db.runAsync('DELETE FROM savings WHERE wish_id = ? AND user_id = ?', [wishId, userId]);
}

export async function getMonthSavedTotal(db, userId, month) {
  const row = await db.getFirstAsync(
    'SELECT COALESCE(SUM(amount), 0) AS total FROM savings WHERE user_id = ? AND month = ?',
    [userId, month]
  );
  return row?.total ?? 0;
}
