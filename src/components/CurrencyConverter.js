import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from './Card';
import TextField from './TextField';
import { useAppTheme } from '../context/ThemeContext';
import { formatAmountInput, parseAmount, formatMoney, formatRate } from '../utils/money';
import { radius, spacing } from '../theme/themes';

// TL ↔ döviz / altın çevirici. Ons (USD bazlı) hariç tüm kalemler TL karşılığıyla hesaplanır.
// Seçili kur dışarıdan yönetilir; ana karttan da değiştirilebilir.
export default function CurrencyConverter({ items, selectedKey, onSelect }) {
  const { colors } = useAppTheme();
  const options = useMemo(() => items.filter((i) => i.currency !== 'USD'), [items]);
  const [amount, setAmount] = useState('1');
  const [fromTry, setFromTry] = useState(false);

  const selected = options.find((o) => o.key === selectedKey) ?? options[0];
  if (!selected) return null;

  const parsed = parseAmount(amount) ?? 0;
  // Hesaplamada satış kuru kullanılır (döviz/altın alırken ödenen fiyat).
  const result = fromTry ? parsed / selected.sell : parsed * selected.sell;
  const resultText = fromTry
    ? `${result.toLocaleString('tr-TR', { maximumFractionDigits: 4 })} ${selected.short}`
    : formatMoney(result);

  return (
    <Card>
      <Text style={[styles.title, { color: colors.text }]}>Çevirici</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {options.map((o) => {
          const active = o.key === selected.key;
          return (
            <Pressable
              key={o.key}
              onPress={() => onSelect(o.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceAlt,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: active ? colors.primaryText : colors.text, fontWeight: '600' }}>
                {o.short}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.inputRow}>
        <TextField
          style={styles.flex}
          label={fromTry ? 'Türk Lirası (₺)' : selected.label}
          value={amount}
          onChangeText={(t) => setAmount(formatAmountInput(t))}
          keyboardType="decimal-pad"
          placeholder="0"
        />
        <Pressable
          onPress={() => setFromTry((v) => !v)}
          style={[styles.swap, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
          accessibilityLabel="Yönü değiştir"
        >
          <Ionicons name="swap-vertical" size={22} color={colors.primary} />
        </Pressable>
      </View>

      <View style={[styles.result, { backgroundColor: colors.surfaceAlt }]}>
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>
          {fromTry ? `${selected.label} karşılığı` : 'Türk Lirası karşılığı'}
        </Text>
        <Text style={[styles.resultValue, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
          {resultText}
        </Text>
        <Text style={[styles.rateInfo, { color: colors.textMuted }]}>
          {`1 ${selected.group === 'altin' ? selected.label : selected.short} = ${formatRate(selected.sell)} (satış)`}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { fontSize: 17, fontWeight: '800', marginBottom: spacing.sm },
  chips: { gap: spacing.sm, paddingBottom: spacing.md },
  chip: { borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing.md - 2, paddingVertical: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  swap: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  result: { borderRadius: radius.md, padding: spacing.md },
  rateInfo: { fontSize: 12, marginTop: 4 },
  resultValue: { fontSize: 26, fontWeight: '800', marginTop: 4 },
});
