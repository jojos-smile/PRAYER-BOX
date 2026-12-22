import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { BrokenChain, FireBall, StoneToFleshHeart } from '../../components/NewBirthIcons';
import { StarCross } from '../../components/StarCross';
import { AppBackground, isDarkTop } from '../../components/AppBackground';
import { AvatarConfig } from '../../domain/avatar';
import { daysInMonth, dayKey } from '../../domain/dates';
import { canEditDay, monthHalves, monthSummary, TRACKER_ACTIONS, trackerKey } from '../../domain/tracker';
import { readJSON, writeJSON } from '../../storage/kv';
import { useAppState } from '../../state/AppState';
import { colors, radius } from '../../theme';

const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
// Avatar de JYV : homme, peau marron clair, cheveux courts, petite barbe.
const JYV_AVATAR: AvatarConfig = { sex: 'homme', skin: 'noire', hair: 'court', hairColor: 'noir', beard: 'courte' };
const JYV_SKIN = '#9C6644';
const JYV_MESSAGE =
  'Bonjour à toi,\nBienvenue dans mon suivi. Il s’agit d’un tableau qui peut vous aider à rester focus sur le Seigneur. Vous pouvez l’utiliser au quotidien et suivre votre avancée sans jugement et sans vous mettre la pression. Les oublis peuvent arriver et ce n’est pas grave !\nSoyez bénis dans le Seigneur Jésus. Amen.\nVotre frère JYV';
const CELL = 36;
const GOLD_CROSS = '#E8B500';

// Le message de JYV n'apparaît qu'une fois par session d'utilisation.
let jyvShownThisSession = false;

type View3 = { kind: 'years' } | { kind: 'months'; year: number } | { kind: 'table'; year: number; month: number };

