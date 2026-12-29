// Para ve tarih yardımcıları (Türkçe biçim).

const currencyFormatter = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMoney(value) {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}

// Kuruşa yuvarlar; toplama sırasında oluşan 0,0000001 gibi farkları temizler.
export function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

// Kur değeri: küçük değerlerde 4, büyüklerde 2 ondalık. currency 'USD' ise $ ile gösterilir.
export function formatRate(value, { currency = 'TRY', digits } = {}) {
  if (value === null || value === undefined) return '—';
  const fractionDigits = digits ?? (value < 100 ? 4 : 2);
  const formatted = value.toLocaleString('tr-TR', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
  return currency === 'USD' ? `$${formatted}` : `₺${formatted}`;
}

// Günlük değişim yüzdesinin mutlak değeri: -0.534 → "0,53"
export function formatChangePct(value) {
  return Math.abs(value).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
}

// "1.250,50" / "1250.50" / "1250" gibi girişleri sayıya çevirir. Geçersizse null döner.
export function parseAmount(text) {
  if (text === null || text === undefined) return null;
  let s = String(text).trim().replace(/\s|₺|TL/gi, '').replace(/,$/, '');
  if (!s) return null;

  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  if (hasComma && hasDot) {
    // Türkçe biçim: nokta binlik ayırıcı, virgül ondalık
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    s = s.replace(',', '.');
  } else if (hasDot && /^\d{1,3}(\.\d{3})+$/.test(s)) {
    // "1.250" → binlik ayırıcı
    s = s.replace(/\./g, '');
  }

  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const value = Number(s);
  return Number.isFinite(value) ? value : null;
}

function groupThousands(digits) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// Tutar alanına yazılan metni yazarken biçimlendirir: "2000" → "2.000",
// "1250000,5" → "1.250.000,5". Ondalık ayırıcı virgüldür; klavye nokta
// gönderirse (sonda yazılan ".") virgül olarak kabul edilir. En fazla 2 ondalık.
export function formatAmountInput(text) {
  let s = String(text ?? '').replace(/[^\d.,]/g, '');
  if (!s.includes(',') && s.endsWith('.')) s = `${s.slice(0, -1)},`;

  const commaIndex = s.indexOf(',');
  const hasComma = commaIndex !== -1;
  let intPart = (hasComma ? s.slice(0, commaIndex) : s).replace(/\D/g, '');
  const decPart = hasComma ? s.slice(commaIndex + 1).replace(/\D/g, '').slice(0, 2) : '';

  intPart = intPart.replace(/^0+(?=\d)/, '');
  if (hasComma && !intPart) intPart = '0';

  return groupThousands(intPart) + (hasComma ? `,${decPart}` : '');
}

// Sayıyı düzenleme alanında gösterilecek metne çevirir: 1250.5 → "1.250,50", 2000 → "2.000"
export function amountToInput(value) {
  if (value === null || value === undefined) return '';
  const [intPart, decPart] = value.toFixed(2).split('.');
  return groupThousands(intPart) + (decPart === '00' ? '' : `,${decPart}`);
}

const MONTH_NAMES = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

function pad(n) {
  return String(n).padStart(2, '0');
}

export function currentMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function shiftMonth(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return currentMonthKey(d);
}

export function formatMonth(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function formatDay(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return `${d} ${MONTH_NAMES[m - 1]}${y !== new Date().getFullYear() ? ` ${y}` : ''}`;
}

export function daysInMonth(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

// Date → "YYYY-AA-GG"
export function dayKey(date) {
  return `${currentMonthKey(date)}-${pad(date.getDate())}`;
}

// "Bugün", "Dün" ya da "12 Aralık"
export function formatRelativeDay(key, now = new Date()) {
  if (key === dayKey(now)) return 'Bugün';
  if (key === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return 'Dün';
  return formatDay(key);
}
