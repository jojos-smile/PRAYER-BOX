import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { PortraitKeeper } from '../components/PortraitKeeper';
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
        <PortraitKeeper />
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.white } }}>
          {/* Le menu est un volet transparent : en le glissant vers le bas, on voit l'accueil dessous.
              Il se referme avant d'ouvrir une page (voir menu.tsx), pour que la page s'affiche par-dessus l'accueil. */}
          <Stack.Screen
            name="menu"
            options={{ presentation: 'transparentModal', animation: 'slide_from_bottom', contentStyle: { backgroundColor: 'transparent' } }}
          />
          {/* Glisser un curseur ne doit jamais fermer l'éditeur : on en sort par ses boutons. */}
          <Stack.Screen name="profil" options={{ gestureEnabled: false }} />
        </Stack>
      </MusicProvider>
    </AppStateProvider>
  );
}
