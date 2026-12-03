import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { getCategory } from '../constants/categories';
import { formatMoney } from '../utils/money';
import { radius, spacing } from '../theme/themes';

export default function ExpenseRow({ title, subtitle, amount, category, onPress }) {
  const { colors } = useAppTheme();
  const cat = getCategory(category);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={[styles.iconBox, { backgroundColor: `${cat.color}26` }]}>
        <Ionicons name={cat.icon} size={20} color={cat.color} />
      </View>
      <View style={styles.flex}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>
          {subtitle ?? cat.label}
        </Text>
      </View>
      <Text style={[styles.amount, { color: colors.text }]}>-{formatMoney(amount)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  iconBox: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '600' },
  subtitle: { fontSize: 12, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '700' },
});
