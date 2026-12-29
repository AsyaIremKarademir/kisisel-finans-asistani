import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import { useAppTheme } from '../context/ThemeContext';
import { formatMoney } from '../utils/money';
import { formatWorkHours, workHours } from '../utils/wishlist';
import { radius, spacing } from '../theme/themes';

const FALLING = ['🪙', '🎉', '💸', '✨', '🪙', '🎊'];

// Ekrana dağılmış, farklı hız ve gecikmelerle düşen parçalar.
const PIECES = Array.from({ length: 18 }, (_, i) => ({
  emoji: FALLING[i % FALLING.length],
  left: `${(i * 37) % 95}%`,
  size: 18 + ((i * 7) % 16),
  delay: (i * 170) % 1100,
  duration: 1900 + ((i * 230) % 1200),
}));

// Bir istekten vazgeçilince açılan kutlama: cüzdan zıplar, paralar yağar.
// wish null ise kapalıdır; wish.saved birikime aktarılan tutardır.
export default function RescueCelebration({ wish, income, onClose }) {
  return (
    <Modal visible={!!wish} transparent animationType="fade" onRequestClose={onClose}>
      {wish ? <Celebration wish={wish} income={income} onClose={onClose} /> : null}
    </Modal>
  );
}

function savedText({ amount, saved }) {
  if (saved <= 0) return 'Bu ay kalan paran olmadığı için birikime aktarılamadı.';
  if (saved < amount) return `Kalan paran bu kadar olduğu için ${formatMoney(saved)} birikimine eklendi.`;
  return 'Birikimine eklendi, kalan parandan düşüldü.';
}

function Celebration({ wish, income, onClose }) {
  const { colors } = useAppTheme();
  const [scale] = useState(() => new Animated.Value(0));
  const hours = workHours(wish.amount, income);

  useEffect(() => {
    const animation = Animated.spring(scale, {
      toValue: 1,
      friction: 3,
      tension: 60,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [scale]);

  return (
    <View style={styles.backdrop}>
      <View
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.success }]}
        accessibilityViewIsModal
      >
        <Animated.View style={{ transform: [{ scale }] }}>
          <Ionicons name="wallet" size={76} color={colors.success} />
        </Animated.View>
        <Text style={[styles.title, { color: colors.text }]}>Para kurtarıldı!</Text>
        <Text style={[styles.amount, { color: colors.success }]} numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(wish.amount)}
        </Text>
        <Text style={[styles.text, { color: colors.textMuted }]}>
          {`“${wish.title}” olmadan da gayet iyisin.`}
          {hours !== null ? ` ${formatWorkHours(hours)} çalışman cebinde kaldı! 💪` : ' Cüzdanın teşekkür ediyor! 💪'}
        </Text>
        <Text style={[styles.saved, { color: wish.saved > 0 ? colors.success : colors.warning }]}>
          {savedText(wish)}
        </Text>
        <Button title="Harikayım!" onPress={onClose} style={styles.button} />
      </View>
      <View style={[StyleSheet.absoluteFill, styles.rain]}>
        {PIECES.map((piece, i) => (
          <FallingPiece key={i} piece={piece} />
        ))}
      </View>
    </View>
  );
}

function FallingPiece({ piece }) {
  const { height } = useWindowDimensions();
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: piece.duration,
      delay: piece.delay,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, piece]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [-60, height + 60] });
  const rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Animated.Text
      style={[
        styles.piece,
        { left: piece.left, fontSize: piece.size, transform: [{ translateY }, { rotate }] },
      ]}
    >
      {piece.emoji}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  rain: { overflow: 'hidden', pointerEvents: 'none' },
  piece: { position: 'absolute', top: 0 },
  card: {
    width: '100%',
    maxWidth: 380,
    borderWidth: 2,
    borderRadius: radius.lg + 6,
    padding: spacing.lg,
    alignItems: 'center',
  },
  title: { fontSize: 22, fontWeight: '800', marginTop: spacing.sm },
  amount: { fontSize: 36, fontWeight: '800', marginVertical: spacing.xs },
  text: { fontSize: 15, lineHeight: 22, textAlign: 'center' },
  saved: { fontSize: 14, fontWeight: '700', textAlign: 'center', marginTop: spacing.md },
  button: { alignSelf: 'stretch', marginTop: spacing.lg },
});
