import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import BottomSheet from './BottomSheet';
import TextField from './TextField';
import Button from './Button';
import { useAppTheme } from '../context/ThemeContext';
import { amountToInput, formatAmountInput, formatMonth, parseAmount } from '../utils/money';
import { spacing } from '../theme/themes';

export default function IncomeFormSheet({ visible, month, currentIncome, suggestedIncome, onSubmit, onClose }) {
  const { colors } = useAppTheme();
  const [value, setValue] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [wasVisible, setWasVisible] = useState(false);

  // Form her açıldığında mevcut (ya da önerilen) bütçeyle doldurulur.
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setError(null);
      setSaving(false);
      setValue(amountToInput(currentIncome ?? suggestedIncome));
    }
  }

  async function handleSave() {
    const parsed = parseAmount(value);
    if (parsed === null || parsed < 0) {
      setError('Geçerli bir tutar girin (ör. 35000).');
      return;
    }
    setSaving(true);
    try {
      await onSubmit(parsed);
      onClose();
    } catch (e) {
      Alert.alert('Kaydedilemedi', e.message);
      setSaving(false);
    }
  }

  return (
    <BottomSheet visible={visible} title="Aylık bütçe" onClose={onClose}>
      <Text style={[styles.info, { color: colors.textMuted }]}>
        {formatMonth(month)} ayı için kullanabileceğin toplam parayı (maaş, ek gelir vb.) gir.
      </Text>
      <TextField
        label="Aylık gelir / bütçe (₺)"
        placeholder="0,00"
        value={value}
        onChangeText={(t) => setValue(formatAmountInput(t))}
        error={error}
        keyboardType="decimal-pad"
        autoFocus
      />
      <Button title="Kaydet" onPress={handleSave} loading={saving} style={styles.button} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  info: { marginBottom: spacing.md, lineHeight: 20 },
  button: { marginTop: spacing.sm },
});
