import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { DancingText } from '../components/DancingText';
import { LightningTitle } from '../components/LightningTitle';
import { StarryBackground } from '../components/StarryBackground';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

const GREETING = 'Cher utilisateur, chère utilisatrice,';
const WARNING_TEXT =
  "cette application est un outil d'édification et d'aide pour marcher et agir concrètement : elle ne remplace en aucun cas la Bible ni l'obéissance à la Parole de Dieu.\n\nSoyez bénis et bonne utilisation !";

/** Page d'attention : montrée une fois après l'animation, puis consultable depuis le menu. */
export default function Attention() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { updateFlags } = useAppState();
  const fromMenu = from === 'menu';

  const onContinue = () => {
    if (fromMenu) return router.back();
    updateFlags({ warningAccepted: true });
    router.replace('/');
  };

  return (
    <View style={styles.root}>
      <StarryBackground />
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <LightningTitle text="Avant de commencer" />
          <View style={styles.card}>
            <DancingText
              label={`${GREETING} ${WARNING_TEXT}`}
              paragraphs={[GREETING, ...WARNING_TEXT.split('\n\n')]}
              motion={(word, paragraph) => (paragraph === 0 ? 'vague' : word === 'Bible' ? 'danse' : null)}
            />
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
  card: {
    backgroundColor: colors.beige,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.gold,
    padding: 22,
    marginBottom: 28,
  },
});
