import { parseAmount } from './money';

// OCR ile okunan fiş / fatura yazısından harcama bilgilerini çıkarır.
// Sonuç: { title, amount, date ('YYYY-MM-DD'), category }; bulunamayan alan null olur.
// Okunan bilgiler kullanıcıya formda gösterilip onaylatıldığı için tahminler
// "en olası" olanı seçer; kesin olmayan durumda alan boş bırakılır.

// Türkçe harfleri sadeleştirip büyük harfe çevirir. OCR "Ş" yerine "S" okuyabildiği
// için anahtar kelimeler hep bu sade biçimle karşılaştırılır.
function normalize(text) {
  return text
    .toLocaleUpperCase('tr-TR')
    .replace(/İ/g, 'I')
    .replace(/Ş/g, 'S')
    .replace(/Ğ/g, 'G')
    .replace(/Ü/g, 'U')
    .replace(/Ö/g, 'O')
    .replace(/Ç/g, 'C')
    .replace(/\s+/g, ' ')
    .trim();
}

function toLines(text) {
  return text
    .split(/\r?\n/)
    .map((raw) => ({ raw: raw.replace(/\t/g, ' ').trim(), norm: normalize(raw) }))
    .filter((l) => l.raw);
}

// ---------- Tutar ----------

// "247,40", "1.247,40", "1 247,40", "*247.40" gibi, kuruş kısmı iki haneli tutarlar.
const AMOUNT_RE = /(\d{1,3}(?:[.\s]\d{3})+|\d+)[.,]\d{2}(?!\d)/g;

function amountsIn(line) {
  const found = [];
  // "07.02.2027" gibi bir tarihin başı 7,02 TL sanılmasın diye tarihler önce çıkarılır.
  for (const match of line.replace(DATE_RE, ' | ').matchAll(AMOUNT_RE)) {
    const value = parseAmount(match[0].replace(/\s/g, ''));
    if (value && value > 0) found.push(value);
  }
  return found;
}

// Öncelik sırasına göre toplam tutarı gösteren ifadeler.
const TOTAL_KEYWORDS = [
  /ODENECEK (TOPLAM )?TUTAR/,
  /FATURA (TOPLAM )?TUTARI/,
  /GENEL TOPLAM/,
  /TOPLAM TUTAR/,
  /\bTOPLAM\b/,
  /\bTUTAR\b/,
];
// Toplam gibi görünen ama toplam olmayan satırlar.
const NOT_TOTAL = /ARA ?TOPLAM|TOP ?KDV|TOPLAM KDV|KDV TOPLAM|INDIRIM|PARA ?USTU|NAKIT|ALINAN|KDV ?%/;
// En büyük tutar seçilirken atlanacak satırlar (müşterinin verdiği para vb.).
const NOT_FALLBACK = /PARA ?USTU|NAKIT|ALINAN|ODENEN|BAKIYE|PUAN/;

function findAmount(lines) {
  for (const keyword of TOTAL_KEYWORDS) {
    for (let i = 0; i < lines.length; i++) {
      const { raw, norm } = lines[i];
      if (!keyword.test(norm) || NOT_TOTAL.test(norm)) continue;
      // Tutar aynı satırda ya da (tablo biçiminde) hemen alt satırda olur.
      const sameLine = amountsIn(raw);
      if (sameLine.length) return sameLine[sameLine.length - 1];
      const next = lines[i + 1];
      if (next) {
        const below = amountsIn(next.raw);
        if (below.length) return below[0];
      }
    }
  }
  // Anahtar kelime yoksa fişteki en büyük tutar genelde toplamdır.
  const all = lines.filter((l) => !NOT_FALLBACK.test(l.norm)).flatMap((l) => amountsIn(l.raw));
  return all.length ? Math.max(...all) : null;
}

// ---------- Tarih ----------

const DATE_RE = /\b(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})\b/g;
// Ödeme tarihi değil, sayaç okuma / dönem gibi başka bir anlam taşıyan tarihler.
const NOT_SPENT_DATE = /SON ODEME|OKUMA|DONEM|ONCEKI|SONRAKI|VADE|BASLANGIC|BITIS/;

