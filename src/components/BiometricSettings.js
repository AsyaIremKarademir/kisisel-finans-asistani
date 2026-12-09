import { useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useAppTheme } from '../context/ThemeContext';
import { useBiometricSupport } from '../hooks/useBiometricSupport';
import { authenticateBiometric } from '../services/biometricService';
import { spacing } from '../theme/themes';

// Ayarlar ekranı: parmak izi / Face ID ile giriş ve Birikim kilidini açma.
export default function BiometricSettings() {
  const { biometricEnabled, updateBiometric } = useAuth();
  const { colors } = useAppTheme();
  const support = useBiometricSupport();
  const [busy, setBusy] = useState(false);

  if (!support) return null;

  if (!support.available && !biometricEnabled) {
    return (
      <Text style={[styles.hint, styles.noTop, { color: colors.textMuted }]}>
        {support.hasHardware
          ? 'Bu özelliği kullanmak için önce telefonunun ayarlarından parmak izi ya da yüz tanıma ekle.'
          : 'Bu cihaz parmak izi veya yüz tanımayı desteklemiyor.'}
      </Text>
    );
  }

  async function toggle(enabled) {
    setBusy(true);
    try {
      // Açarken bir kez doğrulat: özelliği gerçekten cihazın sahibi açıyor olsun.
      if (enabled) {
        const ok = await authenticateBiometric(`${support.label} ile girişi aç`);
        if (!ok) return;
      }
      await updateBiometric(enabled);
    } catch (e) {
      Alert.alert('Kaydedilemedi', e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View>
      <View style={styles.row}>
        <Text style={[styles.label, { color: colors.text }]}>{`${support.label} ile aç`}</Text>
        <Switch
          value={biometricEnabled}
          onValueChange={toggle}
          disabled={busy}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </View>
      <Text style={[styles.hint, { color: colors.textMuted }]}>
        Açıkken giriş ekranında ve Birikim bölümünde şifre yerine {support.label.toLocaleLowerCase('tr-TR')}{' '}
        kullanabilirsin. Şifren her zaman yedek olarak çalışır. Bu cihazda yalnızca bir hesapta açık olabilir.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 15, fontWeight: '600' },
  hint: { fontSize: 13, marginTop: spacing.sm, lineHeight: 18 },
  noTop: { marginTop: 0 },
});
