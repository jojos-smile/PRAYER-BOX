import { Redirect, Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvatarBadge } from '../../components/AvatarBadge';
import { BowlIcon, CalendarIcon, WheelIcon } from '../../components/TabIcons';
import { NewMonthBell } from '../../components/NewMonthBell';
import { WelcomeBanner } from '../../components/WelcomeBanner';
import { useAppState } from '../../state/AppState';
import { colors } from '../../theme';

const TAB_BAR_HEIGHT = 64;

export default function TabsLayout() {
  const { profile, registerDailyOpen } = useAppState();
  const insets = useSafeAreaInsets();
  const [pointGained, setPointGained] = useState(false);

  useEffect(() => {
    setPointGained(registerDailyOpen());
  }, [registerDailyOpen]);

  if (!profile) return <Redirect href="/" />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.gold,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: { height: TAB_BAR_HEIGHT + insets.bottom, paddingTop: 6, paddingLeft: 150, backgroundColor: colors.white, borderTopColor: colors.beigeDark },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
          sceneStyle: { backgroundColor: colors.white },
        }}
      >
        <Tabs.Screen name="sujets" options={{ title: 'Mes sujets', tabBarIcon: ({ color }) => <BowlIcon color={String(color)} /> }} />
        <Tabs.Screen name="defis" options={{ title: 'Mes défis', tabBarIcon: ({ color }) => <WheelIcon color={String(color)} /> }} />
        <Tabs.Screen name="journee" options={{ title: 'Ma journée', tabBarIcon: ({ color }) => <CalendarIcon color={String(color)} /> }} />
      </Tabs>
      <AvatarBadge bottom={insets.bottom + 4} />
      <NewMonthBell top={insets.top + 8} />
      <WelcomeBanner firstName={profile.firstName} avatar={profile.avatar} top={insets.top + 8} pointGained={pointGained} />
    </View>
  );
}
