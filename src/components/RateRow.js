import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { radius, spacing } from '../theme/themes';

const GOLD = '#E6B422';

export function formatRate(value, { currency = 'TRY', digits } = {}) {
  if (value === null || value === undefined) return '—';
  const fractionDigits = digits ?? (value < 100 ? 4 : 2);
  const formatted = value.toLocaleString('tr-TR', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
  return currency === 'USD' ? `$${formatted}` : `₺${formatted}`;
}

export default function RateRow({ item }) {
  const { colors } = useAppTheme();
  const isGold = item.group === 'altin';
  const change = item.changePct;
  const changeColor =
    change === null || change === undefined || change === 0
      ? colors.textMuted
      : change > 0
        ? colors.success
        : colors.danger;
  const changeIcon = change > 0 ? 'caret-up' : change < 0 ? 'caret-down' : 'remove';

  return (
    <View style={styles.row}>
      <View style={[styles.badge, { backgroundColor: isGold ? `${GOLD}26` : colors.surfaceAlt }]}>
        {isGold ? (
          <Ionicons name="diamond-outline" size={18} color={GOLD} />
        ) : (
          <Text style={styles.flag}>{item.flag}</Text>
        )}
      </View>

      <View style={styles.flex}>
        <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>
          {item.label}
        </Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          Alış {formatRate(item.buy, { currency: item.currency })}
        </Text>
      </View>

      <View style={styles.right}>
        <Text style={[styles.sell, { color: colors.text }]}>
          {formatRate(item.sell, { currency: item.currency })}
        </Text>
        {change !== null && change !== undefined ? (
          <View style={styles.changeRow}>
            <Ionicons name={changeIcon} size={12} color={changeColor} />
            <Text style={[styles.change, { color: changeColor }]}>
              %{Math.abs(change).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  badge: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  flag: { fontSize: 20 },
  label: { fontSize: 15, fontWeight: '600' },
  sub: { fontSize: 12, marginTop: 2 },
  right: { alignItems: 'flex-end' },
  sell: { fontSize: 15, fontWeight: '700' },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 },
  change: { fontSize: 12, fontWeight: '600' },
});
