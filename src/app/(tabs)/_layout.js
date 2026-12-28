import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { useAppTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { syncReminders } from '../../services/reminderService';

// Alt sekme çubuğu: Özet, Bütçe, Beklet, Birikim, Kurlar, Ayarlar.
export default function TabsLayout() {
  const { colors } = useAppTheme();
  const db = useSQLiteContext();
  const { user } = useAuth();
  const userId = user?.id;

  // Hatırlatmaları giriş yapınca ve uygulama her öne geldiğinde
  // yeniden kur; böylece planlanan bildirimler önümüzdeki aylara kayar.
  useEffect(() => {
    if (!userId) return undefined;
    syncReminders(db, userId);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncReminders(db, userId);
    });
    return () => sub.remove();
  }, [db, userId]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Özet',
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="butce"
        options={{
          title: 'Bütçe',
          tabBarIcon: ({ color, size }) => <Ionicons name="wallet-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="beklet"
        options={{
          title: 'Beklet',
          // Cevap bekleyen istek sayısı rozette görünsün diye sekme baştan yüklenir.
          lazy: false,
          tabBarIcon: ({ color, size }) => <Ionicons name="hourglass-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="birikim"
        options={{
          title: 'Birikim',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="lock-closed-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="kurlar"
        options={{
          title: 'Kurlar',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="trending-up-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="ayarlar"
        options={{
          title: 'Ayarlar',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="settings-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
