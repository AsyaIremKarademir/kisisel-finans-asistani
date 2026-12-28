import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Screen from '../../components/Screen';
import Card from '../../components/Card';
import Button from '../../components/Button';
import IconBadge from '../../components/IconBadge';
import TextField from '../../components/TextField';
import SectionHeader from '../../components/SectionHeader';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { checkUserPassword } from '../../db/userRepository';
import { useBiometricSupport } from '../../hooks/useBiometricSupport';
import { authenticateBiometric } from '../../services/biometricService';
import { deleteSaving, listSavings } from '../../db/savingsRepository';
import { formatDay, formatMoney, formatMonth } from '../../utils/money';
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
        <Ionicons name="lock-closed" size={32} color={colors.primary} />
      </View>
      <Text style={[styles.title, styles.center, { color: colors.text }]}>Birikim kilitli</Text>
      <Text style={[styles.muted, styles.center, styles.lockText, { color: colors.textMuted }]}>
        Birikimlerini görmek için hesabına giriş yaptığın şifreyi gir.
      </Text>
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
        autoCapitalize="none"
        onSubmitEditing={handleUnlock}
        returnKeyType="done"
      />
      <Button title="Kilidi aç" onPress={handleUnlock} loading={checking} />
      {canUseBiometric ? (
        <Pressable onPress={promptBiometric} style={styles.bioLink} hitSlop={8} accessibilityRole="button">
          <Ionicons name={support.icon} size={22} color={colors.primary} />
          <Text style={[styles.lockButtonText, { color: colors.primary }]}>{`${support.label} ile aç`}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function SavingsContent({ onLock }) {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const [items, setItems] = useState(null);
  const userId = user?.id;

  const [version, setVersion] = useState(0);

  // Kilit açılınca ve bir kayıt geri alınınca (version artar) listeyi yükle.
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
          },
        },
      ]
    );
  }

  const total = (items ?? []).reduce((sum, s) => sum + s.amount, 0);

  return (
    <>
      <View style={styles.headerRow}>
        <Text style={[styles.heading, { color: colors.text }]}>Birikim</Text>
        <Pressable onPress={onLock} hitSlop={10} style={styles.lockButton} accessibilityLabel="Kilitle">
          <Ionicons name="lock-open-outline" size={18} color={colors.primary} />
          <Text style={[styles.lockButtonText, { color: colors.primary }]}>Kilitle</Text>
        </Pressable>
      </View>

      <Card style={styles.heroCard}>
        <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Toplam birikim</Text>
        <Text style={[styles.total, { color: colors.text }]}>{formatMoney(total)}</Text>
        <Text style={[styles.muted, { color: colors.textMuted }]}>
          Özet ekranındaki “Kalan parayı ayır” butonuyla birikimine para ekleyebilirsin. Beklet
          sekmesinde vazgeçtiğin isteklerin parası da buraya gelir.
        </Text>
      </Card>

      <SectionHeader title="Hareketler" subtitle="Geri almak için bir kayda dokun" />
      {items === null ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : items.length === 0 ? (
        <Card>
          <Text style={[styles.muted, { color: colors.textMuted }]}>Henüz birikime para ayırmadın.</Text>
        </Card>
      ) : (
        <Card>
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => confirmRemove(item)}
              style={({ pressed }) => [styles.itemRow, { opacity: pressed ? 0.7 : 1 }]}
            >
              <IconBadge backgroundColor={`${colors.success}26`}>
                <Ionicons name="arrow-down-circle-outline" size={20} color={colors.success} />
              </IconBadge>
              <View style={styles.flex}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>
                  {item.wishTitle ? `🐷 ${item.wishTitle}: vazgeçtin` : `${formatMonth(item.month)} kalanından`}
                </Text>
                <Text style={[styles.itemSub, { color: colors.textMuted }]}>
                  {formatDay(item.createdAt.slice(0, 10))}
                </Text>
              </View>
              <Text style={[styles.itemAmount, { color: colors.success }]}>+{formatMoney(item.amount)}</Text>
            </Pressable>
          ))}
        </Card>
      )}
    </>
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
  bioLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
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
  heroCard: { paddingVertical: spacing.lg },
  cardLabel: { fontSize: 13, fontWeight: '600' },
  total: { fontSize: 36, fontWeight: '800', marginVertical: spacing.sm },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  itemTitle: { fontSize: 15, fontWeight: '600' },
  itemSub: { fontSize: 12, marginTop: 2 },
  itemAmount: { fontSize: 15, fontWeight: '700' },
});
