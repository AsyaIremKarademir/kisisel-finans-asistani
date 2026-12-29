// Günlük döviz ve altın kurları.
// Birincil kaynak: finans.truncgil.com (alış/satış ve günlük değişim içerir).
// Yedek kaynak: open.er-api.com (döviz) + gold-api.com (ons altın → gram altın hesaplanır).

const PRIMARY_URL = 'https://finans.truncgil.com/today.json';
const FALLBACK_FX_URL = 'https://open.er-api.com/v6/latest/TRY';
const FALLBACK_GOLD_URL = 'https://api.gold-api.com/price/XAU';

const GRAMS_PER_OUNCE = 31.1034768;

// Ekranda gösterilecek kalemler ve sırası
const RATE_DEFS = [
  { key: 'USD', label: 'Amerikan Doları', short: 'USD', group: 'doviz', flag: '🇺🇸' },
  { key: 'EUR', label: 'Euro', short: 'EUR', group: 'doviz', flag: '🇪🇺' },
  { key: 'GBP', label: 'İngiliz Sterlini', short: 'GBP', group: 'doviz', flag: '🇬🇧' },
  { key: 'CHF', label: 'İsviçre Frangı', short: 'CHF', group: 'doviz', flag: '🇨🇭' },
  { key: 'JPY', label: 'Japon Yeni', short: 'JPY', group: 'doviz', flag: '🇯🇵' },
  { key: 'SAR', label: 'Suudi Riyali', short: 'SAR', group: 'doviz', flag: '🇸🇦' },
  { key: 'gram-altin', label: 'Gram Altın', short: 'Gram', group: 'altin' },
  { key: 'ceyrek-altin', label: 'Çeyrek Altın', short: 'Çeyrek', group: 'altin' },
  { key: 'yarim-altin', label: 'Yarım Altın', short: 'Yarım', group: 'altin' },
  { key: 'tam-altin', label: 'Tam Altın', short: 'Tam', group: 'altin' },
  { key: 'cumhuriyet-altini', label: 'Cumhuriyet Altını', short: 'Cumhuriyet', group: 'altin' },
  { key: '22-ayar-bilezik', label: '22 Ayar Bilezik (gr)', short: '22 Ayar', group: 'altin' },
  { key: 'ons', label: 'Ons Altın ($)', short: 'Ons', group: 'altin', currency: 'USD' },
  { key: 'gumus', label: 'Gümüş (gr)', short: 'Gümüş', group: 'altin' },
];

// "6.100,67" / "$3.728,25" / "%-0,03" → sayı
function parseTrNumber(text) {
  if (typeof text === 'number') return text;
  if (!text) return null;
  const cleaned = String(text).replace(/[^0-9,.-]/g, '').replace(/\./g, '').replace(',', '.');
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

async function fetchJson(url, { timeoutMs = 10000, bustCache = true } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  // Truncgil yanıtı 10 yıllık Cache-Control ile geliyor; React Native'in HTTP önbelleği
  // aynı URL için eski yanıtı döndürmesin diye her istekte benzersiz bir parametre eklenir.
  // Gold-API bilmediği parametrede 404 döndürdüğü için orada bustCache kapatılır.
  const separator = url.includes('?') ? '&' : '?';
  const freshUrl = bustCache ? `${url}${separator}_=${Date.now()}` : url;
  try {
    const res = await fetch(freshUrl, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json', 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPrimary() {
  const data = await fetchJson(PRIMARY_URL);
  const items = RATE_DEFS.map((def) => {
    const raw = data[def.key];
    if (!raw) return null;
    return {
      ...def,
      buy: parseTrNumber(raw['Alış']),
      sell: parseTrNumber(raw['Satış']),
      changePct: parseTrNumber(raw['Değişim']),
    };
  }).filter((x) => x && x.sell !== null);

  if (items.length === 0) throw new Error('Kur verisi boş geldi.');
  return {
    source: 'Truncgil Finans',
    updatedAt: data.Update_Date ? data.Update_Date.replace(' ', 'T') : new Date().toISOString(),
    items,
  };
}

async function fetchFallback() {
  const [fx, gold] = await Promise.all([
    fetchJson(FALLBACK_FX_URL),
    fetchJson(FALLBACK_GOLD_URL, { bustCache: false }).catch(() => null),
  ]);
  if (fx.result !== 'success') throw new Error('Yedek kur kaynağı yanıt vermedi.');

  // API 1 TRY'nin karşılığını verir; 1 birim dövizin TL karşılığı = 1 / oran
  const tryPer = (code) => (fx.rates[code] ? 1 / fx.rates[code] : null);
  const items = RATE_DEFS.filter((d) => d.group === 'doviz')
    .map((def) => {
      const value = tryPer(def.key);
      return value ? { ...def, buy: value, sell: value, changePct: null } : null;
    })
    .filter(Boolean);

  const usd = tryPer('USD');
  if (gold?.price && usd) {
    const gram = (gold.price / GRAMS_PER_OUNCE) * usd;
    const gramDef = RATE_DEFS.find((d) => d.key === 'gram-altin');
    const onsDef = RATE_DEFS.find((d) => d.key === 'ons');
    items.push({ ...gramDef, buy: gram, sell: gram, changePct: null });
    items.push({ ...onsDef, buy: gold.price, sell: gold.price, changePct: null });
  }

  return {
    source: 'ExchangeRate-API / Gold-API',
    updatedAt: new Date(fx.time_last_update_unix * 1000).toISOString(),
    items,
  };
}

export async function fetchRates() {
  try {
    return await fetchPrimary();
  } catch (primaryError) {
    console.warn('Birincil kur kaynağı başarısız, yedeğe geçiliyor:', primaryError.message);
    return fetchFallback();
  }
}
