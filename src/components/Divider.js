import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';

// Liste satırları arasındaki ince çizgi.
export default function Divider({ style }) {
  const { colors } = useAppTheme();
  return <View style={[styles.line, { backgroundColor: colors.border }, style]} />;
}

const styles = StyleSheet.create({
  line: { height: StyleSheet.hairlineWidth },
});
