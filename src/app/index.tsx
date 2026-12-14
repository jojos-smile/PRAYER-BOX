import { Redirect } from 'expo-router';
import { useAppState } from '../state/AppState';

/** Aiguillage du premier lancement : ouverture → attention → présentation → profil → application. */
export default function Gate() {
  const { flags, profile } = useAppState();
  if (!flags.introSeen) return <Redirect href="/intro" />;
  if (!flags.warningAccepted) return <Redirect href="/attention" />;
  if (!profile) return <Redirect href={flags.featuresSeen ? '/profil' : '/presentation'} />;
  return <Redirect href="/sujets" />;
}
