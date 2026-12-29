import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Screen from '../components/Screen';
import { DeleteAccountSheet, PasswordSheet, ProfileSheet } from '../components/AccountSheets';
import Card from '../components/Card';
import Divider from '../components/Divider';
import Button from '../components/Button';
import ReminderSettings from '../components/ReminderSettings';
import BiometricSettings from '../components/BiometricSettings';
import { AccentPicker, PatternPicker, ThemeGrid } from '../components/AppearancePicker';
import { useAuth } from '../context/AuthContext';
import { useAppTheme } from '../context/ThemeContext';
import { DEFAULT_PATTERN, DEFAULT_THEME, spacing } from '../theme/themes';

// Ayarlar: Özet ekranının sağ üstündeki avatardan açılır.
export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const { colors, saveAppearance } = useAppTheme();
  const [sheet, setSheet] = useState(null); // 'profile' | 'password' | 'delete'

  function confirmLogout() {
    Alert.alert('Çıkış yap', 'Hesabından çıkmak istediğine emin misin?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Çıkış yap', style: 'destructive', onPress: logout },
    ]);
  }

  function resetAppearance() {
    saveAppearance({ theme: DEFAULT_THEME, pattern: DEFAULT_PATTERN, accent: null });
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Geri"
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Ayarlar</Text>
      </View>

      <Card>
        <View style={styles.profileRow}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={[styles.avatarText, { color: colors.primaryText }]}>
              {user?.fullName?.charAt(0)?.toLocaleUpperCase('tr-TR')}
            </Text>
          </View>
          <View style={styles.flex}>
            <Text style={[styles.name, { color: colors.text }]}>{user?.fullName}</Text>
            <Text style={{ color: colors.textMuted }}>{user?.email}</Text>
          </View>
        </View>
        <Divider style={styles.divider} />
        <MenuItem icon="create-outline" label="Profili düzenle" onPress={() => setSheet('profile')} />
        <MenuItem icon="key-outline" label="Şifre değiştir" onPress={() => setSheet('password')} />
        <MenuItem icon="trash-outline" label="Hesabı sil" danger onPress={() => setSheet('delete')} />
      </Card>

      <Section title="Güvenlik" subtitle="Parmak izi / Face ID ile giriş ve Birikim kilidi">
        <BiometricSettings />
      </Section>

      <Section title="Bildirimler" subtitle="Kira, fatura gibi sabit giderler için hatırlatma">
        <ReminderSettings />
      </Section>

      <Section title="Tema" subtitle="Uygulamanın genel renkleri">
        <ThemeGrid />
      </Section>

      <Section title="Vurgu rengi" subtitle="Düğmeler, sekmeler ve grafikler">
        <AccentPicker />
      </Section>

      <Section title="Arka plan motifi" subtitle="Ekranların arkasındaki sabit ya da hareketli desen">
        <PatternPicker />
      </Section>

      <Button title="Görünümü varsayılana döndür" variant="secondary" onPress={resetAppearance} />
      <Button title="Çıkış Yap" variant="danger" onPress={confirmLogout} style={styles.logout} />

      <ProfileSheet visible={sheet === 'profile'} onClose={() => setSheet(null)} />
      <PasswordSheet visible={sheet === 'password'} onClose={() => setSheet(null)} />
      <DeleteAccountSheet visible={sheet === 'delete'} onClose={() => setSheet(null)} />
    </Screen>
  );
}

function MenuItem({ icon, label, onPress, danger }) {
  const { colors } = useAppTheme();
  const color = danger ? colors.danger : colors.text;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuItem, { opacity: pressed ? 0.6 : 1 }]}>
      <Ionicons name={icon} size={20} color={danger ? colors.danger : colors.primary} />
      <Text style={[styles.menuLabel, { color }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

function Section({ title, subtitle, children }) {
  const { colors } = useAppTheme();
  return (
    <Card>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.sectionSub, { color: colors.textMuted }]}>{subtitle}</Text>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  title: { fontSize: 28, fontWeight: '800' },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 22, fontWeight: '800' },
  name: { fontSize: 17, fontWeight: '700', marginBottom: 2 },
  divider: { marginVertical: spacing.md },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  sectionSub: { fontSize: 13, marginTop: 2, marginBottom: spacing.md },
  logout: { marginTop: spacing.sm, marginBottom: spacing.lg },
});
