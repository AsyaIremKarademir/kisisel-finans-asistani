import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { spacing } from '../theme/themes';

export default function SectionHeader({ title, subtitle, actionLabel, actionIcon = 'add-circle', onAction }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: colors.textMuted }]}>{subtitle}</Text> : null}
      </View>
      {onAction ? (
        <Pressable onPress={onAction} style={styles.action} hitSlop={8}>
          {actionIcon ? <Ionicons name={actionIcon} size={20} color={colors.primary} /> : null}
          <Text style={[styles.actionText, { color: colors.primary }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md, marginBottom: spacing.sm },
  title: { fontSize: 18, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 2 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontWeight: '700' },
});
