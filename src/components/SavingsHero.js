import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { formatMoney } from '../utils/money';
import { heroColors, radius, spacing } from '../theme/themes';

// Birikim ekranının ana kartı: toplam, bu ay eklenen ve paranın kaynağı.
export default function SavingsHero({ stats }) {
  const { colors } = useAppTheme();
  const hero = heroColors(colors.primary);
  // Kuruş kısmı küçük yazılır: "₺16.220" + ",00"
  const [whole, cents] = formatMoney(stats.total).split(',');

  return (
    <View style={[styles.card, { backgroundColor: hero.background }]}>
      <Text style={[styles.label, { color: hero.text }]}>Toplam birikim</Text>
      <Text style={[styles.amount, { color: hero.text }]} numberOfLines={1} adjustsFontSizeToFit>
        {whole}
        {cents ? <Text style={styles.cents}>,{cents}</Text> : null}
      </Text>
      <Text style={[styles.label, { color: hero.text }]}>
        {stats.thisMonth > 0 ? `Bu ay +${formatMoney(stats.thisMonth)}` : 'Bu ay henüz para ayırmadın'}
      </Text>

      {stats.total > 0 ? (
        <View style={[styles.sources, { borderTopColor: hero.track }]}>
          <Source label="Ay sonundan kalan" value={stats.fromRemaining} color={hero.text} />
          <Source label="Vazgeçtiklerinden" value={stats.fromWishes} color={hero.text} />
        </View>
      ) : null}
    </View>
  );
}

function Source({ label, value, color }) {
  return (
    <View style={styles.source}>
      <Text style={[styles.sourceLabel, { color }]}>{label}</Text>
      <Text style={[styles.sourceValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {formatMoney(value)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg + 4, padding: spacing.lg - 4, marginBottom: spacing.md },
  label: { fontSize: 13, fontWeight: '600' },
  amount: { fontSize: 40, fontWeight: '800', marginVertical: spacing.xs },
  cents: { fontSize: 22, fontWeight: '700' },
  sources: {
    flexDirection: 'row',
    gap: spacing.md,
    borderTopWidth: 1,
    marginTop: spacing.md,
    paddingTop: spacing.md,
  },
  source: { flex: 1 },
  sourceLabel: { fontSize: 12, fontWeight: '600', marginBottom: 2 },
  sourceValue: { fontSize: 16, fontWeight: '800' },
});