/** Onglet « Ma journée » : suivi annuel et mensuel, sans pression. */
export default function Journee() {
  const { session, profile, trackerChecks, toggleTracker, settings } = useAppState();
  const uid = session?.user.id ?? 'anon';
  const lastKey = `u:${uid}:journee.v1`;
  const now = new Date();
  const [view, setView] = useState<View3>(() => {
    const last = readJSON<{ year: number; month: number } | null>(lastKey, null);
    return last ? { kind: 'table', ...last } : { kind: 'years' };
  });
  const [showJyv, setShowJyv] = useState(!jyvShownThisSession);
  const [notice, setNotice] = useState<string | null>(null);
  const [justChecked, setJustChecked] = useState<string | null>(null);

  useEffect(() => {
    if (!showJyv) return;
    jyvShownThisSession = true;
  }, [showJyv]);

  useEffect(() => {
    if (view.kind === 'table') writeJSON(lastKey, { year: view.year, month: view.month });
  }, [view, lastKey]);

  // Années proposées : de la création du compte à l'année en cours (passage automatique à la nouvelle année).
  const firstYear = Math.min(profile ? new Date(profile.createdAt).getFullYear() : now.getFullYear(), now.getFullYear());
  const years = Array.from({ length: now.getFullYear() - firstYear + 1 }, (_, i) => firstYear + i);

  const onCell = (year: number, month: number, d: number, actionId: string) => {
    const r = toggleTracker(new Date(year, month - 1, d), actionId);
    if (r.ok) setJustChecked(r.checked ? trackerKey(dayKey(new Date(year, month - 1, d)), actionId) : null);
    if (r.ok) setNotice(null);
    else setNotice(r.reason === 'future' ? 'Les jours à venir ne peuvent pas encore être cochés.' : 'Tu peux cocher aujourd’hui, hier et avant-hier seulement (72 heures). Ce jour est trop ancien.');
  };

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.title, isDarkTop(settings.background) && { color: '#FFFFFF' }]}>Ma journée</Text>

          {view.kind === 'years' && (
            <>
              <Text style={styles.subtitle}>Choisis l’année.</Text>
              <View style={styles.grid}>
                {years.map((y) => (
                  <Pressable key={y} accessibilityRole="button" onPress={() => setView({ kind: 'months', year: y })} style={styles.tile}>
                    <Text style={styles.tileText}>{y}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}

          {view.kind === 'months' && (
            <>
              <Back label="Années" onPress={() => setView({ kind: 'years' })} />
              <Text style={styles.subtitle}>{view.year} · choisis le mois.</Text>
              <View style={styles.grid}>
                {MONTHS.map((m, i) => {
                  const future = new Date(view.year, i, 1) > now;
                  return (
                    <Pressable
                      key={m}
                      accessibilityRole="button"
                      disabled={future}
                      onPress={() => setView({ kind: 'table', year: view.year, month: i + 1 })}
                      style={[styles.tile, styles.monthTile, future && { opacity: 0.35 }]}
                    >
                      <Text style={styles.tileText}>{m}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}

          {view.kind === 'table' && (
            <>
              <Back label={`${view.year} · mois`} onPress={() => setView({ kind: 'months', year: view.year })} />
              <Text style={styles.monthTitle}>
                {MONTHS[view.month - 1]} {view.year}
              </Text>
              {notice && <Text style={styles.notice}>{notice}</Text>}
              {monthHalves(daysInMonth(view.year, view.month)).map((days, k) => (
                <View key={k} style={styles.tableWrap}>
                  <Text style={styles.half}>{k === 0 ? 'Du 1er au 15' : `Du 16 au ${days[days.length - 1]}`}</Text>
                  <View style={{ flexDirection: 'row' }}>
                    <View>
                      <View style={[styles.labelCell, styles.headCell]} />
                      {TRACKER_ACTIONS.map((a) => (
                        <View key={a.id} style={styles.labelCell}>
                          <Text style={styles.labelText} numberOfLines={2}>
                            {a.label}
                          </Text>
                        </View>
                      ))}
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator>
                      <View>
                        <View style={{ flexDirection: 'row' }}>
                          {days.map((d) => {
                            const isToday = dayKey(new Date(view.year, view.month - 1, d)) === dayKey(now);
                            return (
                              <View key={d} style={[styles.cell, styles.headCell, isToday && styles.today]}>
                                <Text style={[styles.dayNum, isToday && { color: colors.white }]}>{d}</Text>
                              </View>
                            );
                          })}
                        </View>
                        {TRACKER_ACTIONS.map((a) => (
                          <View key={a.id} style={{ flexDirection: 'row' }}>
                            {days.map((d) => {
                              const date = new Date(view.year, view.month - 1, d);
                              const key = trackerKey(dayKey(date), a.id);
                              const on = trackerChecks.has(key);
                              const future = date > now;
                              // Au-delà des 72 h : case grisée, croix passée en blanc (consultation seulement).
                              const expired = !future && !canEditDay(date, now).ok;
                              return (
                                <Pressable
                                  key={d}
                                  accessibilityRole="checkbox"
                                  accessibilityLabel={`${a.label}, ${d} ${MONTHS[view.month - 1]}`}
                                  accessibilityState={{ checked: on, disabled: future || expired }}
                                  onPress={() => onCell(view.year, view.month, d, a.id)}
                                  style={[styles.cell, on && styles.cellOn, future && styles.cellFuture, expired && styles.cellExpired]}
                                >
                                  {on && <StarCross color={expired ? '#FFFFFF' : GOLD_CROSS} burst={justChecked === key} />}
                                </Pressable>
                              );
                            })}
                          </View>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                </View>
              ))}

              <Text style={styles.hint}>
                Chaque croix jaune rapporte 1 point (9 maximum par jour). Touche à nouveau une case pour retirer la croix. Les cases grises sont passées (plus de 72 heures) : tu y vois tes anciennes croix en blanc.{'\n'}
                Proclamation : par exemple « Je proclame ma réussite », « Je proclame la fidélité de Dieu ».
              </Text>

              <View style={styles.legend}>
                <Text style={styles.legendTitle}>
                  NOUVELLE NAISSANCE <Text style={styles.legendSteps}>en 3 étapes</Text>
                </Text>
                <View style={styles.legendRow}>
                  <StoneToFleshHeart />
                  <Text style={[styles.legendText, styles.legendRowText]}>
                    <Text style={styles.legendStrong}>1. La repentance : </Text>
                    c’est réaliser qu’on a péché contre un Dieu juste et saint. Se détourner de cette ancienne façon de vivre pour se tourner vers Dieu (confesser, renoncer, réparer si possible, pardonner).
                  </Text>
                </View>
                <View style={styles.legendRow}>
                  <BrokenChain />
                  <Text style={[styles.legendText, styles.legendRowText]}>
                    <Text style={styles.legendStrong}>2. Baptême d’eau par immersion totale : </Text>
                    on meurt avec Christ dans le baptême d’eau et on ressuscite avec Christ. Là, on est lavé de ses péchés, on est ouvert à Dieu.
                  </Text>
                </View>
                <View style={styles.legendRow}>
                  <FireBall />
                  <Text style={[styles.legendText, styles.legendRowText]}>
                    <Text style={styles.legendStrong}>3. Baptême du Saint-Esprit : </Text>
                    manifestation directe par le parler en langue.
                  </Text>
                </View>
                <Text style={styles.legendNote}>
                  <Text style={styles.legendStrong}>NB : </Text>
                  pour en savoir plus, rapproche-toi de personnes qui aiment Jésus, mûres dans la foi et ayant elles-mêmes vécu ce processus de la nouvelle naissance.
                </Text>
              </View>

              <Text style={styles.section}>Mon mois en résumé</Text>
              {monthSummary(trackerChecks, view.year, view.month, now).map((s) => (
                <View key={s.id} style={styles.statRow}>
                  <Text style={styles.statLabel}>{s.label}</Text>
                  <View style={styles.bar}>
                    <View style={[styles.barFill, { width: `${s.percent}%` }]} />
                  </View>
                  <Text style={styles.statValue}>
                    {s.days} j · {s.percent} %
                  </Text>
                </View>
              ))}
              <Text style={styles.small}>Pourcentage calculé sur les jours déjà écoulés du mois. Aucun classement entre utilisateurs.</Text>
            </>
          )}
        </ScrollView>
      </SafeAreaView>

      {showJyv && (
        <Animated.View entering={FadeIn.duration(500)} exiting={FadeOut.duration(400)} style={styles.jyvOverlay}>
          <View style={styles.jyvCard}>
            <Animated.View entering={ZoomIn.springify().damping(10).delay(200)}>
              <Avatar config={JYV_AVATAR} size={84} skinColor={JYV_SKIN} />
            </Animated.View>
            <Text style={styles.jyvText}>{JYV_MESSAGE}</Text>
            <Button label="J’ai compris" onPress={() => setShowJyv(false)} style={{ marginTop: 18, alignSelf: 'stretch' }} />
          </View>
        </Animated.View>
      )}
    </View>
  );
}

function Back({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={10} style={{ paddingVertical: 6 }}>
      <Text style={{ fontSize: 15, color: colors.textMuted }}>‹ {label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  content: { padding: 20, paddingTop: 84, paddingBottom: 110 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: 8 },
  subtitle: { fontSize: 15, color: colors.textMuted, marginVertical: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: { width: '48%', backgroundColor: colors.beige, borderRadius: radius.lg, paddingVertical: 22, alignItems: 'center', marginBottom: 12 },
  monthTile: { width: '31%', paddingVertical: 16 },
  tileText: { fontSize: 16, fontWeight: '800', color: colors.text },
  monthTitle: { fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 4, marginBottom: 8 },
  notice: { fontSize: 14, color: colors.danger, marginBottom: 8 },
  tableWrap: { marginTop: 12, marginBottom: 6, backgroundColor: '#EEF0F3', borderRadius: radius.lg, padding: 10, borderWidth: 1, borderColor: '#DDE1E6', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  half: { fontSize: 13, fontWeight: '800', color: colors.sageDark, marginBottom: 6 },
  labelCell: { width: 112, height: CELL, justifyContent: 'center', paddingRight: 6, borderBottomWidth: 1, borderBottomColor: '#DDE1E6' },
  labelText: { fontSize: 11.5, color: colors.text, fontWeight: '600' },
  headCell: { height: 28, borderBottomWidth: 0 },
  cell: { width: CELL, height: CELL, borderWidth: 1, borderColor: '#D3D7DD', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, marginLeft: -1, marginTop: -1 },
  cellOn: { backgroundColor: '#FFF6D6' },
  cellFuture: { backgroundColor: '#E4E7EB' },
  cellExpired: { backgroundColor: '#B7BDC5', borderColor: '#A3AAB3' },
  cross: { fontSize: 20, fontWeight: '900', color: GOLD_CROSS },
  today: { backgroundColor: colors.gold, borderRadius: 8 },
  dayNum: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  hint: { fontSize: 13, lineHeight: 19, color: colors.textMuted, marginTop: 10 },
  legend: { marginTop: 18, backgroundColor: colors.beige, borderRadius: radius.lg, padding: 16, borderLeftWidth: 4, borderLeftColor: colors.gold },
  legendTitle: { fontSize: 14, fontWeight: '900', color: colors.text, marginBottom: 6 },
  legendText: { fontSize: 14, lineHeight: 21, color: colors.text, marginTop: 6 },
  legendStrong: { fontWeight: '800' },
  legendSteps: { fontSize: 13, fontWeight: '700', color: colors.sageDark },
  legendNote: { fontSize: 13, lineHeight: 19, color: colors.textMuted, fontStyle: 'italic', marginTop: 14 },
  legendRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  legendRowText: { flex: 1, marginTop: 0, marginLeft: 10 },
  section: { fontSize: 13, fontWeight: '900', color: colors.gold, marginTop: 24, marginBottom: 10, letterSpacing: 1, textTransform: 'uppercase' },
  statRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  statLabel: { width: 130, fontSize: 13, color: colors.text },
  bar: { flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.beige, overflow: 'hidden', marginHorizontal: 8 },
  barFill: { height: 10, backgroundColor: colors.sage },
  statValue: { width: 76, fontSize: 12, color: colors.textMuted, textAlign: 'right', fontVariant: ['tabular-nums'] },
  small: { fontSize: 12, color: colors.textMuted, marginTop: 8, textAlign: 'center' },
  jyvOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,253,245,0.94)', alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 20 },
  jyvCard: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 22, alignItems: 'center', borderWidth: 1.5, borderColor: colors.goldLight },
  jyvText: { fontSize: 15.5, lineHeight: 23, color: colors.text, marginTop: 14, textAlign: 'center' },
});
