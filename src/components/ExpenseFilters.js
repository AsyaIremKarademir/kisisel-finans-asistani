import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TextField from './TextField';
import CategoryPicker from './CategoryPicker';
import { useAppTheme } from '../context/ThemeContext';
import { SORT_OPTIONS } from '../utils/expenseFilters';
import { radius, spacing } from '../theme/themes';

// Harcamalar listesinin üstündeki arama kutusu, kategori filtresi ve sıralama seçenekleri.
export default function ExpenseFilters({ query, onQueryChange, category, onCategoryChange, sort, onSortChange }) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.wrapper}>
      <View>
        <TextField
          icon="search-outline"
          placeholder="Harcama ara"
          value={query}
          onChangeText={onQueryChange}
          autoCorrect={false}
          returnKeyType="search"
          style={styles.search}
        />
        {query ? (
          <Pressable
            onPress={() => onQueryChange('')}
            hitSlop={10}
            style={styles.clear}
            accessibilityLabel="Aramayı temizle"
          >
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <CategoryPicker value={category} onChange={onCategoryChange} allLabel="Tümü" />

      <View style={styles.sortRow}>
        <Ionicons name="swap-vertical" size={16} color={colors.textMuted} />
        {SORT_OPTIONS.map((o) => {
          const selected = o.key === sort;
          return (
            <Pressable
              key={o.key}
              onPress={() => onSortChange(o.key)}
              style={[
                styles.sortChip,
                { backgroundColor: selected ? colors.primary : colors.surfaceAlt },
              ]}
            >
              <Text style={[styles.sortLabel, { color: selected ? colors.primaryText : colors.textMuted }]}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  search: { marginBottom: spacing.sm },
  clear: { position: 'absolute', right: spacing.md, top: 0, bottom: spacing.sm, justifyContent: 'center' },
  sortRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs + 2, marginTop: spacing.sm },
  sortChip: { borderRadius: radius.lg, paddingHorizontal: spacing.sm + 2, paddingVertical: spacing.xs + 1 },
  sortLabel: { fontSize: 12, fontWeight: '700' },
});
