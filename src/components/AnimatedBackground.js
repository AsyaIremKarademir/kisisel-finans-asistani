import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { BUBBLE_SHINE_PATH, SNOWFLAKE_PATH, SPARKLE_PATH, STAR_PATH } from './backgroundShapes';
import { useAppTheme } from '../context/ThemeContext';
import { useReduceMotion } from '../hooks/useReduceMotion';

// Hareketli arka plan motifleri: yıldız, kar, baloncuk ve ışıltı.
// Animasyonlar yalnızca ekran öndeyken çalışır ve native sürücüyle çizilir; "hareketi azalt"
// açıksa motif sabit durur.

// Aynı sayı için hep aynı "rastgele" değeri verir (0-1); parçalar her çizimde yerinde kalır.
function noise(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

// Ekrana dağılmış parçalar. 0.7549 ve 0.5698 çarpanları (R2 dizisi) kümelenmeyi önler,
// noise da ızgara gibi durmasınlar diye yerlerini biraz kaydırır.
function makeParticles(count) {
  return Array.from({ length: count }, (_, i) => ({
    x: 0.04 + 0.92 * ((0.5 + i * 0.7549 + 0.16 * noise(i)) % 1),
    y: 0.04 + 0.92 * ((0.5 + i * 0.5698 + 0.12 * noise(i + 50)) % 1),
    // Yıldızın döngünün neresinde en parlak olduğu (0.1-0.9)
    phase: 0.1 + 0.8 * noise(i + 100),
    scale: 0.45 + 0.55 * noise(i + 150),
    speed: 0.7 + 0.6 * noise(i + 200),
  }));
}

const PARTICLES = makeParticles(18);
const PREVIEW_PARTICLES = makeParticles(7);

// active iken 0'dan 1'e sürekli tekrarlayan değer; değilse sabit durur.
function useLoop(duration, active, easing = Easing.linear) {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!active) return undefined;
    value.setValue(0);
    const animation = Animated.loop(
      Animated.timing(value, { toValue: 1, duration, easing, useNativeDriver: true })
    );
    animation.start();
    return () => animation.stop();
  }, [value, duration, active, easing]);
  return value;
}

// Yanıp sönerken hafifçe büyüyüp küçülen yıldız. Her üç yıldızdan biri beş köşelidir.
function Star({ p, index, size, color, active, preview }) {
  const value = useLoop(4200 / p.speed, active);
  const input = [0, p.phase, 1];
  const opacity = value.interpolate({ inputRange: input, outputRange: [0.2, 1, 0.2] });
  const scale = value.interpolate({ inputRange: input, outputRange: [0.6, 1, 0.6] });
  const d = (preview ? 18 : 24) * p.scale;
  return (
    <Animated.View
      style={[
        styles.particle,
        { left: p.x * size.width - d / 2, top: p.y * size.height - d / 2, opacity, transform: [{ scale }] },
      ]}
    >
      <Svg width={d} height={d} viewBox="0 0 24 24">
        <Path d={index % 3 === 0 ? STAR_PATH : SPARKLE_PATH} fill={color} />
      </Svg>
    </Animated.View>
  );
}

