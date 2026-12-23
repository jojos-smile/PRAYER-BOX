import { Redirect, Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AVATAR_BADGE_WIDTH, AvatarBadge } from '../../components/AvatarBadge';
import { FireworksCalendarIcon, SpinningWheelIcon, SwayingBowlIcon, JumpingInviteIcon } from '../../components/AnimatedTabIcons';
import { NewMonthBell } from '../../components/NewMonthBell';
import { WelcomeBanner } from '../../components/WelcomeBanner';
import { useAppState } from '../../state/AppState';
import { colors } from '../../theme';

const TAB_BAR_HEIGHT = 64;

export default function TabsLayout() {
  const { profile, registerDailyOpen } = useAppState();
  const insets = useSafeAreaInsets();
  const [pointGained, setPointGained] = useState(false);
  // Compteurs d'appuis : chaque appui sur un onglet relance l'animation de son icône.
  const [taps, setTaps] = useState({ sujets: 0, defis: 0, journee: 0, invitation: 0 });
  const tap = (k: keyof typeof taps) => ({ tabPress: () => setTaps((t) => ({ ...t, [k]: t[k] + 1 })) });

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
          tabBarStyle: { height: TAB_BAR_HEIGHT + insets.bottom, paddingTop: 6, paddingLeft: AVATAR_BADGE_WIDTH + 4, backgroundColor: colors.white, borderTopColor: colors.beigeDark },
          tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
          tabBarItemStyle: { paddingHorizontal: 0 },
          sceneStyle: { backgroundColor: colors.white },
        }}
      >
        <Tabs.Screen name="sujets" listeners={tap('sujets')} options={{ title: 'Mes sujets', tabBarIcon: ({ color }) => <SwayingBowlIcon color={String(color)} trigger={taps.sujets} /> }} />
        <Tabs.Screen name="defis" listeners={tap('defis')} options={{ title: 'Mes défis', tabBarIcon: ({ color }) => <SpinningWheelIcon color={String(color)} trigger={taps.defis} /> }} />
        <Tabs.Screen name="journee" listeners={tap('journee')} options={{ title: 'Ma journée', tabBarIcon: ({ color }) => <FireworksCalendarIcon color={String(color)} trigger={taps.journee} /> }} />
        <Tabs.Screen name="invitation" listeners={tap('invitation')} options={{ title: 'Invitation', tabBarIcon: ({ color }) => <JumpingInviteIcon color={String(color)} trigger={taps.invitation} /> }} />
      </Tabs>
      <AvatarBadge bottom={insets.bottom + 4} />
      <NewMonthBell top={insets.top + 8} />
      <WelcomeBanner firstName={profile.firstName} avatar={profile.avatar} top={insets.top + 8} pointGained={pointGained} />
    </View>
  );
}
