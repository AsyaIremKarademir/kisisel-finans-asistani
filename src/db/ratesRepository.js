// İnternet yokken de son kurların görülebilmesi için son başarılı yanıt saklanır.

export async function getCachedRates(db) {
  const row = await db.getFirstAsync('SELECT payload, fetched_at FROM rates_cache WHERE id = 1');
  if (!row) return null;
  try {
    return { ...JSON.parse(row.payload), fetchedAt: row.fetched_at };
  } catch {
    return null;
  }
}

export async function saveRates(db, rates) {
  const fetchedAt = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO rates_cache (id, payload, fetched_at) VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, fetched_at = excluded.fetched_at`,
    [JSON.stringify(rates), fetchedAt]
  );
  return { ...rates, fetchedAt };
}
