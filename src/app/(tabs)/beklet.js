import { useCallback, useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useFocusEffect, useNavigation } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Screen from '../../components/Screen';
import WishlistSection from '../../components/WishlistSection';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { useWishlist } from '../../hooks/useWishlist';
import { spacing } from '../../theme/themes';

// Beklet sekmesi: almadan önce bekletilen istekler ve ihtiyaçlar.
export default function WaitScreen() {
  const db = useSQLiteContext();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const wishlist = useWishlist(db, user?.id);
  const { dueCount, reload } = wishlist;

  // Gelir başka sekmede değişmiş olabilir
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  useEffect(() => {
    navigation.setOptions({ tabBarBadge: dueCount > 0 ? dueCount : undefined });
  }, [navigation, dueCount]);

  return (
    <Screen edges={['top']}>
      <Text style={[styles.title, { color: colors.text }]}>Beklet</Text>
      <WishlistSection db={db} userId={user?.id} wishlist={wishlist} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '800', marginTop: spacing.sm, marginBottom: spacing.lg },
});
