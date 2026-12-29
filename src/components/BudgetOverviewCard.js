import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from './Card';
import IconBadge from './IconBadge';
import ProgressBar from './ProgressBar';
import { useAppTheme } from '../context/ThemeContext';
import { formatMoney } from '../utils/money';
import { spacing } from '../theme/themes';

// Bütçe ekranının üst kartı: ayın bütçesi ve nereye gittiği. Dokununca bütçe düzenlenir.
export default function BudgetOverviewCard({ summary, onPress }) {
  const { colors } = useAppTheme();
  const { hasBudget, income, spentTotal, remaining } = summary;
  const isOver = remaining < 0;
  const ratio = income > 0 ? spentTotal / income : 1;
  // Beş kalem tek satıra sığmaz; 3 + 2 olarak iki satıra bölünür.
  const wrapStats = summary.installmentTotal > 0 && summary.savedTotal > 0;
  const barColor = isOver ? colors.danger : ratio > 0.8 ? colors.warning : colors.primary;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="Aylık bütçeyi düzenler"
      style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
    >
      <Card>
        <View style={styles.top}>
          <View style={styles.flex}>
            <Text style={[styles.label, { color: colors.textMuted }]}>Aylık bütçe</Text>
            {hasBudget ? (
              <Text style={[styles.income, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
                {formatMoney(income)}
              </Text>
            ) : (
              <Text style={[styles.empty, { color: colors.primary }]}>Bu ay için bütçe gir</Text>
            )}
          </View>
          <IconBadge backgroundColor={colors.surfaceAlt}>
            <Ionicons name="create-outline" size={20} color={colors.primary} />
          </IconBadge>
        </View>

        {hasBudget ? (
          <>
            <ProgressBar ratio={ratio} color={barColor} height={8} />
            <View style={[styles.stats, wrapStats && styles.statsWrap]}>
              <Stat wide={wrapStats} label="Sabit" value={summary.fixedTotal} />
              {summary.installmentTotal > 0 ? <Stat wide={wrapStats} label="Taksit" value={summary.installmentTotal} /> : null}
              <Stat wide={wrapStats} label="Harcama" value={summary.expenseTotal} />
              {summary.savedTotal > 0 ? <Stat wide={wrapStats} label="Birikim" value={summary.savedTotal} /> : null}
              <Stat
                wide={wrapStats}
                label={isOver ? 'Aşım' : 'Kalan'}
                value={Math.abs(remaining)}
                color={isOver ? colors.danger : colors.success}
              />
            </View>
          </>
        ) : null}
      </Card>
    </Pressable>
  );
}

function Stat({ label, value, color, wide }) {
  const { colors } = useAppTheme();
  return (
    <View style={wide ? styles.statWide : styles.flex}>
      <Text style={[styles.statLabel, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.statValue, { color: color ?? colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
        {formatMoney(value)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
  income: { fontSize: 26, fontWeight: '800', marginBottom: spacing.sm + 2 },
  empty: { fontSize: 18, fontWeight: '700' },
  stats: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md - 4 },
  statsWrap: { flexWrap: 'wrap' },
  statWide: { flexBasis: '30%' },
  statLabel: { fontSize: 12, marginBottom: 2 },
  statValue: { fontSize: 14, fontWeight: '700' },
});
