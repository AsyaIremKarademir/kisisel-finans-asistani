import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { radius, spacing } from '../theme/themes';

export default function AuthHeader({ title, subtitle }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.container}>
      <View style={[styles.logo, { backgroundColor: colors.primary }]}>
        <Ionicons name="wallet" size={34} color={colors.primaryText} />
      </View>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.xl },
  logo: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { fontSize: 26, fontWeight: '800', marginBottom: spacing.xs },
  subtitle: { fontSize: 15, textAlign: 'center' },
});
