import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../context/ThemeContext';
import { formatMoney, formatMonth } from '../../utils/money';
import { spacing } from '../../theme/themes';

// Çubuk üstündeki kısa tutar: 850, 1,5B, 2M
function compact(value) {
  const short = (n) => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  if (value >= 1_000_000) return `${short(value / 1_000_000)}M`;
  if (value >= 1000) return `${short(value / 1000)}B`;
  return String(Math.round(value));
}

// Ay ay birikime ayrılan para. data: [{ month: 'YYYY-AA', total }]
export default function SavingsBarChart({ data, height = 120 }) {
  const { colors } = useAppTheme();
  const max = Math.max(1, ...data.map((d) => d.total));

  return (
    <View style={styles.chart}>
      {data.map((d) => (
        <View
          key={d.month}
          style={styles.col}
          accessible
          accessibilityLabel={`${formatMonth(d.month)}: ${formatMoney(d.total)}`}
        >
          <View style={[styles.barArea, { height }]}>
            <Text style={[styles.value, { color: colors.text }]} numberOfLines={1}>
              {d.total > 0 ? compact(d.total) : ''}
            </Text>
            <View
              style={[
                styles.bar,
                {
                  // Üstteki tutar yazısına yer kalsın diye en uzun çubuk alanın tamamını kaplamaz.
                  height: Math.max(3, (d.total / max) * (height - 22)),
                  backgroundColor: d.total > 0 ? colors.primary : colors.border,
                },
              ]}
            />
          </View>
          <Text style={[styles.month, { color: colors.textMuted }]}>{formatMonth(d.month).slice(0, 3)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', gap: spacing.sm },
  col: { flex: 1, alignItems: 'center' },
  barArea: { width: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  value: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  bar: { width: '60%', borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  month: { fontSize: 11, marginTop: 6 },
});
