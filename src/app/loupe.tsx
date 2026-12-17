import { useRef, useState } from 'react';
import { Animated as RNAnimated, PanResponder, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Bowl } from '../components/Bowl';
import { PageScreen } from '../components/PageScreen';
import { bowlSubjects, Subject } from '../domain/bowl';
import { categoryLabel, familyOf } from '../domain/categories';
import { markAnswered } from '../domain/subjects';
import { MAX_PRAYER_POINTS_PER_DAY } from '../domain/points';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

const SWIPE_DISTANCE = 110;

/**
 * La loupe : voir les sujets déposés dans le bol. Seule action possible :
 * glisser un sujet vers la droite pour le ranger dans « Prières exaucées ».
 */
export default function Loupe() {
  const { subjects, applySubjects, settings } = useAppState();
  const [pulse, setPulse] = useState(0);
  const list = bowlSubjects(subjects).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const answered = subjects.filter((s) => s.status === 'answered').length;

  const onAnswered = (s: Subject) => {
    const r = applySubjects((l, now) => markAnswered(l, s.id, now));
    if (r.ok) setPulse((p) => p + 1);
  };

  return (
    <PageScreen title="🔍 Mes sujets déposés" subtitle={`1 sujet de prière = 1 point (${MAX_PRAYER_POINTS_PER_DAY} points maximum par jour), même si tu pries 70 fois dans la journée.`}>
      <View style={styles.answeredBox}>
        <Bowl count={answered} label="EXAUCÉES" width={90} pulse={pulse} glow={pulse > 0} variant={settings.container} color={settings.containerColor} />
        <Text style={styles.hint}>← Glisse un sujet vers la gauche quand Dieu a exaucé ta prière.</Text>
      </View>
      {list.length === 0 && <Text style={styles.empty}>Ton bol est vide pour l’instant.</Text>}
      {list.map((s) => (
        <Animated.View key={s.id} entering={FadeIn.duration(300)} exiting={FadeOut.duration(250)} layout={LinearTransition}>
          <SwipeRow subject={s} onDone={() => onAnswered(s)} />
        </Animated.View>
      ))}
    </PageScreen>
  );
}

function SwipeRow({ subject, onDone }: { subject: Subject; onDone: () => void }) {
  const x = useRef(new RNAnimated.Value(0)).current;
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => x.setValue(Math.min(0, g.dx)),
      onPanResponderRelease: (_, g) => {
        if (g.dx < -SWIPE_DISTANCE) {
          RNAnimated.timing(x, { toValue: -500, duration: 220, useNativeDriver: true }).start(onDone);
        } else {
          RNAnimated.spring(x, { toValue: 0, useNativeDriver: true }).start();
        }
      },
      onPanResponderTerminate: () => RNAnimated.spring(x, { toValue: 0, useNativeDriver: true }).start(),
    }),
  ).current;
  const reveal = x.interpolate({ inputRange: [-SWIPE_DISTANCE, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <View style={styles.rowWrap}>
      <RNAnimated.View style={[styles.behind, { opacity: reveal }]}>
        <Text style={styles.behindText}>🙌 Prière exaucée</Text>
      </RNAnimated.View>
      <RNAnimated.View {...pan.panHandlers} style={[styles.row, { transform: [{ translateX: x }] }]} accessibilityHint="Glisser vers la gauche pour marquer comme exaucée">
        <Text style={styles.cat}>
          {familyOf(subject.categoryId)?.icon ?? '✍️'} {categoryLabel(subject.categoryId)}
        </Text>
        <Text style={styles.text}>{subject.text}</Text>
        <Text style={styles.meta}>Déposé le {new Date(subject.createdAt).toLocaleDateString('fr-FR')}</Text>
      </RNAnimated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  answeredBox: { alignItems: 'center', marginBottom: 16 },
  hint: { fontSize: 14, color: colors.sageDark, textAlign: 'center', marginTop: 8 },
  empty: { fontSize: 15, color: colors.textMuted, textAlign: 'center', marginTop: 20 },
  rowWrap: { marginBottom: 10 },
  behind: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: radius.md, backgroundColor: colors.sage, justifyContent: 'center', alignItems: 'flex-end', paddingRight: 18 },
  behindText: { color: colors.white, fontWeight: '800', fontSize: 16 },
  row: { backgroundColor: '#FFFDF7', borderRadius: radius.md, borderWidth: 1, borderColor: colors.beige, padding: 14 },
  cat: { fontSize: 13, color: colors.sageDark, fontWeight: '700', marginBottom: 4 },
  text: { fontSize: 16, color: colors.text, lineHeight: 22 },
  meta: { fontSize: 12, color: colors.textMuted, marginTop: 6 },
});
