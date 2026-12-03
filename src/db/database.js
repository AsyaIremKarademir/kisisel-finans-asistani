// SQLite veritabanı kurulumu ve sürüm tabanlı göç (migration) sistemi.
// Her yeni adımda tablo eklemek için MIGRATIONS dizisine yeni bir eleman eklenir;
// PRAGMA user_version hangi göçlerin çalıştığını takip eder.

export const DATABASE_NAME = 'finans.db';

const MIGRATIONS = [
  // 1: Kullanıcılar ve kişisel ayarlar
  `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS user_settings (
    user_id INTEGER PRIMARY KEY NOT NULL,
    theme TEXT NOT NULL DEFAULT 'gece',
    pattern TEXT NOT NULL DEFAULT 'duz',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  `,
];

export async function migrateDbIfNeeded(db) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync('PRAGMA user_version');
  let currentVersion = row?.user_version ?? 0;

  while (currentVersion < MIGRATIONS.length) {
    const sql = MIGRATIONS[currentVersion];
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
    });
    currentVersion += 1;
    await db.execAsync(`PRAGMA user_version = ${currentVersion}`);
  }
}
