// İnternet yokken de son kurların görülebilmesi için son başarılı yanıt saklanır.

export async function getCachedRates(db) {
  const row = await db.getFirstAsync('SELECT payload FROM rates_cache WHERE id = 1');
  if (!row) return null;
  try {
    return JSON.parse(row.payload);
  } catch {
    return null;
  }
}

export async function saveRates(db, rates) {
  await db.runAsync(
    `INSERT INTO rates_cache (id, payload, fetched_at) VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, fetched_at = excluded.fetched_at`,
    [JSON.stringify(rates), new Date().toISOString()]
  );
  return rates;
}
