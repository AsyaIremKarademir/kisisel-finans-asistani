import { generateSalt, hashPassword, verifyPassword } from '../utils/password';

// Kullanıcı tablosuyla ilgili tüm veritabanı işlemleri.

function toPublicUser(row) {
  if (!row) return null;
  return { id: row.id, fullName: row.full_name, email: row.email, createdAt: row.created_at };
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

// Kullanıcının kayıtlı şifresiyle karşılaştırır. Kullanıcı yoksa null döner.
async function passwordMatches(db, userId, password) {
  const row = await db.getFirstAsync('SELECT salt, password_hash FROM users WHERE id = ?', [userId]);
  if (!row) return null;
  return verifyPassword(password, row.salt, row.password_hash);
}

export async function findUserById(db, id) {
  const row = await db.getFirstAsync(
    'SELECT id, full_name, email, created_at FROM users WHERE id = ?',
    [id]
  );
  return toPublicUser(row);
}

export async function createUser(db, { fullName, email, password }) {
  const normalizedEmail = normalizeEmail(email);

  const existing = await db.getFirstAsync('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (existing) {
    throw new Error('Bu e-posta adresiyle zaten bir hesap var.');
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);

  let userId;
  await db.withTransactionAsync(async () => {
    const result = await db.runAsync(
      'INSERT INTO users (full_name, email, password_hash, salt) VALUES (?, ?, ?, ?)',
      [fullName.trim(), normalizedEmail, passwordHash, salt]
    );
    userId = result.lastInsertRowId;
    await db.runAsync('INSERT INTO user_settings (user_id) VALUES (?)', [userId]);
  });

  return findUserById(db, userId);
}

export async function authenticateUser(db, { email, password }) {
  const row = await db.getFirstAsync('SELECT * FROM users WHERE email = ?', [normalizeEmail(email)]);
  if (!row) {
    throw new Error('E-posta veya şifre hatalı.');
  }
  const ok = await verifyPassword(password, row.salt, row.password_hash);
  if (!ok) {
    throw new Error('E-posta veya şifre hatalı.');
  }
  return toPublicUser(row);
}

export async function updateProfile(db, userId, { fullName, email }) {
  const normalizedEmail = normalizeEmail(email);
  const taken = await db.getFirstAsync('SELECT id FROM users WHERE email = ? AND id != ?', [
    normalizedEmail,
    userId,
  ]);
  if (taken) throw new Error('Bu e-posta adresi başka bir hesapta kullanılıyor.');
  await db.runAsync('UPDATE users SET full_name = ?, email = ? WHERE id = ?', [
    fullName.trim(),
    normalizedEmail,
    userId,
  ]);
  return findUserById(db, userId);
}

// Hesap şifresini doğrular (ör. Birikim bölümünün kilidini açmak için).
export async function checkUserPassword(db, userId, password) {
  if (!password) return false;
  return (await passwordMatches(db, userId, password)) === true;
}

export async function changePassword(db, userId, { currentPassword, newPassword }) {
  const ok = await passwordMatches(db, userId, currentPassword);
  if (ok === null) throw new Error('Kullanıcı bulunamadı.');
  if (!ok) throw new Error('Mevcut şifre hatalı.');
  const salt = generateSalt();
  const passwordHash = await hashPassword(newPassword, salt);
  await db.runAsync('UPDATE users SET password_hash = ?, salt = ? WHERE id = ?', [passwordHash, salt, userId]);
}

// Kullanıcıyı ve ona ait tüm verileri siler (tablolar ON DELETE CASCADE ile bağlı).
export async function deleteUser(db, userId, password) {
  const ok = await passwordMatches(db, userId, password);
  if (ok === null) return;
  if (!ok) throw new Error('Şifre hatalı.');
  await db.runAsync('DELETE FROM users WHERE id = ?', [userId]);
}

export async function getUserSettings(db, userId) {
  return db.getFirstAsync('SELECT theme, pattern, accent FROM user_settings WHERE user_id = ?', [
    userId,
  ]);
}

export async function updateUserSettings(db, userId, { theme, pattern, accent }) {
  await db.runAsync(
    `INSERT INTO user_settings (user_id, theme, pattern, accent) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       theme = excluded.theme, pattern = excluded.pattern, accent = excluded.accent`,
    [userId, theme, pattern, accent ?? null]
  );
}

// ---- Parmak izi / Face ID ----

export async function getBiometricEnabled(db, userId) {
  const row = await db.getFirstAsync('SELECT biometric_enabled FROM user_settings WHERE user_id = ?', [
    userId,
  ]);
  return row?.biometric_enabled === 1;
}

// Cihazın parmak izi/yüz verisi tek bir kişiye ait olduğundan özellik bu cihazda
// aynı anda yalnızca bir hesapta açık olabilir; açılınca diğer hesaplarda kapatılır.
export async function setBiometricEnabled(db, userId, enabled) {
  await db.withTransactionAsync(async () => {
    if (enabled) {
      await db.runAsync('UPDATE user_settings SET biometric_enabled = 0 WHERE user_id != ?', [userId]);
    }
    await db.runAsync(
      `INSERT INTO user_settings (user_id, biometric_enabled) VALUES (?, ?)
       ON CONFLICT(user_id) DO UPDATE SET biometric_enabled = excluded.biometric_enabled`,
      [userId, enabled ? 1 : 0]
    );
  });
}

// ---- Sabit gider hatırlatmaları ----

export async function getReminderSettings(db, userId) {
  const row = await db.getFirstAsync(
    'SELECT reminders_enabled, reminder_days_before FROM user_settings WHERE user_id = ?',
    [userId]
  );
  return {
    enabled: row?.reminders_enabled === 1,
    daysBefore: row?.reminder_days_before ?? 1,
  };
}

export async function updateReminderSettings(db, userId, { enabled, daysBefore }) {
  await db.runAsync(
    `INSERT INTO user_settings (user_id, reminders_enabled, reminder_days_before) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       reminders_enabled = excluded.reminders_enabled,
       reminder_days_before = excluded.reminder_days_before`,
    [userId, enabled ? 1 : 0, daysBefore]
  );
}
