import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { radius, spacing } from '../theme/themes';

export default function Button({ title, onPress, variant = 'primary', loading = false, disabled, style }) {
  const { colors } = useAppTheme();
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const isDisabled = disabled || loading;

  const backgroundColor = isPrimary ? colors.primary : isDanger ? 'transparent' : colors.surfaceAlt;
  const textColor = isPrimary ? colors.primaryText : isDanger ? colors.danger : colors.text;
  const borderColor = isDanger ? colors.danger : 'transparent';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, borderColor, opacity: isDisabled ? 0.6 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.text, { color: textColor }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  text: { fontSize: 16, fontWeight: '700' },
});
