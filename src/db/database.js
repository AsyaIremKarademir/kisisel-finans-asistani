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

  // 2: Aylık bütçe, sabit giderler ve tek seferlik harcamalar
  `
  CREATE TABLE IF NOT EXISTS budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    month TEXT NOT NULL,
    income REAL NOT NULL DEFAULT 0,
    UNIQUE (user_id, month),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS fixed_expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL DEFAULT 'diger',
    due_day INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    month TEXT NOT NULL,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL DEFAULT 'diger',
    spent_on TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_expenses_user_month ON expenses (user_id, month);
  CREATE INDEX IF NOT EXISTS idx_fixed_user ON fixed_expenses (user_id);
  `,

  // 3: Döviz / altın kurları için çevrimdışı önbellek
  `
  CREATE TABLE IF NOT EXISTS rates_cache (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    payload TEXT NOT NULL,
    fetched_at TEXT NOT NULL
  );
  `,

  // 4: Kullanıcıya özel vurgu rengi
  `
  ALTER TABLE user_settings ADD COLUMN accent TEXT;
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
