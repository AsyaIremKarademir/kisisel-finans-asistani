import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PatternBackground from './PatternBackground';
import { useAppTheme } from '../context/ThemeContext';
import { ACCENTS, buildColors, PATTERNS, radius, spacing, THEMES } from '../theme/themes';

// Tema seçimi: her tema kendi renkleriyle küçük bir önizleme kartı olarak gösterilir.
export function ThemeGrid() {
  const { themeKey, accent, saveAppearance, colors } = useAppTheme();
  return (
    <View style={styles.grid}>
      {Object.values(THEMES).map((t) => {
        const c = buildColors(t.key, accent);
        const selected = t.key === themeKey;
        return (
          <Pressable
            key={t.key}
            onPress={() => saveAppearance({ theme: t.key })}
            style={[
              styles.themeTile,
              { backgroundColor: c.background, borderColor: selected ? colors.primary : c.border },
            ]}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={t.label}
          >
            <View style={[styles.previewCard, { backgroundColor: c.surface, borderColor: c.border }]}>
              <View style={[styles.previewLine, { backgroundColor: c.text, width: '70%' }]} />
              <View style={[styles.previewLine, { backgroundColor: c.textMuted, width: '45%' }]} />
              <View style={[styles.previewButton, { backgroundColor: c.primary }]} />
            </View>
            <View style={styles.themeFooter}>
              <Text style={[styles.themeLabel, { color: c.text }]} numberOfLines={1}>
                {t.label}
              </Text>
              {selected ? <Ionicons name="checkmark-circle" size={16} color={colors.primary} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

// Vurgu rengi: düğmeler, sekme çubuğu ve grafiklerde kullanılan ana renk.
export function AccentPicker() {
  const { accent, saveAppearance, colors, theme } = useAppTheme();
  const themeDefault = theme.colors.primary;
  return (
    <View style={styles.accentRow}>
      <Pressable
        onPress={() => saveAppearance({ accent: null })}
        style={[
          styles.accent,
          { backgroundColor: themeDefault, borderColor: accent === null ? colors.text : 'transparent' },
        ]}
        accessibilityLabel="Temanın kendi rengi"
      >
        <Text style={[styles.autoText, { color: theme.colors.primaryText }]}>A</Text>
      </Pressable>
      {ACCENTS.map((hex) => {
        const selected = accent === hex;
        return (
          <Pressable
            key={hex}
            onPress={() => saveAppearance({ accent: hex })}
            style={[styles.accent, { backgroundColor: hex, borderColor: selected ? colors.text : 'transparent' }]}
            accessibilityLabel={`Vurgu rengi ${hex}`}
          >
            {selected ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

// Arka plan motifi seçimi: sabit ve hareketli motifler ayrı gruplarda.
export function PatternPicker() {
  const { colors } = useAppTheme();
  const all = Object.values(PATTERNS);
  return (
    <>
      <PatternGrid patterns={all.filter((p) => !p.animated)} />
      <Text style={[styles.groupLabel, { color: colors.textMuted }]}>Hareketli</Text>
      <PatternGrid patterns={all.filter((p) => p.animated)} wide />
    </>
  );
}

function PatternGrid({ patterns, wide = false }) {
  const { patternKey, saveAppearance, colors } = useAppTheme();
  return (
    <View style={styles.grid}>
      {patterns.map((p) => {
        const selected = p.key === patternKey;
        return (
          <Pressable
            key={p.key}
            onPress={() => saveAppearance({ pattern: p.key })}
            style={[
              styles.patternTile,
              wide && styles.patternTileWide,
              {
                backgroundColor: colors.background,
                borderColor: selected ? colors.primary : colors.border,
              },
            ]}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={p.label}
          >
            <PatternBackground pattern={p.key} color={colors.text} opacity={0.35} preview />
            <View style={[styles.patternLabel, { backgroundColor: colors.surface }]}>
              <Text style={{ color: colors.text, fontWeight: '600', fontSize: 12 }}>{p.label}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  themeTile: {
    width: '48%',
    flexGrow: 1,
    borderWidth: 2,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  previewCard: { borderWidth: 1, borderRadius: radius.sm, padding: spacing.sm, gap: 5 },
  previewLine: { height: 6, borderRadius: 3 },
  previewButton: { height: 12, borderRadius: 4, width: '50%', marginTop: 2 },
  themeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  themeLabel: { fontSize: 13, fontWeight: '700', flex: 1 },
  accentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm + 2 },
  accent: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoText: { fontWeight: '800' },
  patternTile: {
    width: '31%',
    flexGrow: 1,
    height: 78,
    borderWidth: 2,
    borderRadius: radius.md,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 6,
  },
  patternTileWide: { width: '48%', height: 96 },
  groupLabel: { fontSize: 13, fontWeight: '700', marginTop: spacing.md, marginBottom: spacing.sm },
  patternLabel: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
});
