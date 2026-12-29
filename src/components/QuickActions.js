import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAppTheme } from '../context/ThemeContext';
import { radius, spacing } from '../theme/themes';

// Bütçe sekmesini açar ve orada istenen işlemi başlatır (bkz. butce.js).
function openBudget(action) {
  router.navigate({ pathname: '/butce', params: { action } });
}

// Özet ekranındaki kısayollar. onSave verilmezse "Ayır" gösterilmez.
export default function QuickActions({ onSave }) {
  return (
    <View style={styles.row}>
      <ActionButton icon="add" label="Harcama" hint="Harcama ekle" onPress={() => openBudget('expense')} />
      <ActionButton icon="camera-outline" label="Fiş tara" onPress={() => openBudget('scan')} />
      <ActionButton
        icon="card-outline"
        label="Taksit"
        hint="Taksitler ve aylık ekstre"
        onPress={() => router.navigate('/taksitler')}
      />
      {onSave ? (
        <ActionButton icon="wallet-outline" label="Ayır" hint="Kalan parayı birikime ayır" onPress={onSave} />
      ) : null}
    </View>
  );
}

function ActionButton({ icon, label, hint, onPress }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={hint ?? label}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Ionicons name={icon} size={22} color={colors.primary} />
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  button: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingVertical: spacing.md - 4,
  },
  label: { fontSize: 13, fontWeight: '600' },
});
