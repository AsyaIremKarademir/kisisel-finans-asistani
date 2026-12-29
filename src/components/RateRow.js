import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import IconBadge from './IconBadge';
import { useAppTheme } from '../context/ThemeContext';
import { formatChangePct, formatRate } from '../utils/money';
import { radius, spacing } from '../theme/themes';

const GOLD = '#E6B422';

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
      <IconBadge backgroundColor={isGold ? `${GOLD}26` : colors.surfaceAlt}>
        {isGold ? (
          <Ionicons name="diamond-outline" size={18} color={GOLD} />
        ) : (
          <Text style={styles.flag}>{item.flag}</Text>
        )}
      </IconBadge>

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
          <View style={[styles.changeChip, { backgroundColor: `${changeColor}26` }]}>
            <Ionicons name={changeIcon} size={12} color={changeColor} />
            <Text style={[styles.change, { color: changeColor }]}>%{formatChangePct(change)}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  flag: { fontSize: 20 },
  label: { fontSize: 15, fontWeight: '600' },
  sub: { fontSize: 12, marginTop: 2 },
  right: { alignItems: 'flex-end' },
  sell: { fontSize: 15, fontWeight: '700' },
  changeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
  },
  change: { fontSize: 12, fontWeight: '700' },
});
