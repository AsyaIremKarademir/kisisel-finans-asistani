import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { formatMoney, formatMonth } from '../utils/money';
import { heroColors, radius, spacing } from '../theme/themes';

// Taksitler ekranının ana kartı: giderler çıkınca kalan para ve gelecek taksitlerin toplamı.
export default function StatementHero({ statement }) {
  const { colors } = useAppTheme();
  const { month, remaining, isEstimate, installments, installmentTotal, future } = statement;
  const hasDownPayment = installments.some((item) => item.isDownPayment);
  const isOver = remaining !== null && remaining < 0;
  const hero = heroColors(isOver ? colors.danger : colors.primary);

  return (
    <View style={[styles.card, { backgroundColor: hero.background }]}>
      <Text style={[styles.label, { color: hero.text }]}>
        {`${formatMonth(month)} · Giderler çıkınca kalan`}
      </Text>
      <Text style={[styles.amount, { color: hero.text }]} numberOfLines={1} adjustsFontSizeToFit>
        {remaining === null ? '—' : formatMoney(remaining)}
      </Text>
      {remaining === null || isEstimate ? (
        <Text style={[styles.note, { color: hero.text }]}>
          {isEstimate
            ? 'Tahmini: bu ayın bütçesi girilmediği için son girilen gelir kullanıldı.'
            : 'Kalan paranı görmek için Bütçe bölümünden aylık gelirini gir.'}
        </Text>
      ) : null}

      <View style={[styles.stats, { borderTopColor: hero.track }]}>
        <Stat label={hasDownPayment ? 'Bu ay taksit + peşinat' : 'Bu ayın taksitleri'} value={installmentTotal} color={hero.text} />
        <Stat label="Gelecek taksitler" value={future.total} color={hero.text} />
      </View>
    </View>
  );
}

function Stat({ label, value, color }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statLabel, { color }]}>{label}</Text>
      <Text style={[styles.statValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {formatMoney(value)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg + 4, padding: spacing.lg - 4, marginBottom: spacing.md },
  label: { fontSize: 13, fontWeight: '600' },
  amount: { fontSize: 40, fontWeight: '800', marginVertical: spacing.xs },
  note: { fontSize: 12, fontWeight: '600', lineHeight: 17 },
  stats: {
    flexDirection: 'row',
    gap: spacing.md,
    borderTopWidth: 1,
    marginTop: spacing.md,
    paddingTop: spacing.md,
  },
  stat: { flex: 1 },
  statLabel: { fontSize: 12, fontWeight: '600', marginBottom: 2 },
  statValue: { fontSize: 18, fontWeight: '800' },
});
