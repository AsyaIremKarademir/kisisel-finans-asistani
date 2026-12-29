import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Screen from '../../components/Screen';
import Card from '../../components/Card';
import Button from '../../components/Button';
import BalanceHero from '../../components/BalanceHero';
import ProgressBar from '../../components/ProgressBar';
import QuickActions from '../../components/QuickActions';
import SectionHeader from '../../components/SectionHeader';
import ExpenseRow from '../../components/ExpenseRow';
import SaveRemainingSheet from '../../components/SaveRemainingSheet';
import DonutChart from '../../components/charts/DonutChart';
import MonthlyBarChart from '../../components/charts/MonthlyBarChart';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { useMonthSummary } from '../../hooks/useMonthSummary';
import { addSaving } from '../../db/savingsRepository';
import { categoryTotals } from '../../utils/summaryStats';
import { shareMonthlyReport } from '../../services/reportService';
import { currentMonthKey, formatMoney, formatMonth } from '../../utils/money';
import { spacing } from '../../theme/themes';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 6) return 'İyi geceler';
  if (hour < 12) return 'Günaydın';
  if (hour < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

// Bu ay henüz ödeme günü gelmemiş sabit giderler
function upcomingFixed(summary) {
  const today = new Date().getDate();
  return summary.fixed.filter((f) => f.dueDay && f.dueDay >= today).slice(0, 3);
}

export default function HomeScreen() {
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const month = currentMonthKey();
  const { summary, history, loading, reload, db, userId } = useMonthSummary(month, { historyMonths: 6 });
  const firstName = user?.fullName?.split(' ')[0] ?? '';

  return (
    <Screen edges={['top']}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text style={[styles.hello, { color: colors.textMuted }]}>{greeting()},</Text>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {firstName} 👋
          </Text>
        </View>
        <Pressable
          onPress={() => router.navigate('/ayarlar')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Profil ve ayarlar"
          style={({ pressed }) => [
            styles.avatar,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.primary, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={[styles.avatarText, { color: colors.text }]}>
            {firstName.charAt(0).toLocaleUpperCase('tr-TR')}
          </Text>
        </Pressable>
      </View>

      {loading || !summary ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : !summary.hasBudget ? (
        <>
          <Card>
            <View style={styles.row}>
              <Ionicons name="wallet-outline" size={22} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>{formatMonth(month)} bütçeni gir</Text>
            </View>
            <Text style={[styles.muted, { color: colors.textMuted }]}>
              Aylık gelirini ve sabit giderlerini girdiğinde kalan paranı burada göreceksin.
            </Text>
            <Button title="Bütçeye git" onPress={() => router.navigate('/butce')} style={styles.cta} />
          </Card>
          <QuickActions />
        </>
      ) : (
        <SummaryContent
          summary={summary}
          history={history}
          month={month}
          fullName={user?.fullName}
          onSave={async (amount) => {
            await addSaving(db, userId, month, amount);
            await reload();
            Alert.alert('Birikime ayrıldı', `${formatMoney(amount)} Birikim bölümüne aktarıldı.`);
          }}
        />
      )}
    </Screen>
  );
}

function SummaryContent({ summary, history, month, fullName, onSave }) {
  const { colors } = useAppTheme();
  const [saveOpen, setSaveOpen] = useState(false);
  const [sharing, setSharing] = useState(false);

  async function handleShareReport() {
    setSharing(true);
    try {
      await shareMonthlyReport(summary, { fullName });
    } catch (e) {
      Alert.alert('Rapor paylaşılamadı', e?.message ?? 'Bir hata oluştu, lütfen tekrar dene.');
    } finally {
      setSharing(false);
    }
  }

  function openSave() {
    if (summary.remaining > 0) setSaveOpen(true);
    else Alert.alert('Ayrılacak para yok', 'Bu ay bütçenden kalan para olmadığı için birikime para ayıramazsın.');
  }

  const today = new Date().getDate();
  const categories = categoryTotals(summary);
  const upcoming = upcomingFixed(summary);

  return (
    <>
      <BalanceHero summary={summary} month={month} />
      <QuickActions onSave={openSave} />

      {summary.savedTotal > 0 ? (
        <View style={[styles.row, styles.savedRow]}>
          <Ionicons name="lock-closed-outline" size={14} color={colors.success} />
          <Text style={[styles.savedText, { color: colors.textMuted }]}>
            {`Bu ay birikime ayrılan: ${formatMoney(summary.savedTotal)}`}
          </Text>
        </View>
      ) : null}

      <SaveRemainingSheet
        visible={saveOpen}
        month={month}
        remaining={summary.remaining}
        onSubmit={onSave}
        onClose={() => setSaveOpen(false)}
      />

      {upcoming.length > 0 ? (
        <>
          <SectionHeader
            title="Yaklaşan ödemeler"
            actionLabel="Tümü"
            actionIcon={null}
            onAction={() => router.navigate('/butce')}
          />
          <Card>
            {upcoming.map((f) => (
              <ExpenseRow
                showMinus={false}
                key={f.id}
                title={f.name}
                subtitle={f.dueDay === today ? 'Bugün' : `${f.dueDay - today} gün sonra`}
                amount={f.amount}
                category={f.category}
                onPress={() => router.navigate('/butce')}
              />
            ))}
          </Card>
        </>
      ) : null}

      {categories.length > 0 ? (
        <>
          <SectionHeader
            title="Kategorilere göre"
            subtitle={[
              `Sabit ${formatMoney(summary.fixedTotal)}`,
              summary.installmentTotal > 0 && `Taksit ${formatMoney(summary.installmentTotal)}`,
              `Harcama ${formatMoney(summary.expenseTotal)}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          />
          <Card>
            <DonutChart data={categories} centerLabel="Bu ay" />
            <View style={styles.catList}>
              {categories.map((c) => (
                <View key={c.key} style={styles.catRow}>
                  <View style={styles.catHeader}>
                    <View style={styles.row}>
                      <Ionicons name={c.icon} size={16} color={c.color} />
                      <Text style={{ color: colors.text, fontWeight: '600' }}>{c.label}</Text>
                    </View>
                    <Text style={{ color: colors.textMuted, fontWeight: '600' }}>{formatMoney(c.total)}</Text>
                  </View>
                  <ProgressBar
                    ratio={summary.spentTotal ? c.total / summary.spentTotal : 0}
                    color={c.color}
                    height={6}
                  />
                </View>
              ))}
            </View>
          </Card>
        </>
      ) : null}

      {history.some((h) => h.income > 0 || h.spent > 0) ? (
        <>
          <SectionHeader title="Son 6 ay" subtitle="Bütçe ve harcama karşılaştırması" />
          <Card>
            <MonthlyBarChart data={history} />
          </Card>
        </>
      ) : null}

      <Card>
        <View style={styles.row}>
          <Ionicons name="document-text-outline" size={22} color={colors.primary} />
          <Text style={[styles.cardTitle, { color: colors.text }]}>Aylık rapor</Text>
        </View>
        <Text style={[styles.muted, { color: colors.textMuted }]}>
          {`${formatMonth(month)} özetini PDF olarak oluştur; WhatsApp, e-posta veya Drive ile paylaş.`}
        </Text>
        <Button
          title="Raporu paylaş (PDF)"
          variant="secondary"
          loading={sharing}
          onPress={handleShareReport}
          style={styles.cta}
        />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  hello: { fontSize: 14 },
  name: { fontSize: 24, fontWeight: '800' },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '800' },
  loader: { marginTop: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  muted: { lineHeight: 20 },
  cta: { marginTop: spacing.md },
  savedRow: { marginBottom: spacing.sm },
  savedText: { fontSize: 13 },
  catList: { marginTop: spacing.lg },
  catRow: { marginBottom: spacing.md },
  catHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
});
