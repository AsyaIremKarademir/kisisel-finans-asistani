import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import Button from '../components/Button';
import Card from '../components/Card';
import Divider from '../components/Divider';
import ExpenseRow from '../components/ExpenseRow';
import FutureInstallmentsCard from '../components/FutureInstallmentsCard';
import InstallmentFormSheet from '../components/InstallmentFormSheet';
import MonthSwitcher from '../components/MonthSwitcher';
import Screen from '../components/Screen';
import SectionHeader from '../components/SectionHeader';
import StatementCard from '../components/StatementCard';
import StatementHero from '../components/StatementHero';
import { useAppTheme } from '../context/ThemeContext';
import { useStatement } from '../hooks/useStatement';
import {
  addInstallmentPlan,
  deleteInstallmentPlan,
  updateInstallmentPlan,
} from '../db/installmentRepository';
import { planStatus } from '../utils/installments';
import { currentMonthKey, formatMoney, formatMonth } from '../utils/money';
import { spacing } from '../theme/themes';

function planSubtitle(plan, status) {
  if (status.isFinished) return `Bitti · ${formatMonth(status.lastMonth)}`;
  if (status.downPaymentDue > 0) {
    return status.no
      ? `Peşinat + ${status.no}/${plan.count} · Son: ${formatMonth(status.lastMonth)}`
      : `Peşinat · ${plan.count} taksit kaldı`;
  }
  if (!status.isStarted) return `${plan.count} taksit · ${formatMonth(plan.firstMonth)} başlıyor`;
  return `${status.no}/${plan.count} · Son: ${formatMonth(status.lastMonth)}`;
}

// Satırda gösterilen tutar: biten planda toplam, peşinat ayında o ay ödenenlerin toplamı.
function planAmount(plan, status) {
  if (status.isFinished) return plan.totalAmount;
  if (status.downPaymentDue > 0) return status.downPaymentDue + (status.no ? status.amount : 0);
  return status.amount;
}

// Taksitler ve aylık ekstre: Bütçe ekranındaki karttan ve Özet'teki kısayoldan açılır.
export default function InstallmentsScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams();
  const [month, setMonth] = useState(params.month ?? currentMonthKey());
  const { statement, failed, reload, db, userId } = useStatement(month);
  // form: { item: düzenlenen plan veya null }; kapalıyken null
  const [form, setForm] = useState(null);

  async function handleSubmit(data) {
    if (form.item) await updateInstallmentPlan(db, userId, form.item.id, data);
    else await addInstallmentPlan(db, userId, data);
    await reload();
  }

  async function handleDelete(id) {
    await deleteInstallmentPlan(db, userId, id);
    await reload();
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Geri"
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Taksitler</Text>
      </View>
      <MonthSwitcher month={month} onChange={setMonth} />

      {failed ? (
        <Card>
          <Text style={[styles.empty, { color: colors.textMuted }]}>Ekstre yüklenemedi.</Text>
          <Button title="Tekrar dene" variant="secondary" onPress={reload} />
        </Card>
      ) : !statement ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <StatementContent
          statement={statement}
          onAdd={() => setForm({ item: null })}
          onSelect={(item) => setForm({ item })}
        />
      )}

      <InstallmentFormSheet
        visible={!!form}
        initial={form?.item ?? null}
        month={month}
        onSubmit={handleSubmit}
        onDelete={handleDelete}
        onClose={() => setForm(null)}
      />
    </Screen>
  );
}

function StatementContent({ statement, onAdd, onSelect }) {
  const { colors } = useAppTheme();
  const { future, projection } = statement;
  // Biten taksitler listenin sonunda gösterilir.
  const plans = statement.plans
    .map((plan) => ({ plan, status: planStatus(plan, statement.month) }))
    .sort((a, b) => Number(a.status.isFinished) - Number(b.status.isFinished));

  return (
    <>
      <StatementHero statement={statement} />

      <SectionHeader title="Taksitlerim" actionLabel="Ekle" onAction={onAdd} />
      <Card>
        {plans.length === 0 ? (
          <Text style={[styles.empty, { color: colors.textMuted }]}>
            Taksitli alışverişlerini ekle; her ayın taksiti bütçenden kendiliğinden düşülsün.
          </Text>
        ) : (
          plans.map(({ plan, status }, i) => (
            <View key={plan.id} style={status.isFinished && styles.finished}>
              {i > 0 ? <Divider /> : null}
              <ExpenseRow
                title={plan.title}
                subtitle={planSubtitle(plan, status)}
                amount={planAmount(plan, status)}
                category={plan.category}
                showMinus={false}
                onPress={() => onSelect(plan)}
              />
            </View>
          ))
        )}
      </Card>

      <SectionHeader title="Aylık ekstre" subtitle={`${formatMonth(statement.month)} gelir ve giderlerin`} />
      <StatementCard statement={statement} />

      {future.total > 0 ? (
        <>
          <SectionHeader
            title="Gelecek taksitler"
            subtitle={`Toplam ${formatMoney(future.total)} · Son: ${formatMonth(future.lastMonth)}`}
          />
          <FutureInstallmentsCard future={future} projection={projection} />
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  title: { fontSize: 28, fontWeight: '800' },
  loader: { marginTop: spacing.xl },
  empty: { paddingVertical: spacing.sm, lineHeight: 20 },
  finished: { opacity: 0.55 },
});
