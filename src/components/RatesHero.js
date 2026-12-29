import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { formatChangePct, formatRate } from '../utils/money';
import { heroColors, radius, spacing } from '../theme/themes';

function changeText(change) {
  if (change === 0) return 'değişmedi';
  return `yüzde ${formatChangePct(change)} ${change > 0 ? 'arttı' : 'azaldı'}`;
}

// Kurlar ekranının ana kartı: en çok bakılan kurlar yan yana.
// Birine dokununca alttaki çevirici o kura geçer.
export default function RatesHero({ items, onSelect }) {
  const { colors } = useAppTheme();
  const hero = heroColors(colors.primary);

  return (
    <View style={[styles.card, { backgroundColor: hero.background }]}>
      {items.map((item, i) => {
        const change = item.changePct ?? null;
        const price = formatRate(item.sell, { digits: 2 });
        return (
          <Pressable
            key={item.key}
            onPress={() => onSelect(item.key)}
            accessibilityRole="button"
            accessibilityLabel={`${item.label} ${price}${change !== null ? `, ${changeText(change)}` : ''}`}
            accessibilityHint="Çeviricide seçer"
            style={({ pressed }) => [
              styles.item,
              i > 0 && { borderLeftWidth: 1, borderLeftColor: hero.track },
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <View style={styles.labelRow}>
              {item.flag ? (
                <Text style={styles.flag}>{item.flag}</Text>
              ) : (
                <Ionicons name="diamond" size={14} color={hero.text} />
              )}
              <Text style={[styles.label, { color: hero.text }]} numberOfLines={1}>
                {item.group === 'altin' ? 'Gram altın' : item.short}
              </Text>
            </View>
            <Text style={[styles.price, { color: hero.text }]} numberOfLines={1} adjustsFontSizeToFit>
              {price}
            </Text>
            {change !== null ? (
              <View style={styles.changeRow}>
                <Ionicons
                  name={change > 0 ? 'caret-up' : change < 0 ? 'caret-down' : 'remove'}
                  size={12}
                  color={hero.text}
                />
                <Text style={[styles.change, { color: hero.text }]}>%{formatChangePct(change)}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: radius.lg + 4,
    paddingVertical: spacing.lg - 4,
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.md,
  },
  item: { flex: 1, paddingHorizontal: spacing.sm + 2 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  flag: { fontSize: 14 },
  label: { flexShrink: 1, fontSize: 12, fontWeight: '600' },
  price: { fontSize: 20, fontWeight: '800', marginVertical: spacing.xs + 2 },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  change: { fontSize: 12, fontWeight: '700' },
});
