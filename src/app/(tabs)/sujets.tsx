import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bowl } from '../../components/Bowl';
import { Button } from '../../components/Button';
import { AppBackground, isDarkTop } from '../../components/AppBackground';
import { TrashCan } from '../../components/TrashCan';
import { BOWL_MIN_TO_DRAW, bowlSubjects } from '../../domain/bowl';
import { useAppState } from '../../state/AppState';
import { colors, radius } from '../../theme';

/** Onglet « Mes sujets de prière » : le bol, le tirage, les prières exaucées et la corbeille. */
export default function Sujets() {
  const { subjects, settings } = useAppState();
  const capacity = settings.bowlCapacity;
  const { width } = useWindowDimensions();
  const inBowl = bowlSubjects(subjects).length;
  const answered = subjects.filter((s) => s.status === 'answered').length;
  const trashed = subjects.filter((s) => s.status === 'trash').length;
  const library = subjects.filter((s) => s.status === 'library').length;
  const canDraw = inBowl >= BOWL_MIN_TO_DRAW;
  const full = inBowl >= capacity;

  // Le bol réagit quand un papier y tombe.
  const prev = useRef(inBowl);
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    if (inBowl > prev.current) setPulse((p) => p + 1);
    prev.current = inBowl;
  }, [inBowl]);

  const bowlWidth = Math.min(width - 150, 260);
  const missing = BOWL_MIN_TO_DRAW - inBowl;

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, isDarkTop(settings.background) && { color: '#FFFFFF' }]}>Mes sujets de prière</Text>
            <MagnifierButton light={isDarkTop(settings.background)} />
          </View>

          <View style={styles.stage}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Corbeille, ${trashed} sujet(s)`} onPress={() => router.push('/corbeille')} style={styles.side}>
              <TrashCan size={42} />
              <Text style={styles.sideLabel}>Corbeille{trashed ? ` (${trashed})` : ''}</Text>
            </Pressable>

            <Bowl count={inBowl} label="SUJETS DE PRIÈRE" width={bowlWidth} pulse={pulse} variant={settings.container} color={settings.containerColor} />

            <Pressable accessibilityRole="button" accessibilityLabel={`Prières exaucées, ${answered}`} onPress={() => router.push('/exauces')} style={styles.side}>
              <Bowl count={answered} label="EXAUCÉES" width={62} glow={answered > 0} />
              <Text style={styles.sideLabel}>Exaucées ({answered})</Text>
            </Pressable>
          </View>

          <Text style={styles.counter}>
            {inBowl}/{capacity} sujets déposés
          </Text>
          {!canDraw && (
            <Text style={styles.invite}>
              {inBowl === 0
                ? `Ton bol est vide. Écris tes premiers sujets : dès ${BOWL_MIN_TO_DRAW} sujets, tu pourras lancer la prière.`
                : `Encore ${missing} sujet${missing > 1 ? 's' : ''} pour activer le tirage.`}
            </Text>
          )}
          {full && <Text style={styles.invite}>Ton bol est plein ({capacity} sujets). Déplace un sujet exaucé ou plus d'actualité pour faire de la place, ou garde tes nouveaux sujets dans ta bibliothèque.</Text>}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canDraw }}
            disabled={!canDraw}
            onPress={() => router.push('/priere')}
            style={({ pressed }) => [styles.prayer, !canDraw && styles.prayerDisabled, pressed && { transform: [{ scale: 0.96 }] }]}
          >
            <Text style={styles.prayerText}>PRIÈRE</Text>
          </Pressable>

          <Button label="+ ÉCRIRE MES SUJETS" variant="sage" onPress={() => router.push('/ecrire')} style={{ marginTop: 18, alignSelf: 'stretch' }} />

          <Pressable accessibilityRole="button" onPress={() => router.push('/bibliotheque')} style={styles.link}>
            <Text style={styles.linkText}>Ma bibliothèque de sujets ({library})</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

/** Petite loupe animée (balancement doux) qui ouvre la liste des sujets déposés. */
function MagnifierButton({ light }: { light: boolean }) {
  const swing = useSharedValue(0);
  useEffect(() => {
    swing.value = withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(-1, { duration: 700 })), -1, true);
  }, [swing]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.value * 12}deg` }, { scale: 1 + Math.abs(swing.value) * 0.08 }] }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Voir mes sujets déposés" onPress={() => router.push('/loupe')} hitSlop={10} style={styles.loupe}>
      <Animated.Text style={[styles.loupeIcon, style]}>🔍</Animated.Text>
      <Text style={[styles.loupeText, light && { color: '#FFFFFF' }]}>(voir)</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', flexWrap: 'wrap', marginBottom: 18 },
  loupe: { flexDirection: 'row', alignItems: 'center', marginLeft: 8 },
  loupeIcon: { fontSize: 22 },
  loupeText: { fontSize: 13, color: colors.sageDark, fontWeight: '700', marginLeft: 2 },
  root: { flex: 1, backgroundColor: colors.white },
  content: { padding: 20, paddingTop: 84, paddingBottom: 40, alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: 0 },
  stage: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  side: { width: 70, alignItems: 'center', marginBottom: 6 },
  sideLabel: { fontSize: 11, color: colors.textMuted, marginTop: 4, textAlign: 'center' },
  counter: { marginTop: 14, fontSize: 16, fontWeight: '700', color: colors.text },
  invite: { marginTop: 8, fontSize: 14, lineHeight: 20, color: colors.sageDark, textAlign: 'center', backgroundColor: colors.beige, padding: 12, borderRadius: radius.md },
  prayer: {
    marginTop: 22,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.gold,
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  prayerDisabled: { opacity: 0.35 },
  prayerText: { color: colors.white, fontSize: 26, fontWeight: '900', letterSpacing: 3 },
  link: { marginTop: 14, padding: 8 },
  linkText: { color: colors.textMuted, textDecorationLine: 'underline', fontSize: 14 },
});
