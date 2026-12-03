import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../components/Card';
import Button from '../../components/Button';
import RateRow from '../../components/RateRow';
import CurrencyConverter from '../../components/CurrencyConverter';
import { useAppTheme } from '../../context/ThemeContext';
import { useRates } from '../../hooks/useRates';
import { radius, spacing } from '../../theme/themes';

const TABS = [
  { key: 'doviz', label: 'Döviz' },
  { key: 'altin', label: 'Altın' },
];

function formatUpdated(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

export default function RatesScreen() {
  const { colors } = useAppTheme();
  const { rates, loading, refreshing, error, refresh } = useRates();
  const [tab, setTab] = useState('doviz');

  const items = rates?.items ?? [];
  const visible = items.filter((i) => i.group === tab);
  const highlights = ['USD', 'EUR', 'gram-altin']
    .map((k) => items.find((i) => i.key === k))
    .filter(Boolean);

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Text style={[styles.title, { color: colors.text }]}>Günlük Kurlar</Text>
        {rates ? (
          <Text style={[styles.updated, { color: colors.textMuted }]}>
            Son güncelleme: {formatUpdated(rates.updatedAt)} · {rates.source}
          </Text>
        ) : null}

        {error ? (
          <View style={[styles.errorBox, { borderColor: colors.danger }]}>
            <Ionicons name="cloud-offline-outline" size={18} color={colors.danger} />
            <Text style={[styles.flex, { color: colors.danger }]}>
              {error}
              {rates ? ' Kaydedilmiş son kurlar gösteriliyor.' : ''}
            </Text>
          </View>
        ) : null}

        {loading && !rates ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : !rates ? (
          <Button title="Tekrar dene" onPress={() => refresh()} style={styles.loader} />
        ) : (
          <>
            <View style={styles.highlights}>
              {highlights.map((h) => (
                <Card key={h.key} style={styles.highlightCard}>
                  <Text style={[styles.hlLabel, { color: colors.textMuted }]}>{h.short}</Text>
                  <Text style={[styles.hlValue, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
                    ₺{h.sell.toLocaleString('tr-TR', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}
                  </Text>
                  {h.changePct !== null && h.changePct !== undefined ? (
                    <Text
                      style={{
                        color: h.changePct >= 0 ? colors.success : colors.danger,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {h.changePct >= 0 ? '▲' : '▼'} %
                      {Math.abs(h.changePct).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}
                    </Text>
                  ) : null}
                </Card>
              ))}
            </View>

            <View style={[styles.segment, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {TABS.map((t) => {
                const active = t.key === tab;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => setTab(t.key)}
                    style={[styles.segmentItem, active && { backgroundColor: colors.primary }]}
                  >
                    <Text style={{ color: active ? colors.primaryText : colors.textMuted, fontWeight: '700' }}>
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Card>
              {visible.length === 0 ? (
                <Text style={{ color: colors.textMuted }}>Bu grupta veri bulunamadı.</Text>
              ) : (
                visible.map((item, i) => (
                  <View key={item.key}>
                    {i > 0 ? (
                      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />
                    ) : null}
                    <RateRow item={item} />
                  </View>
                ))
              )}
            </Card>

            <CurrencyConverter items={items} />

            <Text style={[styles.disclaimer, { color: colors.textMuted }]}>
              Kurlar bilgilendirme amaçlıdır; bankanın veya kuyumcunun fiyatları farklı olabilir.
              Yenilemek için ekranı aşağı çek.
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, flexGrow: 1 },
  title: { fontSize: 28, fontWeight: '800', marginTop: spacing.sm },
  updated: { fontSize: 12, marginTop: 4, marginBottom: spacing.md },
  loader: { marginTop: spacing.xl },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  highlights: { flexDirection: 'row', gap: spacing.sm },
  highlightCard: { flex: 1, paddingHorizontal: spacing.sm + 2 },
  hlLabel: { fontSize: 12, fontWeight: '600' },
  hlValue: { fontSize: 16, fontWeight: '800', marginVertical: 4 },
  segment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: spacing.md,
  },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.sm + 2 },
  disclaimer: { fontSize: 12, textAlign: 'center', lineHeight: 18, marginTop: spacing.sm },
});
