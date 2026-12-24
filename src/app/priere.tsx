import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withTiming, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { Bowl } from '../components/Bowl';
import { Button } from '../components/Button';
import { Celebration } from '../components/Celebration';
import { PrayerTimer } from '../components/PrayerTimer';
import { FlameIcon } from '../components/TabIcons';
import { TrashCan } from '../components/TrashCan';
import { bowlSubjects, clampPrayerSeconds, drawSubject, Subject } from '../domain/bowl';
import { categoryLabel, familyOf } from '../domain/categories';
import { dayKey } from '../domain/dates';
import { editText, markAnswered, markDrawn, moveToTrash, setTestimony } from '../domain/subjects';
import { countWords, fitsSubject, MAX_SUBJECT_WORDS } from '../domain/words';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

type Phase = 'drawing' | 'reveal' | 'editing' | 'praying' | 'leaving' | 'answered' | 'testimony' | 'ten';

const ease = Easing.inOut(Easing.cubic);
const toDay = (iso: string) => dayKey(new Date(iso));

const ANSWERED_STEPS = [
  { title: 'GLOIRE À DIEU LE TOUT-PUISSANT !', reference: 'Psaume 34:2 · Psaume 126:3' },
  { title: 'JÉSUS EST LE CHEMIN, LA VÉRITÉ ET LA VIE.', reference: 'Jean 14:6' },
  { title: 'À LUI SEUL SOIT LA GLOIRE !', text: 'Rendez grâces en toutes choses.', reference: '1 Thessaloniciens 5:18' },
];

