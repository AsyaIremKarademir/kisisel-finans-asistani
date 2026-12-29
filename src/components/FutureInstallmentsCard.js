import { StyleSheet, Text, View } from 'react-native';
import Card from './Card';
import Divider from './Divider';
import { useAppTheme } from '../context/ThemeContext';
import { formatMoney, formatMonth } from '../utils/money';
import { spacing } from '../theme/themes';

// Önümüzdeki aylarda ödenecek taksitler ve o aylarda kalması beklenen para.
export default function FutureInstallmentsCard({ future, projection }) {
  const { colors } = useAppTheme();
  const hasMore = projection.length > 0 && projection[projection.length - 1].month < future.lastMonth;

  return (
    <Card>
      {projection.map((p, i) => (
        <View key={p.month}>
          {i > 0 ? <Divider /> : null}
          <View style={styles.row}>
            <View style={styles.flex}>
              <Text style={[styles.month, { color: colors.text }]}>{formatMonth(p.month)}</Text>
              {p.remaining !== null ? (
                <Text style={[styles.remaining, { color: p.remaining < 0 ? colors.danger : colors.textMuted }]}>
                  {p.remaining < 0
                    ? `Tahmini açık: ${formatMoney(-p.remaining)}`
                    : `Tahmini kalan: ${formatMoney(p.remaining)}`}
                </Text>
              ) : null}
            </View>
            <Text style={[styles.amount, { color: colors.text }]}>{formatMoney(p.installmentTotal)}</Text>
          </View>
        </View>
      ))}
      <Divider />
      <Text style={[styles.note, { color: colors.textMuted }]}>
        {hasMore ? `İlk ${projection.length} ay gösteriliyor. ` : ''}
        Tahminler gelirinden taksitler, sabit giderler ve o aya şimdiden girilen harcamalar çıkarılarak hesaplanır.
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  month: { fontSize: 15, fontWeight: '600' },
  remaining: { fontSize: 12, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '700' },
  note: { fontSize: 12, lineHeight: 17, marginTop: spacing.sm + 2 },
});
