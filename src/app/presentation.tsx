import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { StarryBackground } from '../components/StarryBackground';
import { BowlIcon, CalendarIcon, WheelIcon } from '../components/TabIcons';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';

const SLIDES = [
  {
    Icon: BowlIcon,
    title: 'Mes sujets de prière',
    text: "Écris tes sujets, dépose-les dans ton bol, puis appuie sur « PRIÈRE » : un sujet est tiré au sort et tu pries avec un chronomètre de 2 minutes (réglable dans les paramètres).",
  },
  {
    Icon: WheelIcon,
    title: 'Mes défis',
    text: 'Chaque mois, fais tourner la roue : 2 ou 3 défis spirituels te sont proposés. À toi de les accepter et de les relever.',
  },
  {
    Icon: CalendarIcon,
    title: 'Ma journée',
    text: 'Coche chaque jour ce que tu as vécu avec le Seigneur : Bible, prière, louange, évangélisation… sans pression et sans jugement.',
  },
];

/** Présentation des fonctionnalités, juste après la page d'attention. */
export default function Presentation() {
  const [i, setI] = useState(0);
  const { updateFlags } = useAppState();
  const slide = SLIDES[i];
  const last = i === SLIDES.length - 1;

  const next = () => {
    if (!last) return setI(i + 1);
    updateFlags({ featuresSeen: true });
    router.replace('/');
  };

  return (
    <View style={styles.root}>
      <StarryBackground />
      <SafeAreaView style={styles.safe}>
        <Animated.View key={i} entering={FadeInRight.duration(350)} exiting={FadeOutLeft.duration(200)} style={styles.slide}>
          <View style={styles.iconWrap}>
            <slide.Icon color={colors.gold} size={64} />
          </View>
          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.text}>{slide.text}</Text>
        </Animated.View>
        <View style={styles.dots}>
          {SLIDES.map((_, k) => (
            <View key={k} style={[styles.dot, k === i && styles.dotActive]} />
          ))}
        </View>
        <Button label={last ? 'Commencer' : 'Suivant'} onPress={next} style={styles.button} />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  safe: { flex: 1, padding: 24 },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  iconWrap: { width: 120, height: 120, borderRadius: 60, backgroundColor: colors.beige, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: 14 },
  text: { fontSize: 17, lineHeight: 25, color: colors.textMuted, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: 20 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.beigeDark, marginHorizontal: 4 },
  dotActive: { backgroundColor: colors.gold, width: 22 },
  button: { marginBottom: 12 },
});
