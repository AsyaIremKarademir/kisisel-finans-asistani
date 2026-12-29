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

  // 5: Sabit gider hatırlatma bildirimleri
  `
  ALTER TABLE user_settings ADD COLUMN reminders_enabled INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE user_settings ADD COLUMN reminder_days_before INTEGER NOT NULL DEFAULT 1;
  `,

  // 6: Kalan paradan birikime ayrılan tutarlar
  `
  CREATE TABLE IF NOT EXISTS savings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    month TEXT NOT NULL,
    amount REAL NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_savings_user_month ON savings (user_id, month);
  `,

  // 7: Parmak izi / Face ID ile giriş ve birikim kilidi
  `
  ALTER TABLE user_settings ADD COLUMN biometric_enabled INTEGER NOT NULL DEFAULT 0;
  `,

  // 8: Harcamaya eklenen fiş / fatura fotoğrafı (documents/receipts içindeki dosya adı)
  `
  ALTER TABLE expenses ADD COLUMN receipt_file TEXT;
  `,

  // 9: "Almadan önce beklet" listesi (alanların anlamı için bkz. wishlistRepository.js)
  `
  CREATE TABLE IF NOT EXISTS wishlist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    kind TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'bekliyor',
    ask_at INTEGER,
    decided_at INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_wishlist_user_status ON wishlist (user_id, status);
  `,

  // 10: Vazgeçilen istekten gelen birikimin hangi isteğe ait olduğu
  `
  ALTER TABLE savings ADD COLUMN wish_id INTEGER REFERENCES wishlist(id) ON DELETE SET NULL;
  `,

  // 11: Taksitli alışverişler (aylık taksitler plandan hesaplanır, bkz. utils/installments.js)
  `
  CREATE TABLE IF NOT EXISTS installments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    total_amount REAL NOT NULL,
    installment_count INTEGER NOT NULL,
    first_month TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'kredi',
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_installments_user ON installments (user_id);
  `,

  // 12: Taksitli alışverişte peşin ödenen tutar ve ödendiği ay (peşinat yoksa 0 ve NULL)
  `
  ALTER TABLE installments ADD COLUMN down_payment REAL NOT NULL DEFAULT 0;
  ALTER TABLE installments ADD COLUMN down_payment_month TEXT;
  `,
];

// Uygulamanın oluşturduğu tablolar (bağımlı olanlar önce).
const APP_TABLES = [
  'installments',
  'wishlist',
  'savings',
  'expenses',
  'fixed_expenses',
  'budgets',
  'user_settings',
  'rates_cache',
  'users',
];

// Cihazda eski/uyumsuz bir şemayla oluşmuş finans.db varsa (ör. users tablosunda
// email sütunu yoksa) CREATE TABLE IF NOT EXISTS tabloyu düzeltmez ve user_version
// ilerlediği için göçler de tekrar çalışmaz. Böyle bir tabloda hiçbir hesap
// açılamayacağından, tabloları silip göçleri baştan çalıştırmak güvenlidir.
async function resetIfSchemaIsStale(db) {
  const columns = await db.getAllAsync('PRAGMA table_info(users)');
  if (columns.length === 0) return;
  if (columns.some((c) => c.name === 'email')) return;

  await db.execAsync('PRAGMA foreign_keys = OFF;');
  for (const table of APP_TABLES) {
    await db.execAsync(`DROP TABLE IF EXISTS ${table};`);
  }
  await db.execAsync('PRAGMA user_version = 0; PRAGMA foreign_keys = ON;');
}

export async function migrateDbIfNeeded(db) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await resetIfSchemaIsStale(db);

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
