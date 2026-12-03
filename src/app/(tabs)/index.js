import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../components/Screen';
import Card from '../../components/Card';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { spacing } from '../../theme/themes';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 6) return 'İyi geceler';
  if (hour < 12) return 'Günaydın';
  if (hour < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

export default function HomeScreen() {
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const firstName = user?.fullName?.split(' ')[0] ?? '';

  return (
    <Screen edges={['top']}>
      <Text style={[styles.hello, { color: colors.textMuted }]}>{greeting()},</Text>
      <Text style={[styles.name, { color: colors.text }]}>{firstName} 👋</Text>

      <Card style={styles.card}>
        <View style={styles.row}>
          <Ionicons name="construct-outline" size={22} color={colors.primary} />
          <Text style={[styles.cardTitle, { color: colors.text }]}>Bütçe özeti yakında</Text>
        </View>
        <Text style={{ color: colors.textMuted, lineHeight: 20 }}>
          Bir sonraki adımda aylık bütçeni ve sabit giderlerini girip kalan paranı burada
          görebileceksin.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hello: { fontSize: 16, marginTop: spacing.sm },
  name: { fontSize: 28, fontWeight: '800', marginBottom: spacing.lg },
  card: { marginTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  cardTitle: { fontSize: 17, fontWeight: '700' },
});
