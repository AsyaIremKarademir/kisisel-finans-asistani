import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import BottomSheet from './BottomSheet';
import TextField from './TextField';
import Button from './Button';
import { useAppTheme } from '../context/ThemeContext';
import { amountToInput, formatAmountInput, formatMoney, formatMonth, parseAmount } from '../utils/money';
import { spacing } from '../theme/themes';

// Ayın kalan parasının bir kısmını ya da tamamını birikime ayırma penceresi.
export default function SaveRemainingSheet({ visible, month, remaining, onSubmit, onClose }) {
  const { colors } = useAppTheme();
  const [value, setValue] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [wasVisible, setWasVisible] = useState(false);

  // Kuruş hassasiyetinde karşılaştırma için
  const maxAmount = Math.floor(Math.max(remaining, 0) * 100) / 100;

  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setValue('');
      setError(null);
      setSaving(false);
    }
  }

  async function handleSave() {
    const parsed = parseAmount(value);
    if (parsed === null || parsed <= 0) {
      setError('Ayırmak istediğin tutarı gir (ör. 1.500).');
      return;
    }
    if (parsed > maxAmount) {
      setError(`En fazla ${formatMoney(maxAmount)} ayırabilirsin.`);
      return;
    }
    setSaving(true);
    try {
      await onSubmit(parsed);
      onClose();
    } catch (e) {
      Alert.alert('Ayrılamadı', e.message);
      setSaving(false);
    }
  }

  return (
    <BottomSheet visible={visible} title="Kalan parayı ayır" onClose={onClose}>
      <Text style={[styles.info, { color: colors.textMuted }]}>
        {formatMonth(month)} ayında kalan paran{' '}
        <Text style={[styles.strong, { color: colors.text }]}>{formatMoney(maxAmount)}</Text>. Ayırdığın tutar
        Birikim bölümüne aktarılır ve bu ayın kalan parasından düşülür.
      </Text>
      <TextField
        label="Ayrılacak tutar (₺)"
        placeholder="0,00"
        value={value}
        onChangeText={(t) => {
          setValue(formatAmountInput(t));
          setError(null);
        }}
        error={error}
        keyboardType="decimal-pad"
        autoFocus
      />
      <Button
        title="Hepsini ayır"
        variant="secondary"
        onPress={() => {
          setValue(amountToInput(maxAmount));
          setError(null);
        }}
        style={styles.button}
      />
      <Button title="Ayır" onPress={handleSave} loading={saving} style={styles.button} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  info: { marginBottom: spacing.md, lineHeight: 20 },
  strong: { fontWeight: '700' },
  button: { marginTop: spacing.sm },
});
