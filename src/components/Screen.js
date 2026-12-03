import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PatternBackground from './PatternBackground';
import { useAppTheme } from '../context/ThemeContext';
import { spacing } from '../theme/themes';

// Tüm ekranların ortak kabuğu: tema arka planı, motif, güvenli alan ve klavye uyumu.
export default function Screen({
  children,
  scroll = true,
  edges = ['top', 'bottom'],
  contentStyle,
  refreshControl,
}) {
  const { colors, patternKey } = useAppTheme();
  const Container = scroll ? ScrollView : View;
  const containerProps = scroll
    ? {
        contentContainerStyle: [styles.content, contentStyle],
        keyboardShouldPersistTaps: 'handled',
        showsVerticalScrollIndicator: false,
        refreshControl,
      }
    : { style: [styles.content, styles.flex, contentStyle] };

  return (
    <SafeAreaView edges={edges} style={[styles.flex, { backgroundColor: colors.background }]}>
      <PatternBackground pattern={patternKey} color={colors.text} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Container {...containerProps}>{children}</Container>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.lg },
});
