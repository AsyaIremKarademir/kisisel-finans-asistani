import { StyleSheet, Text, View } from 'react-native';
import Card from './Card';
import Divider from './Divider';
import ProgressBar from './ProgressBar';
import { useAppTheme } from '../context/ThemeContext';
import { categoryTotals } from '../utils/summaryStats';
import { formatMoney } from '../utils/money';
import { spacing } from '../theme/themes';

// Aylık ekstre: gelirden nelerin düştüğü, her kalemin toplam gider içindeki payı ve kalan para.
export default function StatementCard({ statement }) {
  const { colors } = useAppTheme();
  const { income, spentTotal, savedTotal, remaining, previousSpent } = statement;
  const [topCategory] = categoryTotals(statement);
  const isOver = remaining !== null && remaining < 0;

  return (
    <Card>
      <Line
        label={statement.isEstimate ? 'Gelir (tahmini)' : 'Gelir'}
        value={income === null ? 'Girilmedi' : formatMoney(income)}
        strong
      />
      <Divider style={styles.divider} />

      <Part
        label={statement.installments.some((item) => item.isDownPayment) ? 'Taksit + peşinat' : 'Taksitler'}
        value={statement.installmentTotal}
        total={spentTotal}
        color={colors.primary}
      />
      <Part label="Sabit giderler" value={statement.fixedTotal} total={spentTotal} color={colors.warning} />
      <Part label="Harcamalar" value={statement.expenseTotal} total={spentTotal} color={colors.danger} />

      <Divider style={styles.divider} />
      <Line label="Toplam gider" value={formatMoney(spentTotal)} strong />
      {savedTotal > 0 ? <Line label="Birikime ayrılan" value={formatMoney(savedTotal)} /> : null}
      {remaining !== null ? (
        <Line
          label={isOver ? 'Bütçe aşımı' : 'Kalan para'}
          value={formatMoney(Math.abs(remaining))}
          color={isOver ? colors.danger : colors.success}
          strong
        />
      ) : null}

      {previousSpent !== null || topCategory ? (
        <>
          <Divider style={styles.divider} />
          {previousSpent !== null ? (
            <Line label="Geçen ayın toplam gideri" value={formatMoney(previousSpent)} />
          ) : null}
          {topCategory ? (
            <Line label={`En büyük kalem: ${topCategory.label}`} value={formatMoney(topCategory.total)} />
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

function Line({ label, value, strong, color }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.line}>
      <Text style={[styles.label, { color: strong ? colors.text : colors.textMuted }, strong && styles.strong]}>
        {label}
      </Text>
      <Text style={[styles.value, { color: color ?? colors.text }]}>{value}</Text>
    </View>
  );
}

function Part({ label, value, total, color }) {
  const { colors } = useAppTheme();
  const ratio = total > 0 ? value / total : 0;
  return (
    <View style={styles.part}>
      <View style={styles.line}>
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
        <Text style={[styles.share, { color: colors.textMuted }]}>{`%${Math.round(ratio * 100)}`}</Text>
        <Text style={[styles.value, { color: colors.text }]}>{formatMoney(value)}</Text>
      </View>
      <ProgressBar ratio={ratio} color={color} height={6} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  label: { flex: 1, fontSize: 14 },
  strong: { fontWeight: '700' },
  share: { fontSize: 12, fontWeight: '600' },
  value: { fontSize: 14, fontWeight: '700' },
  part: { marginBottom: spacing.sm },
  divider: { marginVertical: spacing.sm },
});