// Kar tanesi yukarıdan aşağı dönerek düşer, baloncuk aşağıdan yukarı çıkar; ikisi de sallanır.
function Drifter({ p, index, size, color, active, rising, preview }) {
  const value = useLoop((preview ? 7000 : 18000) / p.speed, active);
  const d = (rising ? (preview ? 20 : 38) : preview ? 20 : 26) * p.scale;
  const from = rising ? size.height + d : -d;
  const to = rising ? -d : size.height + d;
  const start = from + (to - from) * p.y;
  // Parça yolun ortasından başlar, kenara varınca karşı kenardan devam eder.
  const wrap = 1 - p.y;
  const translateY = value.interpolate({
    inputRange: [0, wrap, wrap + 0.0001, 1],
    outputRange: [start, to, from, start],
  });
  const sway = preview ? 4 : 14;
  const translateX = value.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [0, sway, 0, -sway, 0],
  });
  const rotate = value.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', index % 2 === 0 ? '360deg' : '-360deg'],
  });
  return (
    <Animated.View
      style={[
        styles.particle,
        {
          left: p.x * size.width - d / 2,
          top: 0,
          // Baloncuk dönmez; ışık yansıması hep sol üstte kalır.
          transform: rising ? [{ translateY }, { translateX }] : [{ translateY }, { translateX }, { rotate }],
        },
      ]}
    >
      <Svg width={d} height={d} viewBox="0 0 24 24">
        {rising ? (
          <>
            <Circle cx={12} cy={12} r={11} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={1.2} />
            <Path d={BUBBLE_SHINE_PATH} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          </>
        ) : (
          <Path
            d={SNOWFLAKE_PATH}
            fill="none"
            stroke={color}
            strokeWidth={1.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </Svg>
    </Animated.View>
  );
}

// Yavaşça gezinen yumuşak renk lekesi
function Glow({ size, color, active, left, top, move, duration }) {
  const value = useLoop(duration, active);
  const d = Math.max(size.width, size.height) * 0.8;
  const range = [0, 0.25, 0.5, 0.75, 1];
  const ease = (a) => value.interpolate({ inputRange: range, outputRange: a });
  const dx = move * size.width;
  const dy = Math.abs(move) * size.height * 0.4;
  return (
    <Animated.View
      style={[
        styles.particle,
        {
          left: left * size.width - d / 2,
          top: top * size.height - d / 2,
          width: d,
          height: d,
          transform: [{ translateX: ease([0, dx, 0, -dx, 0]) }, { translateY: ease([-dy, 0, dy, 0, -dy]) }],
        },
      ]}
    >
      <Svg width={d} height={d}>
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={1} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={d / 2} cy={d / 2} r={d / 2} fill="url(#glow)" />
      </Svg>
    </Animated.View>
  );
}

// preview: Ayarlar'daki küçük kutular için daha az parça ve daha belirgin renk.
export default function AnimatedBackground({ pattern, preview = false }) {
  const { colors, theme } = useAppTheme();
  const isFocused = useIsFocused();
  const reduceMotion = useReduceMotion();
  const [size, setSize] = useState(null);
  const active = isFocused && !reduceMotion;

  // Açık temalarda gri noktalar kirli durduğu için vurgu rengi kullanılır.
  const color = theme.dark ? colors.text : colors.primary;
  const particles = preview ? PREVIEW_PARTICLES : PARTICLES;
  const opacity = pattern === 'isilti' ? (preview ? 0.5 : 0.22) : preview ? 0.7 : 0.35;

  function renderContent() {
    switch (pattern) {
      case 'yildiz':
        return particles.map((p, i) => (
          <Star key={i} p={p} index={i} size={size} color={color} active={active} preview={preview} />
        ));
      case 'kar':
        return particles.map((p, i) => (
          <Drifter key={i} p={p} index={i} size={size} color={color} active={active} preview={preview} />
        ));
      case 'baloncuk':
        return particles.map((p, i) => (
          <Drifter
            key={i}
            p={p}
            index={i}
            size={size}
            color={colors.primary}
            active={active}
            preview={preview}
            rising
          />
        ));
      case 'isilti':
        return (
          <>
            <Glow size={size} color={colors.primary} active={active} left={0.2} top={0.2} move={0.25} duration={preview ? 8000 : 22000} />
            <Glow size={size} color={colors.success} active={active} left={0.85} top={0.75} move={-0.25} duration={preview ? 10000 : 28000} />
          </>
        );
      default:
        return null;
    }
  }

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.container, { opacity }]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize((s) => (s?.width === width && s?.height === height ? s : { width, height }));
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {size ? renderContent() : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', pointerEvents: 'none' },
  particle: { position: 'absolute' },
});
