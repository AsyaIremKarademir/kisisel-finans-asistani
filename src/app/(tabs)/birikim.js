import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Screen from '../../components/Screen';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Divider from '../../components/Divider';
import IconBadge from '../../components/IconBadge';
import SaveRemainingSheet from '../../components/SaveRemainingSheet';
import SavingsHero from '../../components/SavingsHero';
import SavingsBarChart from '../../components/charts/SavingsBarChart';
import TextField from '../../components/TextField';
import SectionHeader from '../../components/SectionHeader';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { checkUserPassword } from '../../db/userRepository';
import { useMonthSummary } from '../../hooks/useMonthSummary';
import { useBiometricSupport } from '../../hooks/useBiometricSupport';
import { authenticateBiometric } from '../../services/biometricService';
import { addSaving, deleteSaving, listSavings } from '../../db/savingsRepository';
import { currentMonthKey, formatDay, formatMoney, formatMonth } from '../../utils/money';
import { savingsStats } from '../../utils/savingsStats';
import { spacing } from '../../theme/themes';

// Birikim bölümü: hesap şifresiyle açılır. Sekmeden çıkınca ya da uygulama
// arka plana geçince yeniden kilitlenir.
export default function SavingsScreen() {
  const [unlocked, setUnlocked] = useState(false);
  // Sabit kalmalı: LockedView'daki parmak izi isteği buna bağlı ve her çizimde yeniden açılmamalı.
  const unlock = useCallback(() => setUnlocked(true), []);

  useFocusEffect(
    useCallback(() => () => setUnlocked(false), [])
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') setUnlocked(false);
    });
    return () => sub.remove();
  }, []);

  return (
    <Screen edges={['top']}>
      {unlocked ? (
        <SavingsContent onLock={() => setUnlocked(false)} />
      ) : (
        <LockedView onUnlock={unlock} />
      )}
    </Screen>
  );
}

