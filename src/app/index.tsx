import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';

/**
 * Aiguillage : ouverture → attention → présentation → compte (obligatoire) → profil → tutoriel (une fois) → application.
 */
export default function Gate() {
  const { authReady, session, flags, profile, profileStatus, settings } = useAppState();
  if (!flags.introSeen) return <Redirect href="/intro" />;
  if (!flags.warningAccepted) return <Redirect href="/attention" />;
  if (!authReady) return <Loading />;
  if (!session) return <Redirect href={flags.featuresSeen ? '/compte' : '/presentation'} />;
  if (profileStatus !== 'ready') return <Loading />;
  if (!profile) return <Redirect href="/profil" />;
  if (!settings.tutorialDone) return <Redirect href="/tutoriel" />;
  return <Redirect href="/sujets" />;
}

function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white }}>
      <ActivityIndicator color={colors.gold} />
    </View>
  );
}
