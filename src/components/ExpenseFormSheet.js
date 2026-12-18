import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import BottomSheet from './BottomSheet';
import TextField from './TextField';
import Button from './Button';
import CategoryPicker from './CategoryPicker';
import { useAppTheme } from '../context/ThemeContext';
import { useResetOnOpen } from '../hooks/useResetOnOpen';
import { amountToInput, currentMonthKey, daysInMonth, formatAmountInput, formatMonth, parseAmount } from '../utils/money';
import { radius, spacing } from '../theme/themes';

// Hem sabit gider (mode="fixed") hem tek seferlik harcama (mode="expense") için ortak form.
// scanText: fiş taramasından gelen yazı; varsa formun üstünde kontrol için gösterilir.
export default function ExpenseFormSheet({ visible, mode, initial, month, scanText, onSubmit, onDelete, onClose }) {
  const { colors } = useAppTheme();
  const isFixed = mode === 'fixed';
  const isEdit = !!initial;

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('diger');
  const [day, setDay] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Form her açıldığında alanlar sıfırlanır / düzenlenen kayıtla doldurulur.
  useResetOnOpen(visible, () => {
    setErrors({});
    setSaving(false);
    if (initial) {
      setName(isFixed ? initial.name : initial.title);
      setAmount(amountToInput(initial.amount));
      setCategory(initial.category);
      setDay(
        isFixed
          ? initial.dueDay ? String(initial.dueDay) : ''
          : String(Number(initial.spentOn.slice(8, 10)))
      );
    } else {
      setName('');
      setAmount('');
      setCategory(isFixed ? 'fatura' : 'market');
      setDay(isFixed || month !== currentMonthKey() ? '' : String(new Date().getDate()));
    }
  });

  const maxDay = isFixed ? 31 : daysInMonth(month);

  async function handleSave() {
    const parsedAmount = parseAmount(amount);
    const parsedDay = day.trim() ? Number(day) : null;
    const nextErrors = {
      name: name.trim() ? null : isFixed ? 'Gider adı gerekli.' : 'Açıklama gerekli.',
      amount: parsedAmount && parsedAmount > 0 ? null : 'Geçerli bir tutar girin (ör. 1250,50).',
      day:
        parsedDay === null
          ? isFixed
            ? null
            : 'Harcama günü gerekli.'
          : Number.isInteger(parsedDay) && parsedDay >= 1 && parsedDay <= maxDay
            ? null
            : `Gün 1 ile ${maxDay} arasında olmalı.`,
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSaving(true);
    try {
      if (isFixed) {
        await onSubmit({ name, amount: parsedAmount, category, dueDay: parsedDay });
      } else {
        const spentOn = `${month}-${String(parsedDay).padStart(2, '0')}`;
        await onSubmit({ title: name, amount: parsedAmount, category, spentOn });
      }
      onClose();
    } catch (e) {
      Alert.alert('Kaydedilemedi', e.message);
      setSaving(false);
    }
  }

  function confirmDelete() {
    Alert.alert('Silinsin mi?', `"${name}" kalıcı olarak silinecek.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await onDelete(initial.id);
          onClose();
        },
      },
    ]);
  }

  const title = isFixed
    ? isEdit ? 'Sabit gideri düzenle' : 'Sabit gider ekle'
    : isEdit ? 'Harcamayı düzenle' : 'Harcama ekle';

  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      {scanText && !isEdit ? (
        <View style={[styles.scanBox, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textMuted }]}>Fişten okunan yazı</Text>
          <ScrollView style={styles.scanScroll} nestedScrollEnabled>
            <Text style={[styles.scanText, { color: colors.text }]} selectable>
              {scanText}
            </Text>
          </ScrollView>
        </View>
      ) : null}
      <TextField
        label={isFixed ? 'Gider adı' : 'Açıklama'}
        placeholder={isFixed ? 'ör. Kira, İnternet, Netflix' : 'ör. Haftalık market'}
        value={name}
        onChangeText={setName}
        error={errors.name}
      />
      <TextField
        label="Tutar (₺)"
        placeholder="0,00"
        value={amount}
        onChangeText={(t) => setAmount(formatAmountInput(t))}
        error={errors.amount}
        keyboardType="decimal-pad"
      />
      <TextField
        label={isFixed ? 'Her ayın kaçında ödeniyor? (isteğe bağlı)' : `Gün (${formatMonth(month)})`}
        placeholder={isFixed ? 'ör. 5' : `1 - ${maxDay}`}
        value={day}
        onChangeText={setDay}
        error={errors.day}
        keyboardType="number-pad"
        maxLength={2}
      />

      <Text style={[styles.label, { color: colors.textMuted }]}>Kategori</Text>
      <CategoryPicker value={category} onChange={setCategory} />

      <View style={styles.actions}>
        <Button title={isEdit ? 'Değişiklikleri kaydet' : 'Kaydet'} onPress={handleSave} loading={saving} />
        {isEdit ? <Button title="Sil" variant="danger" onPress={confirmDelete} /> : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  actions: { gap: spacing.sm, marginTop: spacing.lg },
  scanBox: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  scanScroll: { maxHeight: 140 },
  scanText: { fontSize: 13, lineHeight: 18 },
});