/** Tirage au sort, chronomètre de prière, prière exaucée ou corbeille. */
export default function Priere() {
  const { subjects, applySubjects, completePrayer, profile, settings } = useAppState();
  const total = settings.prayerMinutes * 60;
  const { height } = useWindowDimensions();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [phase, setPhase] = useState<Phase>('drawing');
  const [draft, setDraft] = useState('');
  const [testimony, setTestimonyText] = useState('');
  const [left, setLeft] = useState(settings.prayerMinutes * 60);
  const [note, setNote] = useState<string | null>(null);
  const [trashShake, setTrashShake] = useState(0);
  const [exitTo, setExitTo] = useState<'answered' | 'trash' | null>(null);
  const startedAt = useRef(0);
  const finished = useRef(false);

  const rise = useSharedValue(0); // 0 dans le bol → 1 au centre
  const unroll = useSharedValue(0); // 0 enroulé → 1 déroulé
  const exitX = useSharedValue(0); // -1 corbeille, 1 petit bol
  const exitY = useSharedValue(0);

  // Tirage au sort à l'ouverture de l'écran.
  useEffect(() => {
    const picked = drawSubject(subjects, dayKey(new Date()), toDay);
    if (!picked) {
      router.back();
      return;
    }
    const r = applySubjects((list, now) => markDrawn(list, picked.id, now));
    setSubject(r.ok ? r.subject : picked);
    rise.value = withDelay(900, withTiming(1, { duration: 900, easing: ease }));
    unroll.value = withDelay(1800, withTiming(1, { duration: 700, easing: ease }));
    const t = setTimeout(() => setPhase('reveal'), 2500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Chronomètre (durée choisie dans les paramètres), calé sur l'horloge réelle.
  useEffect(() => {
    if (phase !== 'praying') return;
    const id = setInterval(() => {
      const remaining = total - (Date.now() - startedAt.current) / 1000;
      setLeft(Math.max(0, remaining));
      if (remaining <= 0) finishPrayer();
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const paperStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: (1 - rise.value) * height * 0.45 + exitY.value * height * 0.42 },
      { translateX: exitX.value * 140 },
      { scale: 0.35 + rise.value * 0.65 - Math.abs(exitX.value) * 0.6 },
      { scaleX: 0.25 + unroll.value * 0.75 },
    ],
    opacity: 1 - Math.abs(exitX.value) * 0.3,
  }));
  const textStyle = useAnimatedStyle(() => ({ opacity: unroll.value > 0.8 ? (unroll.value - 0.8) * 5 : 0 }));

  const fold = (to: 'bowl' | 'answered' | 'trash', after: () => void) => {
    setPhase('leaving');
    unroll.value = withTiming(0, { duration: 450, easing: ease });
    if (to === 'bowl') rise.value = withDelay(400, withTiming(0, { duration: 800, easing: ease }));
    else {
      exitX.value = withDelay(400, withTiming(to === 'trash' ? -1 : 1, { duration: 800, easing: ease }));
      exitY.value = withDelay(400, withTiming(1, { duration: 800, easing: ease }));
    }
    setTimeout(after, 1300);
  };

  const startPrayer = () => {
    finished.current = false;
    startedAt.current = Date.now();
    setLeft(total);
    setPhase('praying');
  };

  const finishPrayer = () => {
    if (finished.current || !subject) return;
    finished.current = true;
    const seconds = clampPrayerSeconds(Date.now() - startedAt.current, total);
    const res = completePrayer(subject.id, seconds);
    if (res.reachedTen) {
      setPhase('ten');
      return;
    }
    setNote(res.awarded ? '+1 point. Amen !' : 'Prière enregistrée. Les 9 points de prière du jour sont déjà atteints.');
    fold('bowl', () => router.back());
  };

  const onAnswered = () => {
    if (!subject) return;
    applySubjects((list, now) => markAnswered(list, subject.id, now));
    setExitTo('answered');
    fold('answered', () => setPhase('answered'));
  };

  const onTrash = () => {
    if (!subject) return;
    applySubjects((list, now) => moveToTrash(list, subject.id, now));
    setExitTo('trash');
    setTrashShake((n) => n + 1);
    fold('trash', () => setTimeout(() => router.back(), 1800));
  };

  const saveEdit = () => {
    if (!subject) return;
    const r = applySubjects((list, now) => editText(list, subject.id, draft, now));
    if (r.ok) setSubject(r.subject);
    setPhase('reveal');
  };

  const saveTestimony = () => {
    if (subject && testimony.trim()) applySubjects((list, now) => setTestimony(list, subject.id, testimony, now));
    router.back();
  };

  const family = subject ? familyOf(subject.categoryId) : undefined;
  const bowlCount = bowlSubjects(subjects).length;
  // Un sujet long (jusqu'à 40 mots) s'écrit plus petit pour laisser les boutons visibles, surtout sur un petit téléphone.
  const long = countWords(subject?.text ?? '') > 20;
  const small = height < 700;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" scrollEnabled={phase !== 'drawing'}>
        {phase !== 'praying' && phase !== 'leaving' && phase !== 'ten' && (
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.close} hitSlop={12}>
            <Text style={styles.closeText}>‹ Retour au bol</Text>
          </Pressable>
        )}

        {phase === 'praying' ? (
          <View style={styles.center}>
            <Text style={styles.prayingCat}>{subject && categoryLabel(subject.categoryId)}</Text>
            <Text style={[styles.prayingText, long && styles.prayingLong]}>{subject?.text}</Text>
            <View style={{ marginVertical: long && small ? 16 : 28 }}>
              <PrayerTimer secondsLeft={left} totalSeconds={total} size={long && small ? 170 : undefined} />
            </View>
            <Text style={styles.soft}>Prends ton temps : le chronomètre t'accompagne, il ne t'oblige pas.</Text>
            <Button label="PRIÈRE TERMINÉE" onPress={finishPrayer} style={{ marginTop: 22, alignSelf: 'stretch' }} />
          </View>
        ) : (
          <View style={styles.paperZone}>
            <Animated.View style={[styles.paper, paperStyle]}>
              <Animated.View style={textStyle}>
                <View style={styles.paperHead}>
                  <Text style={styles.paperCat}>
                    {family?.icon ?? '✍️'} {subject && categoryLabel(subject.categoryId)}
                  </Text>
                  {phase === 'reveal' && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Modifier le texte du sujet"
                      onPress={() => {
                        setDraft(subject?.text ?? '');
                        setPhase('editing');
                      }}
                      hitSlop={10}
                    >
                      <Text style={styles.edit}>✎</Text>
                    </Pressable>
                  )}
                </View>
                {phase === 'editing' ? (
                  <>
                    <TextInput
                      value={draft}
                      onChangeText={(t) => fitsSubject(t) && setDraft(t)}
                      style={styles.editInput}
                      multiline
                      autoFocus
                    />
                    <Text style={styles.counter}>
                      {countWords(draft)}/{MAX_SUBJECT_WORDS} mots
                    </Text>
                  </>
                ) : (
                  <Text style={[styles.paperText, long && styles.paperLong]}>{subject?.text}</Text>
                )}
              </Animated.View>
            </Animated.View>
          </View>
        )}

        {phase === 'drawing' && <Text style={styles.soft}>Le Seigneur connaît chacun de tes sujets…</Text>}

        {phase === 'reveal' && (
          <Animated.View entering={FadeIn.duration(400)} style={styles.actions}>
            <Button label="COMMENCER À PRIER" onPress={startPrayer} />
            <Button label="DIEU A EXAUCÉ" variant="sage" onPress={onAnswered} style={{ marginTop: 10 }} />
            <Pressable accessibilityRole="button" onPress={onTrash} style={styles.trashLink}>
              <Text style={styles.trashText}>Ce sujet n'est plus d'actualité : le mettre à la corbeille</Text>
            </Pressable>
          </Animated.View>
        )}

        {phase === 'editing' && (
          <View style={styles.actions}>
            <Button label="Enregistrer" onPress={saveEdit} disabled={countWords(draft) < 1} />
            <Button label="Annuler" variant="ghost" onPress={() => setPhase('reveal')} style={{ marginTop: 10 }} />
          </View>
        )}

        {note && <Text style={styles.note}>{note}</Text>}

        {phase === 'testimony' && (
          <Animated.View entering={FadeIn} style={styles.actions}>
            <Text style={styles.testimonyTitle}>Veux-tu écrire un témoignage ?</Text>
            <Text style={styles.soft}>Facultatif. Il restera avec ce sujet dans tes prières exaucées.</Text>
            <TextInput
              value={testimony}
              onChangeText={(t) => setTestimonyText(t.slice(0, 1000))}
              placeholder="Raconte ce que Dieu a fait…"
              placeholderTextColor={colors.textMuted}
              style={[styles.editInput, styles.testimonyInput]}
              multiline
            />
            <Button label="Enregistrer" onPress={saveTestimony} disabled={!testimony.trim()} style={{ marginTop: 12 }} />
            <Button label="Plus tard" variant="ghost" onPress={() => router.back()} style={{ marginTop: 10 }} />
          </Animated.View>
        )}
      </ScrollView>

      {(phase === 'drawing' || phase === 'reveal' || phase === 'leaving' || phase === 'editing') && (
        <View style={styles.bottom} pointerEvents="none">
          <TrashCan size={46} shake={trashShake} />
          <Bowl count={bowlCount} label="SUJETS DE PRIÈRE" width={small ? 110 : 170} shaking={phase === 'drawing'} variant={settings.container} color={settings.containerColor} />
          <Bowl count={subjects.filter((s) => s.status === 'answered').length} label="EXAUCÉES" width={64} glow={exitTo === 'answered'} />
        </View>
      )}

      {phase === 'answered' && <Celebration steps={ANSWERED_STEPS} durationMs={10000} onDone={() => setPhase('testimony')} />}

      {phase === 'ten' && profile && (
        <Celebration
          steps={[{ title: 'BRAVO ! FÉLICITATIONS !', text: "Tu as pris le temps de prier au moins 9 fois aujourd'hui. Continue à chercher le Seigneur et à marcher avec Lui." }]}
          durationMs={15000}
          onDone={() => router.back()}
        >
          <View style={styles.flamesRing} pointerEvents="none">
            <Animated.View entering={ZoomIn.springify()}>
              <Avatar config={profile.avatar} size={96} />
            </Animated.View>
            {Array.from({ length: 9 }, (_, k) => {
              const a = (k / 9) * Math.PI * 2;
              return (
                <Animated.View key={k} entering={ZoomIn.delay(200 + k * 150)} style={[styles.flame, { left: 70 + Math.cos(a) * 82, top: 70 + Math.sin(a) * 82 }]}>
                  <FlameIcon size={26} />
                </Animated.View>
              );
            })}
          </View>
        </Celebration>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  content: { padding: 20, paddingBottom: 200, flexGrow: 1 },
  close: { alignSelf: 'flex-start', paddingVertical: 6 },
  closeText: { fontSize: 16, color: colors.textMuted },
  paperZone: { alignItems: 'center', marginTop: 24, minHeight: 220 },
  paper: {
    width: '100%',
    backgroundColor: '#FFFDF7',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.beigeDark,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  paperHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  paperCat: { fontSize: 14, fontWeight: '700', color: colors.sageDark, flexShrink: 1 },
  edit: { fontSize: 22, color: colors.gold },
  paperText: { fontSize: 22, lineHeight: 31, color: colors.text, fontStyle: 'italic' },
  paperLong: { fontSize: 18, lineHeight: 25 },
  editInput: { fontSize: 18, lineHeight: 26, color: colors.text, backgroundColor: colors.beige, borderRadius: radius.sm, padding: 12, minHeight: 150, textAlignVertical: 'top' },
  counter: { alignSelf: 'flex-end', fontSize: 13, color: colors.textMuted, marginTop: 6 },
  actions: { marginTop: 26 },
  trashLink: { alignSelf: 'center', padding: 14 },
  trashText: { color: colors.textMuted, fontSize: 14, textDecorationLine: 'underline', textAlign: 'center' },
  soft: { fontSize: 14, color: colors.textMuted, textAlign: 'center', marginTop: 14, lineHeight: 20 },
  note: { fontSize: 16, color: colors.sageDark, textAlign: 'center', marginTop: 18, fontWeight: '700' },
  center: { alignItems: 'center', marginTop: 10 },
  prayingCat: { fontSize: 14, fontWeight: '700', color: colors.sageDark },
  prayingText: { fontSize: 20, lineHeight: 28, color: colors.text, textAlign: 'center', marginTop: 8, fontStyle: 'italic' },
  prayingLong: { fontSize: 17, lineHeight: 24 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 24, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-evenly' },
  testimonyTitle: { fontSize: 20, fontWeight: '800', color: colors.text, textAlign: 'center' },
  testimonyInput: { marginTop: 14, minHeight: 120 },
  flamesRing: { position: 'absolute', top: 70, width: 200, height: 200, alignItems: 'center', justifyContent: 'center' },
  flame: { position: 'absolute' },
});
