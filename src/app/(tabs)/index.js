import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Screen from '../../components/Screen';
import Card from '../../components/Card';
import Button from '../../components/Button';
import ProgressBar from '../../components/ProgressBar';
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
import { currentMonthKey, daysInMonth, formatMoney, formatMonth } from '../../utils/money';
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
      <Text style={[styles.hello, { color: colors.textMuted }]}>{greeting()},</Text>
      <Text style={[styles.name, { color: colors.text }]}>{firstName} 👋</Text>

      {loading || !summary ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : !summary.hasBudget ? (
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
  const spentRatio = summary.income > 0 ? summary.spentTotal / summary.income : 1;
  const isOver = summary.remaining < 0;
  const barColor = isOver ? colors.danger : spentRatio > 0.8 ? colors.warning : colors.success;

  const today = new Date().getDate();
  const daysLeft = daysInMonth(month) - today + 1;
  const dailyAllowance = !isOver && daysLeft > 0 ? summary.remaining / daysLeft : 0;

  const categories = categoryTotals(summary);
  const upcoming = upcomingFixed(summary);

  return (
    <>
      <Card style={styles.heroCard}>
        <Text style={[styles.cardLabel, { color: colors.textMuted }]}>{formatMonth(month)} · Kalan para</Text>
        <Text style={[styles.remaining, { color: isOver ? colors.danger : colors.text }]}>
          {formatMoney(summary.remaining)}
        </Text>
        <ProgressBar ratio={spentRatio} color={barColor} />
        <Text style={[styles.muted, styles.ratioText, { color: colors.textMuted }]}>
          {`Bütçenin %${Math.round(Math.min(spentRatio, 9.99) * 100)}'i kullanıldı`}
        </Text>

        <View style={styles.statsRow}>
          <Stat label="Bütçe" value={summary.income} />
          <Stat label="Sabit" value={summary.fixedTotal} />
          <Stat label="Harcama" value={summary.expenseTotal} />
        </View>

        {summary.savedTotal > 0 ? (
          <View style={[styles.row, styles.savedRow]}>
            <Ionicons name="lock-closed-outline" size={14} color={colors.success} />
            <Text style={[styles.savedText, { color: colors.textMuted }]}>
              {`Bu ay birikime ayrılan: ${formatMoney(summary.savedTotal)}`}
            </Text>
          </View>
        ) : null}

        {summary.remaining > 0 ? (
          <Button title="Kalan parayı ayır" onPress={() => setSaveOpen(true)} style={styles.cta} />
        ) : null}
      </Card>

      <SaveRemainingSheet
        visible={saveOpen}
        month={month}
        remaining={summary.remaining}
        onSubmit={onSave}
        onClose={() => setSaveOpen(false)}
      />

      <Card>
        <View style={styles.row}>
          <Ionicons
            name={isOver ? 'alert-circle-outline' : 'sunny-outline'}
            size={22}
            color={isOver ? colors.danger : colors.warning}
          />
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {isOver ? 'Bütçeyi aştın' : 'Günlük harcama limitin'}
          </Text>
        </View>
        <Text style={[styles.muted, { color: colors.textMuted }]}>
          {isOver
            ? `Bu ay bütçeni ${formatMoney(-summary.remaining)} aştın. Harcamalarını gözden geçirmek isteyebilirsin.`
            : `Ay sonuna ${daysLeft} gün var. Günde en fazla ${formatMoney(dailyAllowance)} harcayabilirsin.`}
        </Text>
      </Card>

      {upcoming.length > 0 ? (
        <>
          <SectionHeader title="Yaklaşan ödemeler" />
          <Card>
            {upcoming.map((f) => (
              <ExpenseRow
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
          <SectionHeader title="Kategorilere göre" />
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

function Stat({ label, value }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.stat}>
      <Text style={[styles.statLabel, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.statValue, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
        {formatMoney(value)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hello: { fontSize: 16, marginTop: spacing.sm },
  name: { fontSize: 28, fontWeight: '800', marginBottom: spacing.lg },
  loader: { marginTop: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  muted: { lineHeight: 20 },
  cta: { marginTop: spacing.md },
  heroCard: { paddingVertical: spacing.lg },
  cardLabel: { fontSize: 13, fontWeight: '600' },
  remaining: { fontSize: 36, fontWeight: '800', marginVertical: spacing.sm },
  ratioText: { marginTop: spacing.sm, fontSize: 13 },
  statsRow: { flexDirection: 'row', marginTop: spacing.md, gap: spacing.sm },
  stat: { flex: 1 },
  statLabel: { fontSize: 12, marginBottom: 2 },
  statValue: { fontSize: 14, fontWeight: '700' },
  savedRow: { marginTop: spacing.md, marginBottom: 0 },
  savedText: { fontSize: 13 },
  catList: { marginTop: spacing.lg },
  catRow: { marginBottom: spacing.md },
  catHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
});
