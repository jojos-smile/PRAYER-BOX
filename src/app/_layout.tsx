import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { MusicProvider } from '../lib/music';
import { syncNotifications } from '../lib/notifications';
import { AppStateProvider, useAppState } from '../state/AppState';
import { colors } from '../theme';

/** Garde les rappels locaux alignés sur les réglages de l'utilisateur connecté. */
function NotificationSync() {
  const { session, settings } = useAppState();
  const signedIn = !!session;
  const { reminderOn, reminderHour, monthlyNotifOn } = settings;
  useEffect(() => {
    syncNotifications(signedIn ? { ...settings, reminderOn, reminderHour, monthlyNotifOn } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, reminderOn, reminderHour, monthlyNotifOn]);
  return null;
}

export default function RootLayout() {
  return (
    <AppStateProvider>
      <MusicProvider>
        <NotificationSync />
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.white } }}>
          {/* Le menu est un écran normal (pas une fenêtre modale) : les pages ouvertes depuis lui s'affichent bien par-dessus. */}
          <Stack.Screen name="menu" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
      </MusicProvider>
    </AppStateProvider>
  );
}
