import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import BottomSheet from './BottomSheet';
import TextField from './TextField';
import Button from './Button';
import { useAppTheme } from '../context/ThemeContext';
import { useResetOnOpen } from '../hooks/useResetOnOpen';
import { formatAmountInput, parseAmount } from '../utils/money';
import { formatWorkDays, formatWorkHours, WAIT_DAYS, workComment, workHours } from '../utils/wishlist';
import { radius, spacing } from '../theme/themes';

const KINDS = [
  { key: 'ihtiyac', emoji: '🧺', label: 'İhtiyaç', hint: 'Alana kadar listede kalır' },
  { key: 'istek', emoji: '✨', label: 'İstek', hint: `${WAIT_DAYS} gün sonra tekrar sorarız` },
];

// Bekletme listesine ürün ekleme formu. İstek seçilince fiyatın kaç saatlik
// çalışmaya denk geldiği yazarken gösterilir.
export default function WishFormSheet({ visible, income, onSubmit, onClose }) {
  const { colors } = useAppTheme();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [kind, setKind] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useResetOnOpen(visible, () => {
    setTitle('');
    setAmount('');
    setKind(null);
    setErrors({});
    setSaving(false);
  });

  const parsedAmount = parseAmount(amount);
  const hours = kind === 'istek' && parsedAmount > 0 ? workHours(parsedAmount, income) : null;

  async function handleSave() {
    const nextErrors = {
      title: title.trim() ? null : 'Ne almak istediğini yaz.',
      amount: parsedAmount > 0 ? null : 'Geçerli bir fiyat gir (ör. 1.250,50).',
      kind: kind ? null : 'İhtiyaç mı, istek mi? Birini seç.',
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSaving(true);
    try {
      await onSubmit({ title, amount: parsedAmount, kind });
    } catch (e) {
      Alert.alert('Eklenemedi', e.message);
      setSaving(false);
    }
  }

  return (
    <BottomSheet visible={visible} title="Almadan önce beklet" onClose={onClose}>
      <TextField
        label="Ne almak istiyorsun?"
        placeholder="ör. Kablosuz kulaklık"
        value={title}
        onChangeText={setTitle}
        error={errors.title}
        maxLength={60}
      />
      <TextField
        label="Fiyatı (₺)"
        placeholder="0,00"
        value={amount}
        onChangeText={(t) => setAmount(formatAmountInput(t))}
        error={errors.amount}
        keyboardType="decimal-pad"
      />

      <Text style={[styles.label, { color: colors.textMuted }]}>Dürüst ol, hangisi?</Text>
      <View style={styles.kinds}>
        {KINDS.map((k) => {
          const selected = kind === k.key;
          return (
            <Pressable
              key={k.key}
              onPress={() => {
                setKind(k.key);
                setErrors((e) => ({ ...e, kind: null }));
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[
                styles.kind,
                {
                  backgroundColor: selected ? `${colors.primary}26` : colors.surface,
                  borderColor: selected ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={styles.kindEmoji}>{k.emoji}</Text>
              <Text style={[styles.kindLabel, { color: colors.text }]}>{k.label}</Text>
              <Text style={[styles.kindHint, { color: colors.textMuted }]}>{k.hint}</Text>
            </Pressable>
          );
        })}
      </View>
      {errors.kind ? <Text style={[styles.error, { color: colors.danger }]}>{errors.kind}</Text> : null}

      {hours !== null ? (
        <View style={[styles.preview, { backgroundColor: colors.surfaceAlt }]}>
          <Text style={[styles.previewLabel, { color: colors.textMuted }]}>Bunun için çalışman gereken süre</Text>
          <Text style={[styles.previewHours, { color: colors.warning }]}>⏳ {formatWorkHours(hours)}</Text>
          <Text style={[styles.previewNote, { color: colors.text }]}>
            {[formatWorkDays(hours), workComment(hours)].filter(Boolean).join(' · ')}
          </Text>
        </View>
      ) : null}

      <Button title="Listeye ekle" onPress={handleSave} loading={saving} style={styles.button} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  kinds: { flexDirection: 'row', gap: spacing.sm },
  kind: { flex: 1, alignItems: 'center', borderWidth: 1.5, borderRadius: radius.lg, padding: spacing.md },
  kindEmoji: { fontSize: 32 },
  kindLabel: { fontSize: 16, fontWeight: '800', marginTop: spacing.xs },
  kindHint: { fontSize: 12, textAlign: 'center', marginTop: 2 },
  error: { fontSize: 12, marginTop: spacing.xs },
  preview: { borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.md, alignItems: 'center' },
  previewLabel: { fontSize: 13, fontWeight: '600' },
  previewHours: { fontSize: 26, fontWeight: '800', marginVertical: spacing.xs },
  previewNote: { fontSize: 13, textAlign: 'center' },
  button: { marginTop: spacing.lg },
});
