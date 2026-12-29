import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProgressBar from './ProgressBar';
import { useAppTheme } from '../context/ThemeContext';
import { daysInMonth, formatMoney, formatMonth } from '../utils/money';
import { heroColors, radius, spacing } from '../theme/themes';

// Özet ekranının ana kartı: kalan para, bütçe kullanımı ve günlük harcama limiti.
// Zemini vurgu renginde; bütçe aşılınca kırmızıya döner.
export default function BalanceHero({ summary, month }) {
  const { colors } = useAppTheme();
  const isOver = summary.remaining < 0;
  const spentRatio = summary.income > 0 ? summary.spentTotal / summary.income : 1;
  const isNearLimit = !isOver && spentRatio > 0.8;
  const hero = heroColors(isOver ? colors.danger : colors.primary);

  const daysLeft = daysInMonth(month) - new Date().getDate() + 1;
  const dailyAllowance = isOver ? 0 : summary.remaining / daysLeft;
  // Kuruş kısmı küçük yazılır: "₺16.220" + ",00"
  const [whole, cents] = formatMoney(summary.remaining).split(',');

  return (
    <View style={[styles.card, { backgroundColor: hero.background }]}>
      <Text style={[styles.label, { color: hero.text }]}>{formatMonth(month)} · Kalan para</Text>
      <Text style={[styles.amount, { color: hero.text }]} numberOfLines={1} adjustsFontSizeToFit>
        {whole}
        {cents ? <Text style={styles.cents}>,{cents}</Text> : null}
      </Text>

      <ProgressBar ratio={spentRatio} color={hero.text} trackColor={hero.track} height={8} />
      <View style={[styles.row, styles.usage]}>
        <View style={styles.usageLeft}>
          {isNearLimit ? <Ionicons name="alert-circle" size={15} color={hero.text} /> : null}
          <Text style={[styles.small, styles.shrink, { color: hero.text }]}>
            {`${formatMoney(summary.income)} bütçe · %${Math.round(Math.min(spentRatio, 9.99) * 100)} kullanıldı`}
          </Text>
        </View>
        <Text style={[styles.small, { color: hero.text }]}>{`${daysLeft} gün kaldı`}</Text>
      </View>

      <View style={[styles.row, styles.footer, { borderTopColor: hero.track }]}>
        <Text style={[styles.footerLabel, styles.shrink, { color: hero.text }]}>
          {isOver ? 'Bütçeni aştın' : 'Günde harcayabileceğin'}
        </Text>
        <Text style={[styles.footerValue, { color: hero.text }]}>
          {formatMoney(isOver ? -summary.remaining : dailyAllowance)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg + 4, padding: spacing.lg - 4, marginBottom: spacing.md },
  label: { fontSize: 13, fontWeight: '600' },
  amount: { fontSize: 40, fontWeight: '800', marginTop: spacing.xs, marginBottom: spacing.md },
  cents: { fontSize: 22, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  usage: { marginTop: spacing.sm },
  usageLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  shrink: { flexShrink: 1 },
  small: { fontSize: 12, fontWeight: '600' },
  footer: { borderTopWidth: 1, marginTop: spacing.md, paddingTop: spacing.md },
  footerLabel: { fontSize: 14, fontWeight: '600' },
  footerValue: { fontSize: 18, fontWeight: '800' },
});
