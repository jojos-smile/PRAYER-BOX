import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { StarryBackground } from '../components/StarryBackground';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

export const WARNING_TEXT =
  "Cher utilisateur, chère utilisatrice, cette application est un outil d'édification et d'aide pour marcher et agir concrètement : elle ne remplace en aucun cas la Bible ni l'obéissance à la Parole de Dieu.\n\nSoyez bénis et bonne utilisation !";

/** Page d'attention : montrée une fois après l'animation, puis consultable depuis le menu. */
export default function Attention() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { updateFlags, profile } = useAppState();
  const fromMenu = from === 'menu';

  const onContinue = () => {
    if (fromMenu) return router.back();
    updateFlags({ warningAccepted: true });
    router.replace(profile ? '/' : '/presentation');
  };

  return (
    <View style={styles.root}>
      <StarryBackground />
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>Avant de commencer</Text>
          <View style={styles.card}>
            <Text style={styles.text}>{WARNING_TEXT}</Text>
          </View>
          <Button label={fromMenu ? 'Fermer' : "J'ai compris, commencer"} onPress={onContinue} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  safe: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: 20 },
  card: {
    backgroundColor: colors.beige,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.gold,
    padding: 22,
    marginBottom: 28,
  },
  text: { fontSize: 17, lineHeight: 26, color: colors.text, textAlign: 'center' },
});
