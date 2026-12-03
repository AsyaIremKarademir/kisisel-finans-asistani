import { generateSalt, hashPassword, verifyPassword } from '../utils/password';

// Kullanıcı tablosuyla ilgili tüm veritabanı işlemleri.

function toPublicUser(row) {
  if (!row) return null;
  return { id: row.id, fullName: row.full_name, email: row.email, createdAt: row.created_at };
}

export async function findUserById(db, id) {
  const row = await db.getFirstAsync(
    'SELECT id, full_name, email, created_at FROM users WHERE id = ?',
    [id]
  );
  return toPublicUser(row);
}

export async function createUser(db, { fullName, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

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
  const row = await db.getFirstAsync('SELECT * FROM users WHERE email = ?', [
    email.trim().toLowerCase(),
  ]);
  if (!row) {
    throw new Error('E-posta veya şifre hatalı.');
  }
  const ok = await verifyPassword(password, row.salt, row.password_hash);
  if (!ok) {
    throw new Error('E-posta veya şifre hatalı.');
  }
  return toPublicUser(row);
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
