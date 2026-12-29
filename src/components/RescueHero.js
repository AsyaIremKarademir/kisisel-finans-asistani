import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProgressBar from './ProgressBar';
import { useAppTheme } from '../context/ThemeContext';
import { formatMoney } from '../utils/money';
import { formatWorkHours, rescueRank, workHours } from '../utils/wishlist';
import { heroColors, radius, spacing } from '../theme/themes';

// Beklet ekranının ana kartı: vazgeçilen isteklerin toplamı ve kullanıcının rütbesi.
export default function RescueHero({ rescued, income }) {
  const { colors } = useAppTheme();
  const hero = heroColors(colors.primary);
  const total = rescued.reduce((sum, w) => sum + w.amount, 0);
  const hours = total > 0 ? workHours(total, income) : null;
  const rank = rescueRank(rescued.length);
  // Kuruş kısmı küçük yazılır: "₺16.220" + ",00"
  const [whole, cents] = formatMoney(total).split(',');

  return (
    <View style={[styles.card, { backgroundColor: hero.background }]}>
      <View style={styles.top}>
        <View style={styles.flex}>
          <Text style={[styles.label, { color: hero.text }]}>Kurtarılan para</Text>
          <Text style={[styles.amount, { color: hero.text }]} numberOfLines={1} adjustsFontSizeToFit>
            {whole}
            {cents ? <Text style={styles.cents}>,{cents}</Text> : null}
          </Text>
          <Text style={[styles.label, { color: hero.text }]}>
            {hours !== null
              ? `${formatWorkHours(hours)} çalışmaya bedel`
              : total > 0
                ? `${rescued.length} istekten vazgeçtin`
                : 'Vazgeçtiğin ilk istekle dolmaya başlar'}
          </Text>
        </View>
        {rank.icon ? (
          <Ionicons name={rank.icon} size={52} color={hero.text} />
        ) : (
          <Text style={styles.emoji}>{rank.emoji}</Text>
        )}
      </View>

      <View style={[styles.footer, { borderTopColor: hero.track }]}>
        <View style={styles.rankRow}>
          <Text style={[styles.rank, styles.flex, { color: hero.text }]}>{rank.title}</Text>
          {rank.next ? (
            <Text style={[styles.small, { color: hero.text }]}>{`${rank.next.remaining} vazgeçiş kaldı`}</Text>
          ) : null}
        </View>
        <ProgressBar ratio={rank.progress} color={hero.text} trackColor={hero.track} height={8} />
        <Text style={[styles.small, styles.next, { color: hero.text }]}>
          {rank.next ? `Sıradaki rütbe: ${rank.next.title}` : 'En yüksek rütbedesin, efsanesin!'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderRadius: radius.lg + 4, padding: spacing.lg - 4, marginBottom: spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  label: { fontSize: 13, fontWeight: '600' },
  amount: { fontSize: 36, fontWeight: '800', marginVertical: spacing.xs },
  cents: { fontSize: 20, fontWeight: '700' },
  emoji: { fontSize: 52 },
  footer: { borderTopWidth: 1, marginTop: spacing.md, paddingTop: spacing.md },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  rank: { fontSize: 15, fontWeight: '800' },
  small: { fontSize: 12, fontWeight: '600' },
  next: { marginTop: spacing.sm },
});
