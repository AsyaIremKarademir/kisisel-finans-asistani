import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { currentMonthKey, formatMonth, shiftMonth } from '../utils/money';
import { radius, spacing } from '../theme/themes';

export default function MonthSwitcher({ month, onChange }) {
  const { colors } = useAppTheme();
  const isCurrent = month === currentMonthKey();

  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable onPress={() => onChange(shiftMonth(month, -1))} hitSlop={10} accessibilityLabel="Önceki ay">
        <Ionicons name="chevron-back" size={22} color={colors.text} />
      </Pressable>
      <Pressable onPress={() => onChange(currentMonthKey())} style={styles.center}>
        <Text style={[styles.month, { color: colors.text }]}>{formatMonth(month)}</Text>
        {!isCurrent ? (
          <Text style={[styles.hint, { color: colors.primary }]}>Bu aya dön</Text>
        ) : null}
      </Pressable>
      <Pressable onPress={() => onChange(shiftMonth(month, 1))} hitSlop={10} accessibilityLabel="Sonraki ay">
        <Ionicons name="chevron-forward" size={22} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  center: { alignItems: 'center' },
  month: { fontSize: 17, fontWeight: '700' },
  hint: { fontSize: 12, fontWeight: '600', marginTop: 2 },
});
