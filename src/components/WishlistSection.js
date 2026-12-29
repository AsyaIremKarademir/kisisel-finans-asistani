import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Card from './Card';
import Button from './Button';
import Divider from './Divider';
import RescueHero from './RescueHero';
import SectionHeader from './SectionHeader';
import { DueCard, NeedRow, WantCard } from './WishCards';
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
import { isWishDue, WAIT_DAYS } from '../utils/wishlist';
import { spacing } from '../theme/themes';

const RESCUED_PREVIEW = 3;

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
  const needsTotal = needs.reduce((sum, w) => sum + w.amount, 0);
  const visibleRescued = showAllRescued ? rescued : rescued.slice(0, RESCUED_PREVIEW);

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
      {/* Cevap bekleyen istekler en üstte durur */}
      {due.map((wish) => (
        <DueCard
          key={wish.id}
          wish={wish}
          income={income}
          onKeep={() => stillWants(wish)}
          onRescue={() => rescue(wish)}
        />
      ))}

      <RescueHero rescued={rescued} income={income} />

      <Button title="Almadan önce beklet" onPress={() => setFormOpen(true)} style={styles.addButton} />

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
          <SectionHeader title="✨ İstekler" subtitle={`${WAIT_DAYS} gün dolunca sana tekrar sorarız`} />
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
          <SectionHeader
            title="🧺 İhtiyaçlar"
            subtitle={`Aldığına dokun · toplam ${formatMoney(needsTotal)}`}
          />
          <Card style={styles.listCard}>
            {needs.map((wish, i) => (
              <View key={wish.id}>
                {i > 0 ? <Divider /> : null}
                <NeedRow wish={wish} onBuy={() => buy(wish)} onRemove={() => remove(wish)} />
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {rescued.length > 0 ? (
        <>
          <SectionHeader title="🏆 Vazgeçtiklerin" subtitle="Geri almak için bir kayda dokun" />
          <Card style={styles.listCard}>
            {visibleRescued.map((wish, i) => (
              <View key={wish.id}>
                {i > 0 ? <Divider /> : null}
                <Pressable
                  onPress={() => restore(wish)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
                >
                  <Text style={[styles.flex, styles.rescuedTitle, { color: colors.textMuted }]} numberOfLines={1}>
                    {wish.title}
                  </Text>
                  <Text style={[styles.rowAmount, { color: colors.success }]}>+{formatMoney(wish.amount)}</Text>
                </Pressable>
              </View>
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

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  muted: { lineHeight: 20 },
  hint: { fontSize: 13, lineHeight: 18, marginBottom: spacing.sm },
  loader: { marginTop: spacing.lg },
  addButton: { marginBottom: spacing.md },
  empty: { alignItems: 'center', paddingVertical: spacing.lg },
  emptyEmoji: { fontSize: 44 },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginVertical: spacing.sm },
  listCard: { paddingVertical: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md - 4 },
  rowAmount: { fontSize: 15, fontWeight: '700' },
  rescuedTitle: { fontSize: 15, textDecorationLine: 'line-through' },
  more: { alignItems: 'center', paddingVertical: spacing.sm + 2 },
  linkText: { fontWeight: '700' },
});
