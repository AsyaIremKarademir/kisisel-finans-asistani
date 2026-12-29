import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Divider from '../../components/Divider';
import RateRow from '../../components/RateRow';
import RatesHero from '../../components/RatesHero';
import SectionHeader from '../../components/SectionHeader';
import CurrencyConverter from '../../components/CurrencyConverter';
import { useAppTheme } from '../../context/ThemeContext';
import { useRates } from '../../hooks/useRates';
import { dayKey, formatRelativeDay } from '../../utils/money';
import { radius, spacing } from '../../theme/themes';

const TABS = [
  { key: 'doviz', label: 'Döviz' },
  { key: 'altin', label: 'Altın' },
];

// "Bugün 14:05", "Dün 18:30" ya da "26 Aralık 18:30"
function formatUpdated(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const time = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return `${formatRelativeDay(dayKey(d))} ${time}`;
}

export default function RatesScreen() {
  const { colors } = useAppTheme();
  const { rates, loading, refreshing, error, refresh } = useRates();
  const [tab, setTab] = useState('doviz');
  const [converterKey, setConverterKey] = useState('USD');

  const items = rates?.items ?? [];
  const visible = items.filter((i) => i.group === tab);
  const highlights = ['USD', 'EUR', 'gram-altin'].map((k) => items.find((i) => i.key === k)).filter(Boolean);

  return (
    <Screen
      edges={['top']}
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
          Son güncelleme: {formatUpdated(rates.updatedAt)}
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
          <RatesHero items={highlights} onSelect={setConverterKey} />
          <CurrencyConverter items={items} selectedKey={converterKey} onSelect={setConverterKey} />

          <SectionHeader title="Tüm kurlar" subtitle="Sağdaki büyük tutar satış fiyatıdır" />
          <View style={[styles.segment, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {TABS.map((t) => {
              const active = t.key === tab;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setTab(t.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[styles.segmentItem, active && { backgroundColor: colors.primary }]}
                >
                  <Text style={{ color: active ? colors.primaryText : colors.textMuted, fontWeight: '700' }}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Card style={styles.listCard}>
            {visible.length === 0 ? (
              <Text style={[styles.emptyGroup, { color: colors.textMuted }]}>Bu grupta veri bulunamadı.</Text>
            ) : (
              visible.map((item, i) => (
                <View key={item.key}>
                  {i > 0 ? <Divider /> : null}
                  <RateRow item={item} />
                </View>
              ))
            )}
          </Card>

          <Text style={[styles.disclaimer, { color: colors.textMuted }]}>
            {`Kaynak: ${rates.source}. Kurlar bilgilendirme amaçlıdır; bankanın veya kuyumcunun fiyatları farklı olabilir. Yenilemek için ekranı aşağı çek.`}
          </Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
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
  listCard: { paddingVertical: spacing.xs },
  emptyGroup: { paddingVertical: spacing.sm + 2 },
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
