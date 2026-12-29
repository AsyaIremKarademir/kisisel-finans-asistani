// "Almadan önce beklet" listesinin hesapları ve eğlenceli metinleri.

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export const WAIT_DAYS = 3;
export const WAIT_MS = WAIT_DAYS * DAY_MS;

// Tam zamanlı çalışmada bir ayın karşılığı 225 saattir (30 gün × 7,5 saat).
const MONTHLY_WORK_HOURS = 225;
const DAILY_WORK_HOURS = 7.5;

// Tutarın kaç saatlik çalışmaya denk geldiği. Gelir bilinmiyorsa null.
export function workHours(amount, monthlyIncome) {
  if (!monthlyIncome || monthlyIncome <= 0) return null;
  return amount / (monthlyIncome / MONTHLY_WORK_HOURS);
}

// 0.5 → "30 dakika", 5.25 → "5 saat 15 dk", 40 → "40 saat"
export function formatWorkHours(hours) {
  const totalMinutes = Math.max(1, Math.round(hours * 60));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} dakika`;
  // Uzun sürelerde dakikanın anlamı kalmaz
  if (m === 0 || h >= 10) return `${Math.round(totalMinutes / 60).toLocaleString('tr-TR')} saat`;
  return `${h} saat ${m} dk`;
}

// Bir iş gününü aşan süreler için "≈ 5,3 iş günü"; kısa sürelerde null.
export function formatWorkDays(hours) {
  if (hours <= DAILY_WORK_HOURS) return null;
  const days = (hours / DAILY_WORK_HOURS).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  return `≈ ${days} iş günü`;
}

export function workComment(hours) {
  if (hours < 1) return 'Bir çay molası kadar ☕';
  if (hours < 4) return 'Bir film maratonu kadar 🍿';
  if (hours <= DAILY_WORK_HOURS) return 'Neredeyse koca bir mesai 😮';
  if (hours <= DAILY_WORK_HOURS * 5) return 'Alarmı birkaç sabah daha kuracaksın ⏰';
  if (hours <= MONTHLY_WORK_HOURS) return 'Haftalarca pazartesi sendromu 🥲';
  return 'Bir aylık maaştan fazlası, derin nefes al 🫠';
}

export function isWishDue(wish, now) {
  return wish.kind === 'istek' && wish.askAt <= now;
}

// Bekleme süresinin ne kadarı doldu (0-1)
export function waitRatio(wish, now) {
  return 1 - (wish.askAt - now) / WAIT_MS;
}

export function formatTimeLeft(ms) {
  const totalMinutes = Math.max(1, Math.ceil(ms / MINUTE_MS));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return hours > 0 ? `${days} gün ${hours} saat` : `${days} gün`;
  if (hours > 0) return `${hours} saat`;
  return `${minutes} dakika`;
}

// Vazgeçilen istek sayısına göre kullanıcının rütbesi. Görseli emoji ya da icon (Ionicons)
const RANKS = [
  { min: 0, emoji: '🐣', title: 'Çaylak bekletici' },
  { min: 1, icon: 'wallet', title: 'Cüzdan dostu' },
  { min: 3, emoji: '🥷', title: 'Dürtü ninjası' },
  { min: 7, emoji: '🧙', title: 'Sabır büyücüsü' },
  { min: 15, emoji: '🐉', title: 'Hazine ejderhası' },
];

export function rescueRank(count) {
  const index = RANKS.findLastIndex((r) => count >= r.min);
  const next = RANKS[index + 1];
  return {
    ...RANKS[index],
    next: next ? { title: next.title, remaining: next.min - count } : null,
    // Sıradaki rütbeye giden yolun ne kadarı bitti (0-1)
    progress: next ? (count - RANKS[index].min) / (next.min - RANKS[index].min) : 1,
  };
}
