import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useAppTheme } from '../../context/ThemeContext';
import { formatMoney } from '../../utils/money';
import { spacing } from '../../theme/themes';

// Kategori dağılımı için halka grafik. data: [{ key, label, color, total }]
export default function DonutChart({ data, size = 170, strokeWidth = 22, centerLabel }) {
  const { colors } = useAppTheme();
  const total = data.reduce((s, d) => s + d.total, 0);
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const gap = data.length > 1 ? 2 : 0;

  // Her dilim, kendinden önceki dilimlerin toplam uzunluğu kadar kaydırılarak çizilir.
  const segments = data.reduce((acc, d) => {
    const length = total > 0 ? (d.total / total) * circumference : 0;
    const prev = acc[acc.length - 1];
    const offset = prev ? prev.offset + prev.fullLength : 0;
    acc.push({ ...d, fullLength: length, length: Math.max(length - gap, 0), offset });
    return acc;
  }, []);

  return (
    <View style={styles.row}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={colors.surfaceAlt}
              strokeWidth={strokeWidth}
              fill="none"
            />
            {segments.map((s) => (
              <Circle
                key={s.key}
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={s.color}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={`${s.length} ${circumference - s.length}`}
                strokeDashoffset={-s.offset}
              />
            ))}
          </G>
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Text style={[styles.centerSmall, { color: colors.textMuted }]}>{centerLabel ?? 'Toplam'}</Text>
          <Text style={[styles.centerBig, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(total)}
          </Text>
        </View>
      </View>

      <View style={styles.legend}>
        {data.slice(0, 6).map((d) => (
          <View key={d.key} style={styles.legendRow}>
            <View style={[styles.dot, { backgroundColor: d.color }]} />
            <Text style={[styles.legendLabel, { color: colors.text }]} numberOfLines={1}>
              {d.label}
            </Text>
            <Text style={[styles.legendPct, { color: colors.textMuted }]}>
              %{total > 0 ? Math.round((d.total / total) * 100) : 0}
            </Text>
          </View>
        ))}
        {data.length > 6 ? (
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>+{data.length - 6} kategori daha</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
  centerSmall: { fontSize: 12 },
  centerBig: { fontSize: 15, fontWeight: '800' },
  legend: { flex: 1, gap: 6 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { flex: 1, fontSize: 13 },
  legendPct: { fontSize: 12, fontWeight: '700' },
});
