import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import BottomSheet from './BottomSheet';
import Button from './Button';
import CategoryPicker from './CategoryPicker';
import MonthSwitcher from './MonthSwitcher';
import TextField from './TextField';
import { useAppTheme } from '../context/ThemeContext';
import { useResetOnOpen } from '../hooks/useResetOnOpen';
import { financedAmount, installmentAmount, MAX_INSTALLMENTS, MIN_INSTALLMENTS } from '../utils/installments';
import { amountToInput, formatAmountInput, formatMoney, formatMonth, parseAmount, shiftMonth } from '../utils/money';
import { radius, spacing } from '../theme/themes';

function parseCount(text) {
  const count = /^\d+$/.test(text.trim()) ? Number(text) : 0;
  return count >= MIN_INSTALLMENTS && count <= MAX_INSTALLMENTS ? count : null;
}

// Taksitli alışveriş ekleme / düzenleme formu. month: yeni kayıtta önerilen ilk taksit ayı.
export default function InstallmentFormSheet({ visible, initial, month, onSubmit, onDelete, onClose }) {
  const { colors } = useAppTheme();
  const isEdit = !!initial;

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [downText, setDownText] = useState('');
  const [downMonth, setDownMonth] = useState(month);
  const [countText, setCountText] = useState('');
  const [firstMonth, setFirstMonth] = useState(month);
  const [category, setCategory] = useState('kredi');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useResetOnOpen(visible, () => {
    setErrors({});
    setSaving(false);
    setTitle(initial?.title ?? '');
    setAmount(amountToInput(initial?.totalAmount));
    setDownText(initial?.downPayment ? amountToInput(initial.downPayment) : '');
    setDownMonth(initial?.downPaymentMonth ?? initial?.firstMonth ?? month);
    setCountText(initial ? String(initial.count) : '');
    setFirstMonth(initial?.firstMonth ?? month);
    setCategory(initial?.category ?? 'kredi');
  });

  const totalAmount = parseAmount(amount);
  // Peşinat isteğe bağlıdır: boşsa 0, geçersiz yazılmışsa null
  const downPayment = downText.trim() ? parseAmount(downText) : 0;
  const isDownValid = downPayment !== null && (!totalAmount || downPayment < totalAmount);
  const count = parseCount(countText);
  const financed = totalAmount && isDownValid ? financedAmount({ totalAmount, downPayment }) : null;

  async function handleSave() {
    const nextErrors = {
      title: title.trim() ? null : 'Açıklama gerekli.',
      amount: totalAmount && totalAmount > 0 ? null : 'Geçerli bir tutar girin (ör. 12.000).',
      down: isDownValid ? null : 'Peşinat toplam tutardan az olmalı.',
      downMonth:
        downPayment > 0 && downMonth > firstMonth ? 'Peşinat, ilk taksitten sonraki bir ayda olamaz.' : null,
      count: count ? null : `Taksit sayısı ${MIN_INSTALLMENTS} ile ${MAX_INSTALLMENTS} arasında olmalı.`,
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSaving(true);
    try {
      await onSubmit({ title, totalAmount, downPayment, downPaymentMonth: downMonth, count, firstMonth, category });
      onClose();
    } catch (e) {
      Alert.alert('Kaydedilemedi', e.message);
      setSaving(false);
    }
  }

  function confirmDelete() {
    Alert.alert('Silinsin mi?', `"${initial.title}" geçmiş ve gelecek bütün taksitleriyle silinecek.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await onDelete(initial.id);
            onClose();
          } catch (e) {
            Alert.alert('Silinemedi', e.message);
          }
        },
      },
    ]);
  }

  return (
    <BottomSheet visible={visible} title={isEdit ? 'Taksiti düzenle' : 'Taksit ekle'} onClose={onClose}>
      <TextField
        label="Açıklama"
        placeholder="ör. Telefon, Beyaz eşya"
        value={title}
        onChangeText={setTitle}
        error={errors.title}
      />
      <TextField
        label="Toplam tutar (₺)"
        placeholder="0,00"
        value={amount}
        onChangeText={(t) => setAmount(formatAmountInput(t))}
        error={errors.amount}
        keyboardType="decimal-pad"
      />
      <View style={styles.row}>
        <TextField
          label="Peşinat (isteğe bağlı)"
          placeholder="0,00"
          value={downText}
          onChangeText={(t) => setDownText(formatAmountInput(t))}
          error={errors.down}
          keyboardType="decimal-pad"
          style={styles.amount}
        />
        <TextField
          label="Taksit sayısı"
          placeholder="ör. 6"
          value={countText}
          onChangeText={setCountText}
          error={errors.count}
          keyboardType="number-pad"
          maxLength={3}
          style={styles.count}
        />
      </View>

      {downPayment > 0 ? (
        <>
          <Text style={[styles.label, { color: colors.textMuted }]}>Peşinatın ödendiği ay</Text>
          <MonthSwitcher month={downMonth} onChange={setDownMonth} />
          {errors.downMonth ? (
            <Text style={[styles.error, { color: colors.danger }]}>{errors.downMonth}</Text>
          ) : null}
        </>
      ) : null}

      <Text style={[styles.label, { color: colors.textMuted }]}>İlk taksit ayı</Text>
      <MonthSwitcher month={firstMonth} onChange={setFirstMonth} />

      {financed && count ? (
        <View style={[styles.preview, { backgroundColor: colors.surfaceAlt }]}>
          <Text style={[styles.previewAmount, { color: colors.text }]}>
            {`Ayda ${formatMoney(installmentAmount(financed, count))}`}
          </Text>
          {downPayment > 0 ? (
            <Text style={{ color: colors.textMuted }}>
              {`Peşin ${formatMoney(downPayment)} · Taksitlere kalan ${formatMoney(financed)}`}
            </Text>
          ) : null}
          <Text style={{ color: colors.textMuted }}>
            {`Son taksit: ${formatMonth(shiftMonth(firstMonth, count - 1))}`}
          </Text>
        </View>
      ) : null}

      <Text style={[styles.label, { color: colors.textMuted }]}>Kategori</Text>
      <CategoryPicker value={category} onChange={setCategory} />

      <Text style={[styles.hint, { color: colors.textMuted }]}>
        Peşinat ve taksitler bütçenden kendiliğinden düşülür; aynı ödemeyi ayrıca harcama ya da sabit gider olarak ekleme.
      </Text>

      <View style={styles.actions}>
        <Button title={isEdit ? 'Değişiklikleri kaydet' : 'Kaydet'} onPress={handleSave} loading={saving} />
        {isEdit ? <Button title="Sil" variant="danger" onPress={confirmDelete} /> : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  amount: { flex: 3 },
  count: { flex: 2 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  error: { fontSize: 12, marginTop: -spacing.sm, marginBottom: spacing.md },
  preview: { borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md, gap: 2 },
  previewAmount: { fontSize: 17, fontWeight: '800' },
  hint: { fontSize: 13, lineHeight: 18, marginTop: spacing.md },
  actions: { gap: spacing.sm, marginTop: spacing.md },
});
