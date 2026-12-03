import { Alert, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { spacing } from '../../theme/themes';

export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const { colors, theme } = useAppTheme();

  function confirmLogout() {
    Alert.alert('Çıkış yap', 'Hesabından çıkmak istediğine emin misin?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Çıkış yap', style: 'destructive', onPress: logout },
    ]);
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

      <Card>
        <View style={styles.itemRow}>
          <Ionicons name="color-palette-outline" size={22} color={colors.primary} />
          <View style={styles.flex}>
            <Text style={[styles.itemTitle, { color: colors.text }]}>Görünüm</Text>
            <Text style={{ color: colors.textMuted }}>
              Şu anki tema: {theme.label} · Renk ve motif seçimi yakında
            </Text>
          </View>
        </View>
      </Card>

      <Button title="Çıkış Yap" variant="danger" onPress={confirmLogout} style={styles.logout} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { fontSize: 28, fontWeight: '800', marginTop: spacing.sm, marginBottom: spacing.lg },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 22, fontWeight: '800' },
  name: { fontSize: 17, fontWeight: '700', marginBottom: 2 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  itemTitle: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  logout: { marginTop: spacing.md },
});
