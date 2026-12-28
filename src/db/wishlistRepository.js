// "Almadan önce beklet" listesiyle ilgili veritabanı işlemleri.
//   kind   : 'ihtiyac' (alınana kadar listede kalır) | 'istek' (3 gün sonra tekrar sorulur)
//   status : 'bekliyor' | 'alindi' | 'vazgecildi' (parası birikime geçti)
//   ask_at : isteğin tekrar sorulacağı an (milisaniye); ihtiyaçlarda boştur

import { currentMonthKey } from '../utils/money';
import { WAIT_MS } from '../utils/wishlist';
import { getMonthSummary } from './budgetRepository';
import { addSaving, deleteSavingByWish } from './savingsRepository';

function mapWish(row) {
  return {
    id: row.id,
    title: row.title,
    amount: row.amount,
    kind: row.kind,
    askAt: row.ask_at,
  };
}

export async function addWish(db, userId, { title, amount, kind }) {
  await db.runAsync('INSERT INTO wishlist (user_id, title, amount, kind, ask_at) VALUES (?, ?, ?, ?, ?)', [
    userId,
    title.trim(),
    amount,
    kind,
    kind === 'istek' ? Date.now() + WAIT_MS : null,
  ]);
}

// Bekleyenler: önce süresi en yakın istekler, sonra ihtiyaçlar.
export async function listWaitingWishes(db, userId) {
  const rows = await db.getAllAsync(
    `SELECT * FROM wishlist WHERE user_id = ? AND status = 'bekliyor'
     ORDER BY ask_at IS NULL, ask_at, id`,
    [userId]
  );
  return rows.map(mapWish);
}

// Vazgeçilen istekler, en son vazgeçilen önce.
export async function listRescuedWishes(db, userId) {
  const rows = await db.getAllAsync(
    `SELECT * FROM wishlist WHERE user_id = ? AND status = 'vazgecildi'
     ORDER BY decided_at DESC, id DESC`,
    [userId]
  );
  return rows.map(mapWish);
}

async function setStatus(db, userId, id, status, decidedAt) {
  await db.runAsync('UPDATE wishlist SET status = ?, decided_at = ? WHERE id = ? AND user_id = ?', [
    status,
    decidedAt,
    id,
    userId,
  ]);
}

export function markWishBought(db, userId, id) {
  return setStatus(db, userId, id, 'alindi', Date.now());
}

// İstekten vazgeçer ve fiyatını bu ayın kalan parasından birikime aktarır. Kalan paradan
// fazlası ayrılamaz; aktarılan tutarı döner (kalan para yoksa 0).
export async function rescueWish(db, userId, wish) {
  const month = currentMonthKey();
  const { remaining } = await getMonthSummary(db, userId, month);
  const available = Math.floor(Math.max(remaining, 0) * 100) / 100;
  const saved = Math.min(wish.amount, available);

  await db.withTransactionAsync(async () => {
    await setStatus(db, userId, wish.id, 'vazgecildi', Date.now());
    if (saved > 0) await addSaving(db, userId, month, saved, wish.id);
  });
  return saved;
}

// Vazgeçilen isteği listeye geri alır; birikime aktarılan para kalan paraya döner.
export async function restoreWish(db, userId, id) {
  await db.withTransactionAsync(async () => {
    await deleteSavingByWish(db, userId, id);
    await setStatus(db, userId, id, 'bekliyor', null);
  });
}

export async function snoozeWish(db, userId, id) {
  await db.runAsync('UPDATE wishlist SET ask_at = ? WHERE id = ? AND user_id = ?', [
    Date.now() + WAIT_MS,
    id,
    userId,
  ]);
}

export async function deleteWish(db, userId, id) {
  await db.runAsync('DELETE FROM wishlist WHERE id = ? AND user_id = ?', [id, userId]);
}
