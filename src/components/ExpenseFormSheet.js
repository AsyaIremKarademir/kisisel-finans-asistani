import { useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BottomSheet from './BottomSheet';
import TextField from './TextField';
import Button from './Button';
import CategoryPicker from './CategoryPicker';
import { useAppTheme } from '../context/ThemeContext';
import { useResetOnOpen } from '../hooks/useResetOnOpen';
import { amountToInput, currentMonthKey, daysInMonth, formatAmountInput, formatMonth, parseAmount } from '../utils/money';
import { radius, spacing } from '../theme/themes';

// Hem sabit gider (mode="fixed") hem tek seferlik harcama (mode="expense") için ortak form.
// scan: fiş taramasının sonucu ({ imageUri, text, prefill }). Varsa yeni harcama formu
// okunan bilgilerle dolu açılır ve okunan yazı kontrol için formun üstünde gösterilir.
// receiptUri: harcamanın fiş fotoğrafı; varsa küçük önizlemesi gösterilir, dokununca büyür.
export default function ExpenseFormSheet({
  visible,
  mode,
  initial,
  month,
  scan,
  receiptUri,
  onSubmit,
  onDelete,
  onClose,
}) {
  const { colors } = useAppTheme();
  const isFixed = mode === 'fixed';
  const isEdit = !!initial;
  const prefill = !isEdit && !isFixed ? scan?.prefill : null;

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('diger');
  const [day, setDay] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);

  // Form her açıldığında alanlar sıfırlanır / düzenlenen kayıtla doldurulur.
  useResetOnOpen(visible, () => {
    setErrors({});
    setSaving(false);
    setViewerOpen(false);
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
      setName(prefill?.title ?? '');
      setAmount(prefill?.amount ? amountToInput(prefill.amount) : '');
      setCategory(prefill?.category ?? (isFixed ? 'fatura' : 'market'));
      setDay(
        prefill?.day
          ? String(prefill.day)
          : isFixed || month !== currentMonthKey() ? '' : String(new Date().getDate())
      );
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
      {receiptUri && !isFixed ? (
        <Pressable
          onPress={() => setViewerOpen(true)}
          style={[styles.receiptRow, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
        >
          <Image source={{ uri: receiptUri }} style={styles.receiptThumb} />
          <View style={styles.flex}>
            <Text style={[styles.scanTitle, { color: colors.text }]}>Fiş fotoğrafı</Text>
            <Text style={[styles.scanHint, styles.noMargin, { color: colors.textMuted }]}>
              {isEdit ? 'Büyütmek için dokun' : 'Harcamayla birlikte saklanacak'}
            </Text>
          </View>
          <Ionicons name="expand-outline" size={18} color={colors.textMuted} />
        </Pressable>
      ) : null}
      {prefill ? (
        <View style={[styles.scanBox, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
          <Text style={[styles.scanTitle, { color: colors.text }]}>Fişten okunan bilgiler dolduruldu</Text>
          <Text style={[styles.scanHint, { color: colors.textMuted }]}>
            {missingFieldsHint(prefill)}
          </Text>
          <Text style={[styles.label, { color: colors.textMuted }]}>Fişten okunan yazı</Text>
          <ScrollView style={styles.scanScroll} nestedScrollEnabled>
            <Text style={[styles.scanText, { color: colors.text }]} selectable>
              {scan.text}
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
      <Modal visible={viewerOpen} transparent animationType="fade" onRequestClose={() => setViewerOpen(false)}>
        <Pressable style={styles.viewer} onPress={() => setViewerOpen(false)}>
          {receiptUri ? <Image source={{ uri: receiptUri }} style={styles.viewerImage} resizeMode="contain" /> : null}
          <View style={styles.viewerClose}>
            <Ionicons name="close" size={28} color="#fff" />
          </View>
        </Pressable>
      </Modal>
    </BottomSheet>
  );
}

// Fişten okunamayan alanları kullanıcıya söyler.
function missingFieldsHint(prefill) {
  const missing = [
    !prefill.title && 'açıklama',
    !prefill.amount && 'tutar',
    !prefill.day && 'tarih',
    !prefill.category && 'kategori',
  ].filter(Boolean);
  if (!missing.length) return 'Bilgileri kontrol edip kaydet.';
  return `Okunamayan alanlar: ${missing.join(', ')}. Bunları elle girip kaydet.`;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  noMargin: { marginBottom: 0 },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  receiptThumb: { width: 48, height: 64, borderRadius: radius.sm, backgroundColor: '#0006' },
  viewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center' },
  viewerImage: { width: '100%', height: '85%' },
  viewerClose: { position: 'absolute', top: 48, right: 20 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  actions: { gap: spacing.sm, marginTop: spacing.lg },
  scanBox: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  scanTitle: { fontSize: 15, fontWeight: '700' },
  scanHint: { fontSize: 13, marginTop: 4, marginBottom: spacing.md, lineHeight: 18 },
  scanScroll: { maxHeight: 120 },
  scanText: { fontSize: 13, lineHeight: 18 },
});