function LockedView({ onUnlock }) {
  const db = useSQLiteContext();
  const { user, biometricEnabled } = useAuth();
  const { colors } = useAppTheme();
  const support = useBiometricSupport();
  const canUseBiometric = biometricEnabled && Boolean(support?.available);
  // Parmak izi desteği okunana kadar şifre alanı bir an görünüp kaybolmasın.
  const checkingSupport = biometricEnabled && support === null;
  const [wantsPassword, setWantsPassword] = useState(false);
  const showPassword = !checkingSupport && (wantsPassword || !canUseBiometric);
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [checking, setChecking] = useState(false);

  const promptBiometric = useCallback(async () => {
    const ok = await authenticateBiometric('Birikimini aç');
    if (ok) onUnlock();
  }, [onUnlock]);

  // Sekmeye gelindiğinde parmak izi penceresini kendiliğinden aç (uygulama öndeyse).
  useFocusEffect(
    useCallback(() => {
      if (canUseBiometric && AppState.currentState === 'active') promptBiometric();
    }, [canUseBiometric, promptBiometric])
  );

  async function handleUnlock() {
    if (!password) {
      setError('Şifreni gir.');
      return;
    }
    setChecking(true);
    try {
      const ok = await checkUserPassword(db, user.id, password);
      if (ok) {
        setPassword('');
        onUnlock();
      } else {
        setError('Şifre hatalı.');
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setChecking(false);
    }
  }

  return (
    <View style={styles.lockedWrap}>
      <View style={[styles.lockIcon, { backgroundColor: colors.surfaceAlt }]}>
        <Ionicons name={canUseBiometric ? support.icon : 'lock-closed'} size={36} color={colors.primary} />
      </View>
      <Text style={[styles.title, styles.center, { color: colors.text }]}>Birikim kilitli</Text>
      <Text style={[styles.muted, styles.center, styles.lockText, { color: colors.textMuted }]}>
        {canUseBiometric
          ? `Birikimlerini görmek için ${support.label.toLocaleLowerCase('tr-TR')} doğrulaması yap.`
          : 'Birikimlerini görmek için hesabına giriş yaptığın şifreyi gir.'}
      </Text>
      {canUseBiometric ? (
        <Button title={`${support.label} ile aç`} onPress={promptBiometric} style={styles.bioButton} />
      ) : null}
      {showPassword ? (
        <>
          <TextField
            label="Şifre"
            icon="lock-closed-outline"
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              setError(null);
            }}
            error={error}
            secure
            autoFocus={wantsPassword}
            autoCapitalize="none"
            onSubmitEditing={handleUnlock}
            returnKeyType="done"
          />
          <Button
            title="Kilidi aç"
            variant={canUseBiometric ? 'secondary' : 'primary'}
            onPress={handleUnlock}
            loading={checking}
          />
        </>
      ) : canUseBiometric ? (
        <Pressable
          onPress={() => setWantsPassword(true)}
          style={styles.passwordLink}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={[styles.lockButtonText, { color: colors.primary }]}>Şifreyle aç</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function SavingsContent({ onLock }) {
  const month = currentMonthKey();
  const { summary, reload, db, userId } = useMonthSummary(month);
  const { colors } = useAppTheme();
  const [items, setItems] = useState(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const stats = useMemo(() => savingsStats(items ?? [], month), [items, month]);

  const [version, setVersion] = useState(0);

  // Kilit açılınca, para ayrılınca ve bir kayıt geri alınınca (version artar) listeyi yükle.
  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    listSavings(db, userId)
      .then((rows) => {
        if (!cancelled) setItems(rows);
      })
      .catch((e) => {
        console.warn('Birikimler yüklenemedi:', e);
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, [db, userId, version]);

  function confirmRemove(item) {
    Alert.alert(
      'Birikimden çıkarılsın mı?',
      `${formatMoney(item.amount)}, ${formatMonth(item.month)} ayının kalan parasına geri eklenecek.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Geri al',
          style: 'destructive',
          onPress: async () => {
            await deleteSaving(db, userId, item.id);
            setVersion((v) => v + 1);
            reload();
          },
        },
      ]
    );
  }

  function openSave() {
    if (!summary) return;
    if (!summary.hasBudget) {
      Alert.alert('Önce bütçeni gir', 'Para ayırabilmek için Bütçe sekmesinden bu ayın bütçesini gir.');
    } else if (summary.remaining <= 0) {
      Alert.alert('Ayrılacak para yok', 'Bu ay bütçenden kalan para olmadığı için birikime para ayıramazsın.');
    } else {
      setSaveOpen(true);
    }
  }

  async function handleSave(amount) {
    await addSaving(db, userId, month, amount);
    setVersion((v) => v + 1);
    await reload();
  }

  return (
    <>
      <View style={styles.headerRow}>
        <Text style={[styles.heading, { color: colors.text }]}>Birikim</Text>
        <Pressable onPress={onLock} hitSlop={10} style={styles.lockButton} accessibilityLabel="Kilitle">
          <Ionicons name="lock-open-outline" size={18} color={colors.primary} />
          <Text style={[styles.lockButtonText, { color: colors.primary }]}>Kilitle</Text>
        </Pressable>
      </View>

      {items === null ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <>
          <SavingsHero stats={stats} />
          <Button title="Kalan parayı ayır" variant="secondary" onPress={openSave} style={styles.saveButton} />

          {items.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Ionicons name="wallet" size={44} color={colors.primary} style={styles.emptyIcon} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Cüzdanın seni bekliyor</Text>
              <Text style={[styles.muted, styles.center, { color: colors.textMuted }]}>
                Ay sonunda kalan paranı buradan ayırabilirsin. Beklet sekmesinde vazgeçtiğin isteklerin
                parası da buraya gelir.
              </Text>
            </Card>
          ) : (
            <>
              {stats.history.some((h) => h.total > 0) ? (
                <>
                  <SectionHeader title="Son 6 ay" subtitle="Ay ay birikime ayırdığın para" />
                  <Card>
                    <SavingsBarChart data={stats.history} />
                  </Card>
                </>
              ) : null}

              <SectionHeader title="Hareketler" subtitle="Geri almak için bir kayda dokun" />
              {stats.groups.map((group) => (
                <View key={group.month}>
                  <View style={styles.monthHeader}>
                    <Text style={[styles.monthLabel, { color: colors.text }]}>{formatMonth(group.month)}</Text>
                    <Text style={[styles.monthTotal, { color: colors.textMuted }]}>{formatMoney(group.total)}</Text>
                  </View>
                  <Card style={styles.listCard}>
                    {group.data.map((item, i) => (
                      <View key={item.id}>
                        {i > 0 ? <Divider /> : null}
                        <SavingRow item={item} onPress={() => confirmRemove(item)} />
                      </View>
                    ))}
                  </Card>
                </View>
              ))}
            </>
          )}
        </>
      )}

      <SaveRemainingSheet
        visible={saveOpen}
        month={month}
        remaining={summary?.remaining ?? 0}
        onSubmit={handleSave}
        onClose={() => setSaveOpen(false)}
      />
    </>
  );
}

function SavingRow({ item, onPress }) {
  const { colors } = useAppTheme();
  const fromWish = Boolean(item.wishTitle);
  const color = fromWish ? colors.warning : colors.success;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.itemRow, { opacity: pressed ? 0.7 : 1 }]}
    >
      <IconBadge backgroundColor={`${color}26`}>
        <Ionicons name={fromWish ? 'hourglass-outline' : 'arrow-down-circle-outline'} size={20} color={color} />
      </IconBadge>
      <View style={styles.flex}>
        <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>
          {item.wishTitle ?? 'Ay sonundan kalan'}
        </Text>
        <Text style={[styles.itemSub, { color: colors.textMuted }]}>
          {`${fromWish ? 'Vazgeçtin · ' : ''}${formatDay(item.createdAt.slice(0, 10))}`}
        </Text>
      </View>
      <Text style={[styles.itemAmount, { color: colors.success }]}>+{formatMoney(item.amount)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  muted: { lineHeight: 20 },
  loader: { marginTop: spacing.lg },
  lockedWrap: { flex: 1, justifyContent: 'center', paddingBottom: spacing.xl },
  lockIcon: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { fontSize: 22, fontWeight: '800', marginBottom: spacing.xs },
  lockText: { marginBottom: spacing.lg },
  bioButton: { marginBottom: spacing.md },
  passwordLink: { alignSelf: 'center', paddingVertical: spacing.sm },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  heading: { fontSize: 28, fontWeight: '800' },
  lockButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  lockButtonText: { fontWeight: '700' },
  saveButton: { marginBottom: spacing.md },
  emptyCard: { alignItems: 'center', paddingVertical: spacing.lg },
  emptyIcon: { marginBottom: spacing.sm },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginBottom: spacing.xs },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  monthLabel: { fontSize: 14, fontWeight: '700' },
  monthTotal: { fontSize: 13, fontWeight: '600' },
  listCard: { paddingVertical: spacing.xs },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  itemTitle: { fontSize: 15, fontWeight: '600' },
  itemSub: { fontSize: 12, marginTop: 2 },
  itemAmount: { fontSize: 15, fontWeight: '700' },
});
