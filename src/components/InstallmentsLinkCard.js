import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Card from './Card';
import IconBadge from './IconBadge';
import { useAppTheme } from '../context/ThemeContext';
import { formatMoney } from '../utils/money';
import { spacing } from '../theme/themes';

// Bütçe ekranında ayın taksit toplamı; dokununca seçili ayın ekstresi açılır.
export default function InstallmentsLinkCard({ items, total, month }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={() => router.navigate({ pathname: '/taksitler', params: { month } })}
      accessibilityRole="button"
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <Card style={styles.card}>
        <IconBadge backgroundColor={colors.surfaceAlt}>
          <Ionicons name="card-outline" size={20} color={colors.primary} />
        </IconBadge>
        <View style={styles.flex}>
          <Text style={[styles.title, { color: colors.text }]}>Taksitler</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {items.length > 0 ? `Bu ay ${items.length} ödeme` : 'Taksit ekle, gelecek ayları gör'}
          </Text>
        </View>
        {items.length > 0 ? (
          <Text style={[styles.total, { color: colors.text }]}>{formatMoney(total)}</Text>
        ) : null}
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md - 2 },
  title: { fontSize: 15, fontWeight: '700' },
  subtitle: { fontSize: 12, marginTop: 2 },
  total: { fontSize: 15, fontWeight: '700' },
});