function toDateKey(d, m, y) {
  const year = y.length === 2 ? 2000 + Number(y) : Number(y);
  const month = Number(m);
  const day = Number(d);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return { key: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`, date };
}

// Gelecekteki ya da bir yıldan eski tarihler büyük ihtimalle yanlış okunmuştur.
function isPlausible(date, now) {
  const oneYearAgo = new Date(now);
  oneYearAgo.setFullYear(now.getFullYear() - 1);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  return date >= oneYearAgo && date <= endOfToday;
}

function findDate(lines, now) {
  const candidates = [];
  lines.forEach(({ raw, norm }) => {
    for (const match of raw.matchAll(DATE_RE)) {
      const parsed = toDateKey(match[1], match[2], match[3]);
      if (!parsed || !isPlausible(parsed.date, now)) continue;
      let score = 0;
      if (/TARIH/.test(norm)) score += 2;
      if (NOT_SPENT_DATE.test(norm)) score -= 3;
      candidates.push({ key: parsed.key, score });
    }
  });
  if (!candidates.length) return null;
  // En yüksek puanlı; eşitlikte fişte ilk geçen tarih.
  const best = candidates.reduce((a, b) => (b.score > a.score ? b : a));
  return best.score >= 0 ? best.key : null;
}

// ---------- Kategori ve başlık ----------

// Sıra önemli: fatura ifadeleri market adlarından önce denenir.
const CATEGORY_RULES = [
  {
    category: 'fatura',
    title: 'Doğalgaz faturası',
    re: /DOGAL ?GAZ|IGDAS|BASKENTGAZ|IZMIRGAZ|BURSAGAZ|AKSAGAZ|ENERYA|AGDAS|ESGAZ|GAZDAS/,
  },
  {
    category: 'fatura',
    title: 'Su faturası',
    re: /\bISKI\b|\bASKI\b|\bIZSU\b|\bBUSKI\b|\bASAT\b|\bMASKI\b|\bKOSKI\b|SU VE KANALIZASYON|SU FATURA|ATIK ?SU/,
  },
  {
    category: 'fatura',
    title: 'Elektrik faturası',
    re: /ELEKTRIK|ENERJISA|CK ENERJI|\bBEDAS\b|AYEDAS|\bKWH\b|GEDIZ|BASKENT EDAS|ULUDAG ELEKTRIK/,
  },
  {
    category: 'fatura',
    title: 'İnternet / telefon faturası',
    re: /TURK ?TELEKOM|TURKCELL|VODAFONE|SUPERONLINE|TTNET|INTERNET HIZMET|FIBER/,
  },
  {
    category: 'market',
    re: /MIGROS|\bBIM\b|\bA ?101\b|\bSOK\b|CARREFOUR|MACROCENTER|\bMETRO\b|HAKMAR|TARIM KREDI|\bFILE\b|ONUR MARKET|KIM MARKET|MARKET|BAKKAL|MANAV|SUPERMARKET/,
  },
  { category: 'saglik', re: /ECZANE|\bECZ\b|HASTANE|KLINIK|SAGLIK/ },
  { category: 'ulasim', re: /AKARYAKIT|\bOPET\b|SHELL|PETROL OFISI|\bBP\b|TOTALENERGIES|BENZIN|MOTORIN|OTOPARK|\bTAKSI\b/ },
  { category: 'yemek', re: /RESTORAN|RESTAURANT|LOKANTA|\bCAFE\b|\bKAFE\b|BURGER|PIZZA|KEBAP|DONER|STARBUCKS|PASTANE|FIRIN|SIMIT/ },
  { category: 'giyim', re: /LC ?WAIKIKI|DEFACTO|KOTON|\bZARA\b|\bMAVI\b|\bH ?& ?M\b|TEKSTIL|GIYIM/ },
  { category: 'eglence', re: /SINEMA|CINEMA|TIYATRO|KONSER/ },
];

// Fişin üstündeki firma adında atılacak şirket ekleri.
const COMPANY_SUFFIX = /\b(A\.? ?S\.?|LTD\.?|STI\.?|TIC\.?|TICARET|SAN\.?|SANAYI|VE|PAZARLAMA|MAGAZA\w*|BIRLESIK|GIDA)\b.*$/;
// Başlık olamayacak satırlar.
const NOT_TITLE = /TARIH|SAAT|FIS|FATURA NO|\bTEL\b|V\.? ?D|VKN|VERGI|MERSIS|ADRES|\bNO\b|E-ARSIV|HOSGELDINIZ|TESEKKUR/;

// OCR çoğu zaman "İ" yerine düz "I" okur. Yazıda Türkçe harf yoksa Türkçe kurallarla
// küçültmek "BIM" → "Bım" gibi yanlış sonuç verir; bu durumda genel kurallar kullanılır.
function toTitleCase(text) {
  const locale = /[İŞĞÜÖÇışğüöç]/.test(text) ? 'tr-TR' : 'en-US';
  return text
    .toLocaleLowerCase(locale)
    .replace(/(^|\s)(\S)/g, (_, space, ch) => space + ch.toLocaleUpperCase(locale));
}

function findTitle(lines) {
  for (const { raw, norm } of lines.slice(0, 6)) {
    if (NOT_TITLE.test(norm)) continue;
    const letters = norm.replace(/[^A-Z]/g, '');
    if (letters.length < 3 || letters.length < norm.replace(/\s/g, '').length / 2) continue;
    // Firma adını şirket eklerinden ayır: "MİGROS TİCARET A.Ş." → "Migros"
    const cutAt = norm.search(COMPANY_SUFFIX);
    const words = raw.split(/\s+/);
    const keep = cutAt > 0 ? norm.slice(0, cutAt).trim().split(' ').length : words.length;
    const name = words.slice(0, keep).join(' ').replace(/[^\p{L}\d&' -]/gu, '').trim();
    if (name.length >= 3) return toTitleCase(name).slice(0, 40);
  }
  return null;
}

export function parseReceipt(text, now = new Date()) {
  const lines = toLines(text ?? '');
  if (!lines.length) return { title: null, amount: null, date: null, category: null };

  const fullText = lines.map((l) => l.norm).join('\n');
  const rule = CATEGORY_RULES.find((r) => r.re.test(fullText));

  return {
    title: rule?.title ?? findTitle(lines),
    amount: findAmount(lines),
    date: findDate(lines, now),
    category: rule?.category ?? null,
  };
}
