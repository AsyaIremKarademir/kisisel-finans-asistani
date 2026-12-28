// Yerel bildirimleri planlar: sabit giderler (kira, fatura...) için ödeme gününden önce,
// bekletme listesindeki istekler için 3 günlük bekleme süresi dolunca.
// Bildirimler sunucusuz, cihazda zamanlanır (expo-notifications, DATE tetikleyicisi).
//
// Her eşitlemede önceki tüm planlar silinir ve önümüzdeki birkaç ayın bildirimleri
// baştan kurulur. Böylece ayın gün sayısı (ör. 31'i olmayan aylar) ve kullanıcının
// gider/ayar değişiklikleri her zaman doğru yansır. Uygulama açıldıkça ileriye kayar.

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { listFixedExpenses } from '../db/budgetRepository';
import { getReminderSettings } from '../db/userRepository';
import { listWaitingWishes } from '../db/wishlistRepository';
import { formatMoney } from '../utils/money';

const CHANNEL_ID = 'sabit-giderler';
const WISH_CHANNEL_ID = 'bekletme-listesi';
const REMINDER_HOUR = 10; // Bildirim saati (10:00)
const WISH_HOURS = { from: 9, to: 22 }; // İstek bildirimleri yalnızca bu saatler arasında gelir
const MONTHS_AHEAD = 3;
const MAX_SCHEDULED = 60; // iOS en fazla 64 bekleyen yerel bildirim tutar

export const REMINDER_DAY_OPTIONS = [0, 1, 2, 3];

export const remindersSupported = Platform.OS !== 'web';

let handlerSet = false;

// Uygulama açıkken gelen bildirimler de banner olarak gösterilsin.
function ensureHandler() {
  if (handlerSet) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Sabit gider hatırlatmaları',
    importance: AndroidImportance.HIGH,
  });
  await Notifications.setNotificationChannelAsync(WISH_CHANNEL_ID, {
    name: 'Bekletme listesi',
    importance: AndroidImportance.HIGH,
  });
}

// İzin varsa true döner; yoksa (ve sorulabiliyorsa) kullanıcıya sorar.
export async function requestReminderPermission() {
  if (!remindersSupported) return false;
  // Android 13+ izin penceresi ancak bir kanal oluşturulduktan sonra çıkar.
  await ensureChannels();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function whenText(daysBefore) {
  if (daysBefore === 0) return 'bugün';
  if (daysBefore === 1) return 'yarın';
  return `${daysBefore} gün sonra`;
}

// Önümüzdeki aylardaki ödeme günlerinden hatırlatma zamanlarını hesaplar.
function buildReminderSchedule(fixedExpenses, daysBefore, now = new Date()) {
  const items = [];
  for (const expense of fixedExpenses) {
    if (!expense.dueDay) continue;
    for (let i = 0; i < MONTHS_AHEAD; i += 1) {
      const year = now.getFullYear();
      const monthIndex = now.getMonth() + i;
      const first = new Date(year, monthIndex, 1);
      const day = Math.min(expense.dueDay, daysInMonth(first.getFullYear(), first.getMonth()));
      const dueDate = new Date(first.getFullYear(), first.getMonth(), day);
      const fireAt = new Date(
        dueDate.getFullYear(),
        dueDate.getMonth(),
        dueDate.getDate() - daysBefore,
        REMINDER_HOUR,
        0,
        0
      );
      if (fireAt > now) items.push({ expense, dueDate, fireAt });
    }
  }
  return items;
}

// Süre gece dolduysa bildirimi sabaha erteler.
function wishFireAt(askAt) {
  const date = new Date(askAt);
  if (date.getHours() >= WISH_HOURS.to) date.setDate(date.getDate() + 1);
  else if (date.getHours() >= WISH_HOURS.from) return date;
  date.setHours(WISH_HOURS.from, 0, 0, 0);
  return date;
}

async function fixedExpenseNotifications(db, userId) {
  const settings = await getReminderSettings(db, userId);
  if (!settings.enabled) return [];
  const fixed = await listFixedExpenses(db, userId);
  const when = whenText(settings.daysBefore);
  return buildReminderSchedule(fixed, settings.daysBefore).map(({ expense, dueDate, fireAt }) => ({
    fireAt,
    channelId: CHANNEL_ID,
    content: {
      title: `${expense.name} ödemesi ${when}`,
      body: `${formatMoney(expense.amount)} · Son gün ${dueDate.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long',
      })}`,
      data: { fixedExpenseId: expense.id },
    },
  }));
}

async function wishNotifications(db, userId, now = new Date()) {
  const wishes = await listWaitingWishes(db, userId);
  return wishes
    .filter((w) => w.kind === 'istek')
    .map((w) => ({
      fireAt: wishFireAt(w.askAt),
      channelId: WISH_CHANNEL_ID,
      content: {
        title: `${w.title}: hâlâ istiyor musun? 🤔`,
        body: '3 gün doldu! Beklet sekmesinden kararını ver.',
        data: { wishId: w.id },
      },
    }))
    .filter((n) => n.fireAt > now);
}

async function cancelAllReminders() {
  if (!remindersSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

// Eşitlemeler sırayla çalışır; aynı anda iki eşitleme bildirimleri çift kurmasın.
let queue = Promise.resolve();

// Giriş yapmış kullanıcının sabit giderlerine ve isteklerine göre bildirimleri yeniden kurar.
export function syncReminders(db, userId) {
  if (!remindersSupported) return Promise.resolve();
  queue = queue.then(() => runSync(db, userId));
  return queue;
}

async function runSync(db, userId) {
  try {
    ensureHandler();
    await cancelAllReminders();
    if (!userId) return;

    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) return;
    await ensureChannels();

    const planned = [
      ...(await fixedExpenseNotifications(db, userId)),
      ...(await wishNotifications(db, userId)),
    ];
    planned.sort((a, b) => a.fireAt - b.fireAt);

    for (const { fireAt, channelId, content } of planned.slice(0, MAX_SCHEDULED)) {
      await Notifications.scheduleNotificationAsync({
        content,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: fireAt,
          channelId,
        },
      });
    }
  } catch (e) {
    console.warn('Hatırlatmalar planlanamadı:', e);
  }
}
