import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { Celebration } from '../../components/Celebration';
import { AppBackground, isDarkTop } from '../../components/AppBackground';
import { Wheel } from '../../components/Wheel';
import { challengeById, ChallengeEntry, finishAvailability, hasSpun, wheelSuccessCount, wheelTargetAngle } from '../../domain/challengeState';
import { WHEEL_CHALLENGES } from '../../domain/challenges';
import { monthKey } from '../../domain/dates';
import { useAppState } from '../../state/AppState';
import { colors, radius } from '../../theme';

const SPIN_MS = 5200;

function nextMonthLabel(now: Date) {
  return new Date(now.getFullYear(), now.getMonth() + 1, 1).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Onglet « Mes défis » : roue mensuelle et suivi des défis. */
export default function Defis() {
  const { entries, spinWheel, decideChallenge, expireChallenges, settings } = useAppState();
  const { width } = useWindowDimensions();
  // Horloge rafraîchie chaque minute (compte à rebours des 6 h, changement de mois).
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const month = monthKey(now);
  const spun = hasSpun(entries, month);
  const rotation = useSharedValue(0);
  const [spinning, setSpinning] = useState(false);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState<{ count: number; bonus: boolean } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState<string | null>(null);

  const drawn = entries.filter((e) => e.status === 'drawn');
  const inProgress = entries.filter((e) => e.status === 'in_progress');
  const succeeded = entries.filter((e) => e.status === 'succeeded');
  const abandoned = entries.filter((e) => e.status === 'abandoned' || e.status === 'expired');

  // Nouveau mois : les défis non terminés du mois passé sont classés, sans perte ni gain de points.
  useFocusEffect(
    useCallback(() => {
      if (expireChallenges() > 0) setMessage('Dommage, mais n’abandonnez pas !');
    }, [expireChallenges]),
  );
  const wheelSize = Math.min(width - 48, 320);

  const onSpin = () => {
    const r = spinWheel();
    if (!r.ok) return;
    const landing = r.changed.find((e) => !challengeById(e.challengeId)?.bonus)?.challengeId ?? 1 + Math.floor(Math.random() * WHEEL_CHALLENGES.length);
    setSpinning(true);
    setHighlight(null);
    rotation.value = 0;
    rotation.value = withTiming(wheelTargetAngle(landing), { duration: SPIN_MS, easing: Easing.bezier(0.35, 0, 0.12, 1) });
    setTimeout(() => {
      setHighlight(landing);
      setSpinning(false);
    }, SPIN_MS + 100);
  };

  const finish = (e: ChallengeEntry) => {
    if (!finishAvailability(e, new Date(), monthKey(new Date())).ok) return;
    const r = decideChallenge(e.id, 'succeeded');
    if (!r.ok) return;
    const bonus = !!challengeById(e.challengeId)?.bonus;
    setCelebrate({ count: wheelSuccessCount(r.entries), bonus });
  };

  const abandon = (e: ChallengeEntry) => {
    const r = decideChallenge(e.id, 'abandoned');
    setConfirmAbandon(null);
    if (!r.ok) return;
    const penalty = r.points ?? 0;
    setMessage(
      `${penalty < 0 ? `${penalty} points. ` : 'Aucun point retiré pour ce premier abandon du mois. '}Ne te décourage pas. Chaque jour est une nouvelle occasion de progresser. Relève-toi et continue d'avancer.`,
    );
  };

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.title, isDarkTop(settings.background) && { color: '#FFFFFF' }]}>Mes défis</Text>

          <View style={{ alignItems: 'center' }}>
            <Wheel size={wheelSize} rotation={rotation} highlight={highlight} />
            {!spun || spinning ? (
              <Button label={spinning ? 'La roue tourne…' : 'TOURNER LA ROUE'} onPress={onSpin} disabled={spinning} style={{ marginTop: 16, alignSelf: 'stretch' }} />
            ) : (
              <Text style={styles.next}>Prochain tirage disponible le {nextMonthLabel(now)}.</Text>
            )}
          </View>

          {message && <Text style={styles.message}>{message}</Text>}

          {!spinning && drawn.length > 0 && (
            <Animated.View entering={FadeIn.duration(500)}>
              <Text style={styles.section}>Tes défis du mois</Text>
              {drawn.map((e) => (
                <ChallengeCard key={e.id} entry={e}>
                  <View style={styles.row}>
                    <Button label="ACCEPTER" onPress={() => decideChallenge(e.id, 'in_progress')} style={{ flex: 1, marginRight: 8 }} />
                    <Button label="Refuser" variant="ghost" onPress={() => decideChallenge(e.id, 'refused')} style={{ flex: 1 }} />
                  </View>
                  <Text style={styles.small}>Refuser ne retire aucun point : ce défi pourra revenir lors d'un prochain tirage.</Text>
                </ChallengeCard>
              ))}
            </Animated.View>
          )}

          <Text style={styles.section}>Mes défis en cours</Text>
          {inProgress.length === 0 && <Text style={styles.empty}>Aucun défi en cours.</Text>}
          {inProgress.map((e) => (
            <ChallengeCard key={e.id} entry={e}>
              {confirmAbandon === e.id ? (
                <>
                  <Text style={styles.small}>Abandonner ce défi ? Le 1er abandon du mois ne retire aucun point, le 2e retire 5 points, les suivants 2 points.</Text>
                  <View style={styles.row}>
                    <Button label="Oui, abandonner" variant="ghost" onPress={() => abandon(e)} style={{ flex: 1, marginRight: 8 }} />
                    <Button label="Continuer" variant="sage" onPress={() => setConfirmAbandon(null)} style={{ flex: 1 }} />
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.row}>
                    <Button label="DÉFI TERMINÉ" disabled={!finishAvailability(e, now, monthKey(now)).ok} onPress={() => finish(e)} style={{ flex: 1, marginRight: 8 }} />
                    <Button label="ABANDONNER" variant="ghost" onPress={() => setConfirmAbandon(e.id)} style={{ flex: 1 }} />
                  </View>
                  <FinishHint entry={e} now={now} />
                </>
              )}
            </ChallengeCard>
          ))}

          <Text style={styles.section}>Mes défis réussis ({wheelSuccessCount(entries)}/36)</Text>
          {succeeded.length === 0 ? <Text style={styles.empty}>Pas encore de défi réussi.</Text> : succeeded.map((e) => <MiniRow key={e.id} entry={e} />)}

          <Text style={styles.section}>Mes défis abandonnés</Text>
          {abandoned.length === 0 ? <Text style={styles.empty}>Aucun.</Text> : abandoned.map((e) => <MiniRow key={e.id} entry={e} />)}
        </ScrollView>
      </SafeAreaView>

      {celebrate && (
        <Celebration
          durationMs={7000}
          onDone={() => setCelebrate(null)}
          steps={[
            { title: 'BRAVO ! FÉLICITATIONS !', text: celebrate.bonus ? 'DÉFI BONUS ACCOMPLI !' : `DÉFI ${celebrate.count}/36 ACCOMPLI !` },
            { title: '+10 points', text: 'Prochain tirage disponible le mois prochain.' },
          ]}
        />
      )}
    </View>
  );
}

