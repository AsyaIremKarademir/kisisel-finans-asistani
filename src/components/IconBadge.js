import { StyleSheet, View } from 'react-native';
import { radius } from '../theme/themes';

// Satırların solundaki 40x40 yuvarlatılmış ikon kutusu.
export default function IconBadge({ backgroundColor, children, style }) {
  return <View style={[styles.badge, { backgroundColor }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  badge: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
