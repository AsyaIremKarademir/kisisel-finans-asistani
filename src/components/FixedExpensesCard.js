import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from './Card';
import Divider from './Divider';
import ExpenseRow from './ExpenseRow';
import IconBadge from './IconBadge';
import { useAppTheme } from '../context/ThemeContext';
import { formatMoney } from '../utils/money';
import { spacing } from '../theme/themes';

// Sabit giderler tek satırda özetlenir; dokununca liste açılır.
export default function FixedExpensesCard({ items, total, onAdd, onSelect }) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);

  return (
    <Card style={styles.card}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.header, { opacity: pressed ? 0.7 : 1 }]}
      >
        <IconBadge backgroundColor={colors.surfaceAlt}>
          <Ionicons name="repeat" size={20} color={colors.primary} />
        </IconBadge>
        <View style={styles.flex}>
          <Text style={[styles.title, { color: colors.text }]}>Sabit giderler</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {items.length > 0 ? `${items.length} gider · her ay` : 'Kira, fatura, abonelik ekle'}
          </Text>
        </View>
        {items.length > 0 ? (
          <Text style={[styles.total, { color: colors.text }]}>{formatMoney(total)}</Text>
        ) : null}
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
      </Pressable>

      {open ? (
        <>
          {items.map((f) => (
            <View key={f.id}>
              <Divider />
              <ExpenseRow
                title={f.name}
                subtitle={f.dueDay ? `Her ayın ${f.dueDay}. günü` : undefined}
                amount={f.amount}
                category={f.category}
                showMinus={false}
                onPress={() => onSelect(f)}
              />
            </View>
          ))}
          <Divider />
          <Pressable
            onPress={onAdd}
            accessibilityRole="button"
            style={({ pressed }) => [styles.add, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Ionicons name="add-circle" size={20} color={colors.primary} />
            <Text style={[styles.addText, { color: colors.primary }]}>Sabit gider ekle</Text>
          </Pressable>
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { paddingVertical: spacing.xs },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  title: { fontSize: 15, fontWeight: '700' },
  subtitle: { fontSize: 12, marginTop: 2 },
  total: { fontSize: 15, fontWeight: '700' },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingVertical: spacing.md - 2,
  },
  addText: { fontWeight: '700' },
});
