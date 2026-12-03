import { Alert, StyleSheet, Text, View } from 'react-native';
import Screen from '../../components/Screen';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { AccentPicker, PatternPicker, ThemeGrid } from '../../components/AppearancePicker';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { DEFAULT_PATTERN, DEFAULT_THEME, spacing } from '../../theme/themes';

export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const { colors, saveAppearance } = useAppTheme();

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
    <Screen edges={['top']}>
      <Text style={[styles.title, { color: colors.text }]}>Ayarlar</Text>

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
      </Card>

      <Section title="Tema" subtitle="Uygulamanın genel renkleri">
        <ThemeGrid />
      </Section>

      <Section title="Vurgu rengi" subtitle="Düğmeler, sekmeler ve grafikler">
        <AccentPicker />
      </Section>

      <Section title="Arka plan motifi" subtitle="Ekranların arkasındaki desen">
        <PatternPicker />
      </Section>

      <Button title="Görünümü varsayılana döndür" variant="secondary" onPress={resetAppearance} />
      <Button title="Çıkış Yap" variant="danger" onPress={confirmLogout} style={styles.logout} />
    </Screen>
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
  title: { fontSize: 28, fontWeight: '800', marginTop: spacing.sm, marginBottom: spacing.lg },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 22, fontWeight: '800' },
  name: { fontSize: 17, fontWeight: '700', marginBottom: 2 },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  sectionSub: { fontSize: 13, marginTop: 2, marginBottom: spacing.md },
  logout: { marginTop: spacing.sm, marginBottom: spacing.lg },
});
