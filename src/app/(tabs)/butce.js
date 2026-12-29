import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import Screen from '../../components/Screen';
import BudgetOverviewCard from '../../components/BudgetOverviewCard';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Divider from '../../components/Divider';
import MonthSwitcher from '../../components/MonthSwitcher';
import SectionHeader from '../../components/SectionHeader';
import ExpenseRow from '../../components/ExpenseRow';
import ExpenseFilters from '../../components/ExpenseFilters';
import ExpenseFormSheet from '../../components/ExpenseFormSheet';
import FixedExpensesCard from '../../components/FixedExpensesCard';
import InstallmentsLinkCard from '../../components/InstallmentsLinkCard';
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
import { syncReminders } from '../../services/reminderService';
import { askReceiptSource, getPendingReceiptImage, pickReceiptImage } from '../../services/receiptScanService';
import { OcrError, readReceiptText } from '../../services/ocrService';
import { parseReceipt } from '../../utils/receiptParser';
import { deleteReceiptImage, getReceiptUri, saveReceiptImage } from '../../services/receiptStorage';
import { currentMonthKey, formatDay, formatMoney, formatRelativeDay } from '../../utils/money';
import { filterExpenses, groupExpenses } from '../../utils/expenseFilters';
import { radius, spacing } from '../../theme/themes';