function ChallengeCard({ entry, children }: { entry: ChallengeEntry; children: React.ReactNode }) {
  const c = challengeById(entry.challengeId);
  if (!c) return null;
  return (
    <View style={[styles.card, c.bonus && styles.cardBonus]}>
      <Text style={styles.cardName}>{c.bonus ? '✨ Défi bonus' : `Défi n°${c.id}`}</Text>
      <Text style={styles.cardText}>{c.title}</Text>
      <Text style={styles.meta}>Durée : {c.duration}</Text>
      <Text style={styles.meta}>Objectif : le relever ({c.duration.toLowerCase()}), puis appuyer sur « DÉFI TERMINÉ ».</Text>
      {c.healthNotice && <Text style={styles.health}>{c.healthNotice}</Text>}
      <View style={{ marginTop: 12 }}>{children}</View>
    </View>
  );
}

function FinishHint({ entry, now }: { entry: ChallengeEntry; now: Date }) {
  const a = finishAvailability(entry, now, monthKey(now));
  if (a.ok) return <Text style={styles.small}>À accomplir avant la fin du mois.</Text>;
  if (a.reason === 'month_over') return null;
  const h = Math.floor(a.minutesLeft / 60);
  const m = a.minutesLeft % 60;
  return <Text style={styles.small}>Tu pourras valider ce défi dans {h > 0 ? `${h} h ` : ''}{m} min (6 h après l’avoir accepté), avant la fin du mois.</Text>;
}

function MiniRow({ entry }: { entry: ChallengeEntry }) {
  const c = challengeById(entry.challengeId);
  const date = entry.completedAt ? new Date(entry.completedAt).toLocaleDateString('fr-FR') : '';
  return (
    <View style={styles.mini}>
      <Text style={styles.miniText}>
        {c?.bonus ? '✨ ' : `${c?.id}. `}
        {c?.title}
      </Text>
      <Text style={styles.miniDate}>{entry.status === 'expired' ? `Non accompli · ${date}` : date}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  content: { padding: 20, paddingTop: 84, paddingBottom: 110 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: 12 },
  next: { marginTop: 14, fontSize: 15, color: colors.sageDark, fontWeight: '700', textAlign: 'center' },
  message: { marginTop: 16, fontSize: 15, lineHeight: 22, color: colors.text, backgroundColor: colors.beige, padding: 14, borderRadius: radius.md },
  section: { fontSize: 13, fontWeight: '900', color: colors.gold, marginTop: 26, marginBottom: 10, letterSpacing: 1, textTransform: 'uppercase' },
  empty: { fontSize: 14, color: colors.textMuted },
  card: { backgroundColor: '#FFFDF7', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.beigeDark, padding: 16, marginBottom: 12 },
  cardBonus: { borderColor: colors.gold, borderWidth: 2 },
  cardName: { fontSize: 13, fontWeight: '800', color: colors.sageDark },
  cardText: { fontSize: 17, lineHeight: 24, color: colors.text, marginTop: 6 },
  meta: { fontSize: 13, color: colors.textMuted, marginTop: 6, lineHeight: 18 },
  health: { fontSize: 13, color: colors.danger, marginTop: 8, lineHeight: 18 },
  row: { flexDirection: 'row' },
  small: { fontSize: 12, color: colors.textMuted, marginTop: 8, marginBottom: 8, lineHeight: 17 },
  mini: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.beige },
  miniText: { flex: 1, fontSize: 14, color: colors.text, marginRight: 8 },
  miniDate: { fontSize: 12, color: colors.textMuted },
});
