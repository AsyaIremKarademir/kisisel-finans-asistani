import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from '../context/AuthContext';
import { useAppTheme } from '../context/ThemeContext';
import { getReminderSettings, updateReminderSettings } from '../db/userRepository';
import {
  REMINDER_DAY_OPTIONS,
  remindersSupported,
  requestReminderPermission,
  syncFixedExpenseReminders,
} from '../services/reminderService';
import { radius, spacing } from '../theme/themes';

function dayLabel(days) {
  return days === 0 ? 'Aynı gün' : `${days} gün önce`;
}

// Ayarlar ekranı: sabit giderlerin ödeme gününden önce bildirim gönderilmesi.
export default function ReminderSettings() {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    getReminderSettings(db, user.id).then((s) => {
      if (!cancelled) setSettings(s);
    });
    return () => {
      cancelled = true;
    };
  }, [db, user]);

  if (!remindersSupported) {
    return <Text style={{ color: colors.textMuted }}>Bildirimler yalnızca telefonda kullanılabilir.</Text>;
  }
  if (!settings) return null;

  async function save(changes) {
    const next = { ...settings, ...changes };
    setSettings(next);
    await updateReminderSettings(db, user.id, next);
    await syncFixedExpenseReminders(db, user.id);
  }

  async function toggle(enabled) {
    if (enabled) {
      const granted = await requestReminderPermission();
      if (!granted) {
        Alert.alert(
          'Bildirim izni gerekli',
          'Hatırlatma gönderebilmemiz için cihaz ayarlarından bildirimlere izin ver.',
          [
            { text: 'Vazgeç', style: 'cancel' },
            { text: 'Ayarları aç', onPress: () => Linking.openSettings() },
          ]
        );
        return;
      }
    }
    await save({ enabled });
  }

  return (
    <View>
      <View style={styles.row}>
        <Text style={[styles.label, { color: colors.text }]}>Ödeme hatırlatmaları</Text>
        <Switch
          value={settings.enabled}
          onValueChange={toggle}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </View>

      {settings.enabled ? (
        <>
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            Ne zaman hatırlatalım? (saat 10:00)
          </Text>
          <View style={styles.options}>
            {REMINDER_DAY_OPTIONS.map((days) => {
              const selected = settings.daysBefore === days;
              return (
                <Pressable
                  key={days}
                  onPress={() => save({ daysBefore: days })}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.primary : colors.surfaceAlt,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <Text
                    style={[styles.chipText, { color: selected ? colors.primaryText : colors.text }]}
                  >
                    {dayLabel(days)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            Yalnızca ödeme günü girilmiş sabit giderler için bildirim gönderilir.
          </Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 15, fontWeight: '600' },
  hint: { fontSize: 13, marginTop: spacing.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  chipText: { fontSize: 14, fontWeight: '600' },
});