export default function BudgetScreen() {
  const { colors } = useAppTheme();
  const [month, setMonth] = useState(currentMonthKey());
  const { summary, loading, reload, db, userId } = useMonthSummary(month);

  const [incomeOpen, setIncomeOpen] = useState(false);
  // form: { mode: 'fixed' | 'expense', item: kayıt veya null }
  const [form, setForm] = useState(null);

  // Harcamalar listesi için arama, kategori filtresi ve sıralama
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(null);
  const [sort, setSort] = useState('newest');

  const expenses = summary?.expenses;
  const visibleExpenses = useMemo(
    () => filterExpenses(expenses ?? [], { query, category, sort }),
    [expenses, query, category, sort]
  );
  const sections = useMemo(() => groupExpenses(visibleExpenses, sort), [visibleExpenses, sort]);
  const visibleTotal = useMemo(
    () => visibleExpenses.reduce((sum, e) => sum + e.amount, 0),
    [visibleExpenses]
  );
  const isFiltering = query.trim() !== '' || category !== null;

  const [scanning, setScanning] = useState(false);
  // Fiş taraması sonucu: { imageUri, text, prefill }; harcama formunda gösterilir.
  // Fotoğraf, harcama kaydedilene kadar geçici klasörde kalır.
  const [scan, setScan] = useState(null);

  // Fotoğraftaki yazı okunur, içinden tutar, tarih, kategori ve başlık çıkarılır ve
  // harcama formu bunlarla dolu açılır; kullanıcı kontrol edip kaydeder. Okuma
  // başarısız olursa form boş açılır, bilgiler elle girilir.
  const handleReceiptImage = useCallback(async (uri) => {
    if (!uri) return;
    setScanning(true);
    let text = null;
    try {
      text = await readReceiptText(uri);
    } catch (e) {
      const message = e instanceof OcrError ? e.message : 'Beklenmeyen bir hata oluştu.';
      Alert.alert('Fiş okunamadı', `${message}\n\nBilgileri elle girebilirsin.`);
    } finally {
      setScanning(false);
    }

    const parsed = text ? parseReceipt(text) : null;
    // Harcama fişin tarihindeki aya yazılır; tarih okunamadıysa bu aya.
    setMonth(parsed?.date ? parsed.date.slice(0, 7) : currentMonthKey());
    setScan({
      imageUri: uri,
      text,
      prefill: parsed
        ? {
            title: parsed.title,
            amount: parsed.amount,
            category: parsed.category,
            day: parsed.date ? Number(parsed.date.slice(8, 10)) : null,
          }
        : null,
    });
    setForm({ mode: 'expense', item: null });
  }, []);

  // Android kamera sırasında uygulamayı kapattıysa, yarım kalan fiş fotoğrafını geri al.
  useEffect(() => {
    getPendingReceiptImage().then(handleReceiptImage).catch(() => {});
  }, [handleReceiptImage]);

  const scanReceipt = useCallback(async () => {
    if (scanning) return;
    const source = await askReceiptSource();
    if (!source) return;
    await handleReceiptImage(await pickReceiptImage(source));
  }, [scanning, handleReceiptImage]);

  // Özet'teki kısayollar bu ekranı action ile açar: 'expense' harcama formunu,
  // 'scan' fiş taramayı başlatır. Parametre hemen silinir ki sekmeye dönünce tekrarlanmasın.
  const { action } = useLocalSearchParams();
  useFocusEffect(
    useCallback(() => {
      if (!action) return;
      router.setParams({ action: undefined });
      if (action === 'expense') {
        setMonth(currentMonthKey());
        setForm({ mode: 'expense', item: null });
      } else if (action === 'scan') {
        scanReceipt();
      }
    }, [action, scanReceipt])
  );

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
      syncReminders(db, userId);
    } else if (item) {
      await updateExpense(db, userId, item.id, data);
    } else {
      await addExpense(db, userId, { ...data, receiptFile: await keepScannedReceipt() });
    }
    await reload();
  }

  // Taranan fotoğrafı kalıcı klasöre kaydeder. Kaydedilemezse harcama yine eklenir,
  // sadece fotoğrafsız kalır.
  async function keepScannedReceipt() {
    if (!scan?.imageUri) return null;
    try {
      return await saveReceiptImage(scan.imageUri);
    } catch (e) {
      console.warn('Fiş fotoğrafı kaydedilemedi:', e);
      Alert.alert('Fotoğraf kaydedilemedi', 'Harcama eklendi ama fiş fotoğrafı saklanamadı.');
      return null;
    }
  }

  async function handleDelete(id) {
    if (form.mode === 'fixed') {
      await deleteFixedExpense(db, userId, id);
      syncReminders(db, userId);
    } else {
      await deleteExpense(db, userId, id);
      deleteReceiptImage(form.item?.receiptFile);
    }
    await reload();
  }

  function closeForm() {
    setForm(null);
    setScan(null);
  }

  function clearFilters() {
    setQuery('');
    setCategory(null);
  }

  const hasExpenses = summary.expenses.length > 0;

  // Liste başlığı: ay seçimi, bütçe özeti, sabit giderler ve harcama filtreleri
  const listHeader = (
    <>
      <Text style={[styles.title, { color: colors.text }]}>Bütçe</Text>
      <MonthSwitcher month={month} onChange={setMonth} />

      <BudgetOverviewCard summary={summary} onPress={() => setIncomeOpen(true)} />
      <FixedExpensesCard
        items={summary.fixed}
        total={summary.fixedTotal}
        onAdd={() => setForm({ mode: 'fixed', item: null })}
        onSelect={(item) => setForm({ mode: 'fixed', item })}
      />

      <InstallmentsLinkCard items={summary.installments} total={summary.installmentTotal} month={month} />

      {/* Bu ayki harcamalar */}
      <SectionHeader
        title="Harcamalar"
        subtitle={
          isFiltering
            ? `${visibleExpenses.length} sonuç · toplam ${formatMoney(visibleTotal)}`
            : `Bu ay toplam ${formatMoney(summary.expenseTotal)}`
        }
      />
      <View style={styles.actions}>
        <Button
          title="Harcama ekle"
          onPress={() => setForm({ mode: 'expense', item: null })}
          style={styles.action}
        />
        <Button
          title="Fiş tara"
          variant="secondary"
          loading={scanning}
          onPress={scanReceipt}
          style={styles.action}
        />
      </View>
      {hasExpenses ? (
        <ExpenseFilters
          query={query}
          onQueryChange={setQuery}
          category={category}
          onCategoryChange={setCategory}
          sort={sort}
          onSortChange={setSort}
        />
      ) : null}
    </>
  );

  const listEmpty = (
    <Card>
      {hasExpenses ? (
        <>
          <EmptyText text="Aramana uyan harcama bulunamadı." />
          <Pressable onPress={clearFilters} hitSlop={8}>
            <Text style={[styles.clearFilters, { color: colors.primary }]}>Filtreleri temizle</Text>
          </Pressable>
        </>
      ) : (
        <EmptyText text="Market, yemek, ulaşım gibi tek seferlik harcamalarını buraya ekle." />
      )}
    </Card>
  );

  function renderDayHeader({ section }) {
    if (!section.day) return null;
    return (
      <View style={styles.dayHeader}>
        <Text style={[styles.dayLabel, { color: colors.text }]}>{formatRelativeDay(section.day)}</Text>
        <Text style={[styles.dayTotal, { color: colors.textMuted }]}>{formatMoney(section.total)}</Text>
      </View>
    );
  }

  // Her günün satırları tek bir kart gibi görünsün diye ilk ve son satırın köşeleri yuvarlatılır.
  function renderExpense({ item, index, section }) {
    const isFirst = index === 0;
    const isLast = index === section.data.length - 1;
    return (
      <View
        style={[
          styles.listItem,
          { backgroundColor: colors.surface, borderColor: colors.border },
          isFirst && styles.listItemFirst,
          isLast && styles.listItemLast,
        ]}
      >
        <ExpenseRow
          title={item.title}
          // Gün başlıkta yazıyorsa satırda kategori adı gösterilir.
          subtitle={section.day ? undefined : formatDay(item.spentOn)}
          amount={item.amount}
          category={item.category}
          hasReceipt={!!item.receiptFile}
          onPress={() => setForm({ mode: 'expense', item })}
        />
      </View>
    );
  }

  return (
    <Screen edges={['top']} scroll={false} contentStyle={styles.noPadding}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderExpense}
        renderSectionHeader={renderDayHeader}
        stickySectionHeadersEnabled={false}
        ItemSeparatorComponent={ExpenseSeparator}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />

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
        scan={scan}
        receiptUri={form?.item ? getReceiptUri(form.item.receiptFile) : (scan?.imageUri ?? null)}
        onClose={closeForm}
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </Screen>
  );
}

// Satırlar arasındaki çizgi; kartın kenarlıkları kesilmesin diye satırla aynı zeminde çizilir.
function ExpenseSeparator() {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.listItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Divider />
    </View>
  );
}

function EmptyText({ text }) {
  const { colors } = useAppTheme();
  return <Text style={[styles.empty, { color: colors.textMuted }]}>{text}</Text>;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '800', marginTop: spacing.sm, marginBottom: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  action: { flex: 1, paddingHorizontal: spacing.sm },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  dayLabel: { fontSize: 14, fontWeight: '700' },
  dayTotal: { fontSize: 13, fontWeight: '600' },
  empty: { paddingVertical: spacing.sm, lineHeight: 20 },
  clearFilters: { fontWeight: '700', paddingBottom: spacing.xs },
  noPadding: { padding: 0 },
  listContent: { flexGrow: 1, padding: spacing.lg },
  listItem: { borderLeftWidth: 1, borderRightWidth: 1, paddingHorizontal: spacing.md },
  listItemFirst: {
    borderTopWidth: 1,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: spacing.sm,
  },
  listItemLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    paddingBottom: spacing.sm,
    marginBottom: spacing.md,
  },
});
