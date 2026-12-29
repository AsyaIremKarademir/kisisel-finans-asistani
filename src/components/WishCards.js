import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import Card from './Card';
import ProgressBar from './ProgressBar';
import { useAppTheme } from '../context/ThemeContext';
import { formatMoney } from '../utils/money';
import {
  formatTimeLeft,
  formatWorkDays,
  formatWorkHours,
  waitRatio,
  workComment,
  workHours,
} from '../utils/wishlist';
import { radius, spacing } from '../theme/themes';

// Süresi dolan istek: hâlâ isteniyor mu diye sorar.
export function DueCard({ wish, income, onKeep, onRescue }) {
  const { colors } = useAppTheme();
  const hours = workHours(wish.amount, income);
  const days = hours !== null ? formatWorkDays(hours) : null;
  return (
    <Card style={[styles.dueCard, { borderColor: colors.warning }]}>
      <View style={styles.dueTop}>
        <Text style={styles.dueEmoji}>🤔</Text>
        <View style={styles.flex}>
          <Text style={[styles.dueQuestion, { color: colors.warning }]}>Hâlâ istiyor musun?</Text>
          <Text style={[styles.dueTitle, { color: colors.text }]}>{wish.title}</Text>
          <Text style={[styles.dueAmount, { color: colors.text }]}>{formatMoney(wish.amount)}</Text>
        </View>
      </View>
      {hours !== null ? (
        <View style={[styles.workBox, { backgroundColor: colors.surfaceAlt }]}>
          <Text style={[styles.workHours, { color: colors.text }]}>
            {`⏳ ${formatWorkHours(hours)} çalışma`}
            {days ? <Text style={[styles.workDays, { color: colors.textMuted }]}>{`  ${days}`}</Text> : null}
          </Text>
          <Text style={[styles.small, { color: colors.textMuted }]}>{workComment(hours)}</Text>
        </View>
      ) : null}
      <View style={styles.dueActions}>
        <Button title="Evet 😍" variant="secondary" onPress={onKeep} style={styles.flex} />
        <Button title="Hayır 🙅" onPress={onRescue} style={styles.flex} />
      </View>
    </Card>
  );
}

// Bekleme süresi dolmamış istek
export function WantCard({ wish, income, now, onRescue, onRemove }) {
  const { colors } = useAppTheme();
  const hours = workHours(wish.amount, income);
  return (
    <Card>
      <View style={styles.wantTop}>
        <Text style={[styles.flex, styles.title, { color: colors.text }]}>{wish.title}</Text>
        <Text style={[styles.title, { color: colors.text }]}>{formatMoney(wish.amount)}</Text>
      </View>
      {hours !== null ? (
        <Text style={[styles.small, { color: colors.textMuted }]}>
          {`${formatWorkHours(hours)} çalışma · ${workComment(hours)}`}
        </Text>
      ) : null}

      <View style={styles.waitRow}>
        <View style={styles.flex}>
          <ProgressBar ratio={waitRatio(wish, now)} height={6} />
        </View>
        <Text style={[styles.timeLeft, { color: colors.textMuted }]}>
          {`${formatTimeLeft(wish.askAt - now)} kaldı`}
        </Text>
      </View>

      <View style={styles.wantActions}>
        <Pressable
          onPress={onRescue}
          hitSlop={6}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.rescueChip,
            { backgroundColor: `${colors.success}26`, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Ionicons name="wallet" size={16} color={colors.success} />
          <Text style={[styles.rescueText, { color: colors.text }]}>Vazgeçtim</Text>
        </Pressable>
        <DeleteButton title={wish.title} onPress={onRemove} />
      </View>
    </Card>
  );
}

// İhtiyaç: soldaki boş daireye dokununca alındı sayılır.
export function NeedRow({ wish, onBuy, onRemove }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.needRow}>
      <Pressable
        onPress={onBuy}
        accessibilityRole="button"
        accessibilityLabel={`${wish.title}: aldım`}
        style={({ pressed }) => [styles.needMain, { opacity: pressed ? 0.7 : 1 }]}
      >
        <Ionicons name="ellipse-outline" size={26} color={colors.primary} />
        <Text style={[styles.flex, styles.needTitle, { color: colors.text }]}>{wish.title}</Text>
        <Text style={[styles.needAmount, { color: colors.text }]}>{formatMoney(wish.amount)}</Text>
      </Pressable>
      <DeleteButton title={wish.title} onPress={onRemove} />
    </View>
  );
}

function DeleteButton({ title, onPress }) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${title}: sil`}>
      <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700' },
  small: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  dueCard: { borderWidth: 2 },
  dueTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  dueEmoji: { fontSize: 44 },
  dueQuestion: { fontSize: 13, fontWeight: '700' },
  dueTitle: { fontSize: 18, fontWeight: '800', marginVertical: 2 },
  dueAmount: { fontSize: 15, fontWeight: '700' },
  dueActions: { flexDirection: 'row', gap: spacing.sm },
  workBox: { borderRadius: radius.md, padding: spacing.sm + 4, marginBottom: spacing.md },
  workHours: { fontSize: 15, fontWeight: '800' },
  workDays: { fontSize: 13, fontWeight: '600' },
  wantTop: { flexDirection: 'row', gap: spacing.md },
  waitRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  timeLeft: { fontSize: 12, fontWeight: '600' },
  wantActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  rescueChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md - 2,
    paddingVertical: spacing.sm,
  },
  rescueText: { fontSize: 13, fontWeight: '700' },
  needRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  needMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md - 4,
  },
  needTitle: { fontSize: 15, fontWeight: '600' },
  needAmount: { fontSize: 15, fontWeight: '700' },
});
