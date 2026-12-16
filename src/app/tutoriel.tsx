import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { TUTORIAL_STEPS } from '../domain/tutorial';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

/** Tutoriel en 8 étapes, avec « Passer le tutoriel ». Revisible depuis les paramètres. */
export default function Tutoriel() {
  const { updateSettings } = useAppState();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [i, setI] = useState(0);
  const step = TUTORIAL_STEPS[i];
  const last = i === TUTORIAL_STEPS.length - 1;

  const finish = () => {
    updateSettings({ tutorialDone: true });
    if (from === 'parametres' && router.canGoBack()) router.back();
    else router.replace('/sujets');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <Text style={styles.count}>{i + 1} / {TUTORIAL_STEPS.length}</Text>
        <Pressable accessibilityRole="button" onPress={finish} hitSlop={12}>
          <Text style={styles.skip}>Passer le tutoriel</Text>
        </Pressable>
      </View>
      <Animated.View key={i} entering={FadeIn.duration(350)} style={styles.card}>
        <Text style={styles.icon}>{step.icon}</Text>
        <Text style={styles.title}>{step.title}</Text>
        <Text style={styles.body}>{step.body}</Text>
      </Animated.View>
      <View style={styles.dots}>
        {TUTORIAL_STEPS.map((s, k) => (
          <View key={s.title} style={[styles.dot, k === i && styles.dotOn]} />
        ))}
      </View>
      <View style={styles.nav}>
        <Button label="Précédent" variant="ghost" disabled={i === 0} onPress={() => setI(i - 1)} style={{ flex: 1, marginRight: 8 }} />
        <Button label={last ? 'Commencer' : 'Suivant'} onPress={() => (last ? finish() : setI(i + 1))} style={{ flex: 1 }} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white, padding: 20 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  count: { color: colors.textMuted, fontSize: 14 },
  skip: { color: colors.sageDark, fontSize: 15, fontWeight: '700' },
  card: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.beige, borderRadius: radius.lg, padding: 24, marginVertical: 24 },
  icon: { fontSize: 64, marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: 12 },
  body: { fontSize: 16, lineHeight: 24, color: colors.textMuted, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: 16 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.beigeDark, marginHorizontal: 4 },
  dotOn: { backgroundColor: colors.gold, width: 20 },
  nav: { flexDirection: 'row' },
});
