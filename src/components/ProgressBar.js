import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';

export default function ProgressBar({ ratio, color, trackColor, height = 10 }) {
  const { colors } = useAppTheme();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  return (
    <View style={[styles.track, { backgroundColor: trackColor ?? colors.surfaceAlt, height, borderRadius: height / 2 }]}>
      <View
        style={{
          width: `${clamped * 100}%`,
          height,
          borderRadius: height / 2,
          backgroundColor: color ?? colors.primary,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', overflow: 'hidden' },
});
