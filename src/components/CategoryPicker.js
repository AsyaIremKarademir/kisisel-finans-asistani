import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { CATEGORIES } from '../constants/categories';
import { radius, spacing } from '../theme/themes';

export default function CategoryPicker({ value, onChange }) {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      keyboardShouldPersistTaps="handled"
    >
      {CATEGORIES.map((c) => {
        const selected = c.key === value;
        return (
          <Pressable
            key={c.key}
            onPress={() => onChange(c.key)}
            style={[
              styles.chip,
              {
                borderColor: selected ? c.color : colors.border,
                backgroundColor: selected ? `${c.color}26` : colors.surface,
              },
            ]}
          >
            <Ionicons name={c.icon} size={16} color={selected ? c.color : colors.textMuted} />
            <Text style={[styles.label, { color: selected ? colors.text : colors.textMuted }]}>
              {c.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingBottom: spacing.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md - 4,
    paddingVertical: spacing.sm,
  },
  label: { fontSize: 13, fontWeight: '600' },
});
