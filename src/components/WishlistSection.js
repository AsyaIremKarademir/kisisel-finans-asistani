import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from './Card';
import Button from './Button';
import IconBadge from './IconBadge';
import ProgressBar from './ProgressBar';
import SectionHeader from './SectionHeader';
import WishFormSheet from './WishFormSheet';
import RescueCelebration from './RescueCelebration';
import { useAppTheme } from '../context/ThemeContext';
import {
  addWish,
  deleteWish,
  markWishBought,
  rescueWish,
  restoreWish,
  snoozeWish,
} from '../db/wishlistRepository';
import { requestReminderPermission, syncReminders } from '../services/reminderService';
import { formatMoney } from '../utils/money';
import {
  formatTimeLeft,
  formatWorkDays,
  formatWorkHours,
  isWishDue,
  rescueRank,
  WAIT_DAYS,
  waitRatio,
  workComment,
  workHours,
} from '../utils/wishlist';
import { radius, spacing } from '../theme/themes';

const RESCUED_PREVIEW = 5;

// Beklet sekmesinin içeriği. wishlist: useWishlist sonucu.
export default function WishlistSection({ db, userId, wishlist }) {
  const { colors } = useAppTheme();
  const { data, now, reload } = wishlist;
  const [formOpen, setFormOpen] = useState(false);
  const [celebrating, setCelebrating] = useState(null);
  const [showAllRescued, setShowAllRescued] = useState(false);
  const busy = useRef(false);

  if (!data) return <ActivityIndicator color={colors.primary} style={styles.loader} />;

  const { waiting, rescued, income } = data;
  const due = waiting.filter((w) => isWishDue(w, now));
  const wants = waiting.filter((w) => w.kind === 'istek' && !isWishDue(w, now));
  const needs = waiting.filter((w) => w.kind === 'ihtiyac');

  // Kaydı değiştirir, listeyi ve bildirimleri yeniler. Başarılıysa true döner.
  // İşlem sürerken gelen ikinci dokunuş yok sayılır; para iki kez aktarılmasın.
  async function run(action) {
    if (busy.current) return false;
    busy.current = true;
    try {
      await action();
    } catch (e) {
      Alert.alert('İşlem yapılamadı', e.message);
      return false;
    } finally {
      busy.current = false;
    }
    reload();
    syncReminders(db, userId);
    return true;
  }

  async function handleAdd(wish) {
    await addWish(db, userId, wish);
    setFormOpen(false);
    reload();
    // Süre dolunca haber verebilmek için izin iste; verilmezse soru yine burada görünür.
    if (wish.kind === 'istek') {
      try {
        await requestReminderPermission();
      } catch (e) {
        console.warn('Bildirim izni istenemedi:', e);
      }
      syncReminders(db, userId);
    }
  }

  async function rescue(wish) {
    let saved = 0;
    const ok = await run(async () => {
      saved = await rescueWish(db, userId, wish);
    });
    if (ok) setCelebrating({ ...wish, saved });
  }

  function buy(wish) {
    Alert.alert('Aldın mı?', `“${wish.title}” listeden çıkarılacak.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Evet, aldım', onPress: () => run(() => markWishBought(db, userId, wish.id)) },
    ]);
  }

  function stillWants(wish) {
    Alert.alert('Hâlâ istiyorsun demek 😏', `“${wish.title}” için ne yapalım?`, [
      { text: 'Kapat', style: 'cancel' },
      { text: `${WAIT_DAYS} gün daha beklet`, onPress: () => run(() => snoozeWish(db, userId, wish.id)) },
      { text: 'Aldım', onPress: () => run(() => markWishBought(db, userId, wish.id)) },
    ]);
  }

  function remove(wish) {
    Alert.alert('Listeden silinsin mi?', `“${wish.title}” silinecek, parası birikime geçmeyecek.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => run(() => deleteWish(db, userId, wish.id)) },
    ]);
  }

  function restore(wish) {
    Alert.alert('Fikrini mi değiştirdin?', `“${wish.title}” yeniden bekletme listesine alınacak. Birikime geçen parası kalan parana döner.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Listeye geri al', onPress: () => run(() => restoreWish(db, userId, wish.id)) },
    ]);
  }

  return (
    <>
      <RescuedCard rescued={rescued} income={income} />

      <Button title="Almadan önce beklet" onPress={() => setFormOpen(true)} style={styles.addButton} />

      {due.map((wish) => (
        <DueCard
          key={wish.id}
          wish={wish}
          income={income}
          onKeep={() => stillWants(wish)}
          onRescue={() => rescue(wish)}
        />
      ))}

      {waiting.length === 0 ? (
        <Card style={styles.empty}>
          <Text style={styles.emptyEmoji}>🛒💤</Text>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Sepetin mışıl mışıl uyuyor</Text>
          <Text style={[styles.muted, styles.center, { color: colors.textMuted }]}>
            {`Aklına bir şey takılınca hemen alma, buraya yaz. İstekleri ${WAIT_DAYS} gün sonra sana tekrar sorarız.`}
          </Text>
        </Card>
      ) : null}

      {wants.length > 0 ? (
        <>
          <SectionHeader title="✨ İstekler" subtitle="Bekleme odasındalar" />
          {wants.map((wish) => (
            <WantCard
              key={wish.id}
              wish={wish}
              income={income}
              now={now}
              onRescue={() => rescue(wish)}
              onRemove={() => remove(wish)}
            />
          ))}
        </>
      ) : null}
      {(wants.length > 0 || due.length > 0) && !income ? (
        <Text style={[styles.hint, { color: colors.textMuted }]}>
          Fiyatların kaç saatlik çalışmaya denk geldiğini görmek için Bütçe sekmesinden aylık gelirini gir.
        </Text>
      ) : null}

      {needs.length > 0 ? (
        <>
          <SectionHeader title="🧺 İhtiyaçlar" subtitle="Alana kadar burada bekler" />
          <Card>
            {needs.map((wish) => (
              <NeedRow key={wish.id} wish={wish} onBuy={() => buy(wish)} onRemove={() => remove(wish)} />
            ))}
          </Card>
        </>
      ) : null}

      {rescued.length > 0 ? (
        <>
          <SectionHeader title="🏆 Vazgeçtiklerin" subtitle="Geri almak için bir kayda dokun" />
          <Card>
            {(showAllRescued ? rescued : rescued.slice(0, RESCUED_PREVIEW)).map((wish) => (
              <Pressable
                key={wish.id}
                onPress={() => restore(wish)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
              >
                <Text style={[styles.flex, styles.rescuedTitle, { color: colors.textMuted }]} numberOfLines={1}>
                  {wish.title}
                </Text>
                <Text style={[styles.rowAmount, { color: colors.success }]}>+{formatMoney(wish.amount)}</Text>
              </Pressable>
            ))}
            {rescued.length > RESCUED_PREVIEW ? (
              <Pressable
                onPress={() => setShowAllRescued((v) => !v)}
                hitSlop={8}
                accessibilityRole="button"
                style={styles.more}
              >
                <Text style={[styles.linkText, { color: colors.primary }]}>
                  {showAllRescued ? 'Daha az göster' : `Tümünü göster (${rescued.length})`}
                </Text>
              </Pressable>
            ) : null}
          </Card>
        </>
      ) : null}

      <WishFormSheet
        visible={formOpen}
        income={income}
        onSubmit={handleAdd}
        onClose={() => setFormOpen(false)}
      />
      <RescueCelebration wish={celebrating} income={income} onClose={() => setCelebrating(null)} />
    </>
  );
}

function RescuedCard({ rescued, income }) {
  const { colors } = useAppTheme();
  const total = rescued.reduce((sum, w) => sum + w.amount, 0);
  const hours = total > 0 ? workHours(total, income) : null;
  const rank = rescueRank(rescued.length);

  return (
    <Card style={[styles.rescuedCard, { borderColor: colors.success }]}>
      <View style={styles.rescuedTop}>
        <Text style={styles.rankEmoji}>{rank.emoji}</Text>
        <View style={styles.flex}>
          <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Kurtarılan para</Text>
          <Text style={[styles.total, { color: colors.success }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(total)}
          </Text>
          <Text style={[styles.rankTitle, { color: colors.text }]}>{rank.title}</Text>
        </View>
      </View>
      <Text style={[styles.muted, { color: colors.textMuted }]}>
        {hours !== null ? `${formatWorkHours(hours)} çalışmaya bedel! ` : ''}
        {rank.next
          ? `“${rank.next.title}” olmana ${rank.next.remaining} vazgeçiş kaldı.`
          : 'En yüksek rütbedesin, efsanesin!'}
      </Text>
    </Card>
  );
}

function WorkTime({ wish, income }) {
  const { colors } = useAppTheme();
  const hours = workHours(wish.amount, income);
  if (hours === null) return null;
  const days = formatWorkDays(hours);
  return (
    <View style={[styles.workBox, { backgroundColor: colors.surfaceAlt }]}>
      <Text style={[styles.workHours, { color: colors.warning }]}>
        {`⏳ ${formatWorkHours(hours)} çalışma`}
        {days ? <Text style={[styles.workDays, { color: colors.textMuted }]}>{`  ${days}`}</Text> : null}
      </Text>
      <Text style={[styles.workComment, { color: colors.textMuted }]}>{workComment(hours)}</Text>
    </View>
  );
}

function DueCard({ wish, income, onKeep, onRescue }) {
  const { colors } = useAppTheme();
  return (
    <Card style={[styles.dueCard, { borderColor: colors.warning }]}>
      <Text style={styles.dueEmoji}>🤔</Text>
      <Text style={[styles.dueTitle, { color: colors.text }]}>{`“${wish.title}”`}</Text>
      <Text style={[styles.dueQuestion, { color: colors.text }]}>Hâlâ istiyor musun?</Text>
      <Text style={[styles.dueAmount, { color: colors.textMuted }]}>{formatMoney(wish.amount)}</Text>
      <WorkTime wish={wish} income={income} />
      <View style={styles.dueActions}>
        <Button title="Evet 😍" variant="secondary" onPress={onKeep} style={styles.flex} />
        <Button title="Hayır 🙅" onPress={onRescue} style={styles.flex} />
      </View>
    </Card>
  );
}

function WantCard({ wish, income, now, onRescue, onRemove }) {
  const { colors } = useAppTheme();
  return (
    <Card>
      <View style={styles.row}>
        <Text style={[styles.flex, styles.rowTitle, { color: colors.text }]}>{wish.title}</Text>
        <Text style={[styles.rowAmount, { color: colors.text }]}>{formatMoney(wish.amount)}</Text>
      </View>
      <WorkTime wish={wish} income={income} />
      <ProgressBar ratio={waitRatio(wish, now)} height={8} />
      <Text style={[styles.timeLeft, { color: colors.textMuted }]}>
        {`Sana sormamıza ${formatTimeLeft(wish.askAt - now)} var`}
      </Text>
      <View style={styles.wantActions}>
        <Pressable onPress={onRescue} hitSlop={8} accessibilityRole="button">
          <Text style={[styles.linkText, { color: colors.success }]}>🐷 Şimdiden vazgeçtim</Text>
        </Pressable>
        <DeleteButton title={wish.title} onPress={onRemove} />
      </View>
    </Card>
  );
}

function NeedRow({ wish, onBuy, onRemove }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onBuy}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`${wish.title}: aldım`}
      >
        <IconBadge backgroundColor={`${colors.success}26`}>
          <Ionicons name="checkmark" size={22} color={colors.success} />
        </IconBadge>
      </Pressable>
      <View style={styles.flex}>
        <Text style={[styles.rowTitle, { color: colors.text }]}>{wish.title}</Text>
        <Text style={[styles.needAmount, { color: colors.textMuted }]}>{formatMoney(wish.amount)}</Text>
      </View>
      <DeleteButton title={wish.title} onPress={onRemove} />
    </View>
  );
}

function DeleteButton({ title, onPress }) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${title}: sil`}>
      <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  muted: { lineHeight: 20 },
  hint: { fontSize: 13, lineHeight: 18, marginBottom: spacing.sm },
  loader: { marginTop: spacing.lg },
  addButton: { marginBottom: spacing.md },
  cardLabel: { fontSize: 13, fontWeight: '600' },
  rescuedCard: { borderWidth: 1.5 },
  rescuedTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  rankEmoji: { fontSize: 56 },
  rankTitle: { fontSize: 14, fontWeight: '700' },
  total: { fontSize: 32, fontWeight: '800', marginVertical: 2 },
  empty: { alignItems: 'center', paddingVertical: spacing.lg },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginVertical: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  rowTitle: { fontSize: 16, fontWeight: '700' },
  rowAmount: { fontSize: 15, fontWeight: '700' },
  needAmount: { fontSize: 13, marginTop: 2 },
  rescuedTitle: { fontSize: 15, textDecorationLine: 'line-through' },
  more: { alignItems: 'center', paddingTop: spacing.sm },
  linkText: { fontWeight: '700' },
  workBox: { borderRadius: radius.md, padding: spacing.sm + 4, marginBottom: spacing.md, alignSelf: 'stretch' },
  workHours: { fontSize: 16, fontWeight: '800' },
  workDays: { fontSize: 13, fontWeight: '600' },
  workComment: { fontSize: 13, marginTop: 2 },
  timeLeft: { fontSize: 13, marginTop: spacing.sm },
  wantActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  dueCard: { borderWidth: 2, alignItems: 'center' },
  dueEmoji: { fontSize: 48 },
  dueTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center', marginTop: spacing.xs },
  dueQuestion: { fontSize: 16, fontWeight: '600', marginTop: 2 },
  dueAmount: { fontSize: 15, fontWeight: '700', marginVertical: spacing.sm },
  dueActions: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch' },
});
