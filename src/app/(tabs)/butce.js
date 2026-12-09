import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import Card from '../../components/Card';
import MonthSwitcher from '../../components/MonthSwitcher';
import SectionHeader from '../../components/SectionHeader';
import ExpenseRow from '../../components/ExpenseRow';
import ExpenseFormSheet from '../../components/ExpenseFormSheet';
import IncomeFormSheet from '../../components/IncomeFormSheet';
import { useAppTheme } from '../../context/ThemeContext';
import { useMonthSummary } from '../../hooks/useMonthSummary';
import {
  addExpense,
  addFixedExpense,
  deleteExpense,
  deleteFixedExpense,
  setMonthlyIncome,
  updateExpense,
  updateFixedExpense,
} from '../../db/budgetRepository';
import { syncFixedExpenseReminders } from '../../services/reminderService';
import { currentMonthKey, formatDay, formatMoney } from '../../utils/money';
import { radius, spacing } from '../../theme/themes';

export default function BudgetScreen() {
  const { colors } = useAppTheme();
  const [month, setMonth] = useState(currentMonthKey());
  const { summary, loading, reload, db, userId } = useMonthSummary(month);

  const [incomeOpen, setIncomeOpen] = useState(false);
  // form: { mode: 'fixed' | 'expense', item: kayıt veya null }
  const [form, setForm] = useState(null);

  if (loading || !summary) {
    return (
      <Screen edges={['top']} scroll={false} contentStyle={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </Screen>
    );
  }

  async function handleSubmit(data) {
    const { mode, item } = form;
    if (mode === 'fixed') {
      if (item) await updateFixedExpense(db, userId, item.id, data);
      else await addFixedExpense(db, userId, data);
      syncFixedExpenseReminders(db, userId);
    } else if (item) {
      await updateExpense(db, userId, item.id, data);
    } else {
      await addExpense(db, userId, data);
    }
    await reload();
  }

  async function handleDelete(id) {
    if (form.mode === 'fixed') {
      await deleteFixedExpense(db, userId, id);
      syncFixedExpenseReminders(db, userId);
    } else {
      await deleteExpense(db, userId, id);
    }
    await reload();
  }

  return (
    <Screen edges={['top']}>
      <Text style={[styles.title, { color: colors.text }]}>Bütçe</Text>
      <MonthSwitcher month={month} onChange={setMonth} />

      {/* Aylık gelir */}
      <Pressable onPress={() => setIncomeOpen(true)}>
        <Card style={styles.incomeCard}>
          <View style={styles.flex}>
            <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Aylık bütçe</Text>
            {summary.hasBudget ? (
              <Text style={[styles.incomeValue, { color: colors.text }]}>{formatMoney(summary.income)}</Text>
            ) : (
              <Text style={[styles.incomeEmpty, { color: colors.primary }]}>Bu ay için bütçe gir</Text>
            )}
          </View>
          <View style={[styles.editBadge, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="create-outline" size={20} color={colors.primary} />
          </View>
        </Card>
      </Pressable>

      {/* Sabit giderler */}
      <SectionHeader
        title="Sabit giderler"
        subtitle={`Her ay toplam ${formatMoney(summary.fixedTotal)}`}
        actionLabel="Ekle"
        onAction={() => setForm({ mode: 'fixed', item: null })}
      />
      <Card>
        {summary.fixed.length === 0 ? (
          <EmptyText text="Kira, fatura, abonelik gibi her ay ödediğin giderleri ekle." />
        ) : (
          summary.fixed.map((f, i) => (
            <View key={f.id}>
              {i > 0 ? <Divider /> : null}
              <ExpenseRow
                title={f.name}
                subtitle={f.dueDay ? `Her ayın ${f.dueDay}. günü` : undefined}
                amount={f.amount}
                category={f.category}
                onPress={() => setForm({ mode: 'fixed', item: f })}
              />
            </View>
          ))
        )}
      </Card>

      {/* Bu ayki harcamalar */}
      <SectionHeader
        title="Harcamalar"
        subtitle={`Bu ay toplam ${formatMoney(summary.expenseTotal)}`}
        actionLabel="Ekle"
        onAction={() => setForm({ mode: 'expense', item: null })}
      />
      <Card>
        {summary.expenses.length === 0 ? (
          <EmptyText text="Market, yemek, ulaşım gibi tek seferlik harcamalarını buraya ekle." />
        ) : (
          summary.expenses.map((e, i) => (
            <View key={e.id}>
              {i > 0 ? <Divider /> : null}
              <ExpenseRow
                title={e.title}
                subtitle={formatDay(e.spentOn)}
                amount={e.amount}
                category={e.category}
                onPress={() => setForm({ mode: 'expense', item: e })}
              />
            </View>
          ))
        )}
      </Card>

      <IncomeFormSheet
        visible={incomeOpen}
        month={month}
        currentIncome={summary.hasBudget ? summary.income : null}
        suggestedIncome={summary.suggestedIncome}
        onClose={() => setIncomeOpen(false)}
        onSubmit={async (value) => {
          await setMonthlyIncome(db, userId, month, value);
          await reload();
        }}
      />

      <ExpenseFormSheet
        visible={!!form}
        mode={form?.mode ?? 'expense'}
        initial={form?.item ?? null}
        month={month}
        onClose={() => setForm(null)}
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </Screen>
  );
}

function Divider() {
  const { colors } = useAppTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />;
}

function EmptyText({ text }) {
  const { colors } = useAppTheme();
  return <Text style={[styles.empty, { color: colors.textMuted }]}>{text}</Text>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '800', marginTop: spacing.sm, marginBottom: spacing.md },
  incomeCard: { flexDirection: 'row', alignItems: 'center' },
  cardLabel: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
  incomeValue: { fontSize: 26, fontWeight: '800' },
  incomeEmpty: { fontSize: 18, fontWeight: '700' },
  editBadge: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  empty: { paddingVertical: spacing.sm, lineHeight: 20 },
});
