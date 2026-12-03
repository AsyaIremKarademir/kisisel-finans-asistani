import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../context/ThemeContext';
import { spacing } from '../../theme/themes';

const SHORT_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function compact(value) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}M`;
  if (value >= 1000) return `${Math.round(value / 1000)}B`;
  return String(Math.round(value));
}

// Son aylarda gelir (silik) ve gider (renkli) karşılaştırması.
// data: [{ month: 'YYYY-AA', income, spent }]
export default function MonthlyBarChart({ data, height = 140 }) {
  const { colors } = useAppTheme();
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.spent]));

  return (
    <View>
      <View style={[styles.chart, { height }]}>
        {data.map((d) => {
          const over = d.income > 0 && d.spent > d.income;
          return (
            <View key={d.month} style={styles.col}>
              <Text style={[styles.value, { color: colors.textMuted }]}>{d.spent ? compact(d.spent) : ''}</Text>
              <View style={styles.bars}>
                <View
                  style={[
                    styles.bar,
                    { height: `${(d.income / max) * 100}%`, backgroundColor: colors.surfaceAlt },
                  ]}
                />
                <View
                  style={[
                    styles.bar,
                    {
                      height: `${(d.spent / max) * 100}%`,
                      backgroundColor: over ? colors.danger : colors.primary,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
      <View style={styles.labels}>
        {data.map((d) => (
          <Text key={d.month} style={[styles.label, { color: colors.textMuted }]}>
            {SHORT_MONTHS[Number(d.month.slice(5, 7)) - 1]}
          </Text>
        ))}
      </View>
      <View style={styles.legend}>
        <LegendDot color={colors.surfaceAlt} label="Bütçe" />
        <LegendDot color={colors.primary} label="Harcanan" />
        <LegendDot color={colors.danger} label="Bütçe aşımı" />
      </View>
    </View>
  );
}

function LegendDot({ color, label }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={{ color: colors.textMuted, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  col: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  value: { fontSize: 10, marginBottom: 4 },
  bars: { flex: 1, width: '100%', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3 },
  bar: { width: '38%', borderTopLeftRadius: 4, borderTopRightRadius: 4, minHeight: 2 },
  labels: { flexDirection: 'row', gap: spacing.sm, marginTop: 6 },
  label: { flex: 1, textAlign: 'center', fontSize: 11 },
  legend: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 3 },
});
