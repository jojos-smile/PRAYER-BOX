import { router, useFocusEffect } from 'expo-router';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppBackground, isDarkTop } from '../../components/AppBackground';
import { Button } from '../../components/Button';
import { RoomCharter } from '../../components/RoomCharter';
import { InviteHero } from '../../components/InviteHero';
import { RoomRules } from '../../components/RoomOptions';
import { normalizeRoomCode, ROOM_CODE_LENGTH, ROOM_MAX_MEMBERS, RoomMode, sanctionText } from '../../domain/room';
import { RoomHome, rooms } from '../../lib/rooms';
import { useAppState } from '../../state/AppState';
import { colors, radius } from '../../theme';

const openRoom = (id: string) => router.push({ pathname: '/salon', params: { id } });

/** Onglet « Invitation » : rejoindre un salon avec un code, ou créer le sien et inviter 6 personnes. */
export default function Invitation() {
  const { settings, ensureProfileOnline } = useAppState();
  const [home, setHome] = useState<RoomHome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<RoomMode>('commun');
  const [seconds, setSeconds] = useState(180);
  const [busy, setBusy] = useState(false);
  const [charter, setCharter] = useState(false);

  /** « Réessayer » relance ce qui a échoué. */
  const retry = useRef<() => Promise<void>>(async () => {});

  const load = useCallback(async () => {
    try {
      setHome(await rooms.home());
      setError(null);
    } catch (e) {
      retry.current = load;
      setError((e as Error).message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const run = async (action: () => Promise<void>, onError = setError) => {
    if (busy) return;
    setBusy(true);
    onError(null);
    retry.current = action;
    try {
      await action();
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const join = () =>
    run(async () => {
      await ensureProfileOnline();
      const r = await rooms.join(code);
      if (r.id) {
        setCode('');
        openRoom(r.id);
      } else setJoinError(r.error ?? 'Impossible de rejoindre ce salon.');
    }, setJoinError);

  const create = () =>
    run(async () => {
      await ensureProfileOnline();
      // Bol neutre et blanc au départ ; l'hôte change sa forme et sa couleur dans le salon.
      openRoom(await rooms.create(mode, seconds, 'bol', 'blanc'));
    });

  const accept = () =>
    run(async () => {
      await rooms.acceptTerms();
      await load();
    });

  const light = isDarkTop(settings.background) && { color: '#FFFFFF' };

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, light]}>Invitation</Text>
          <Text style={[styles.subtitle, light]}>Prie avec tes proches, jusqu’à {ROOM_MAX_MEMBERS} personnes dans un salon.</Text>

          <InviteHero />

          {error && (
            <View style={styles.card}>
              <Text style={styles.error}>{error}</Text>
              <Button label="Réessayer" variant="ghost" disabled={busy} onPress={() => run(() => retry.current())} />
            </View>
          )}
          {!home && !error && <ActivityIndicator color={colors.gold} style={{ marginTop: 40 }} />}

          {home && !home.terms && (
            <View style={styles.card}>
              <Text style={styles.h}>La charte des salons</Text>
              <RoomCharter />
              <Button label="J’accepte la charte" disabled={busy} onPress={accept} style={{ marginTop: 8 }} />
            </View>
          )}

          {home?.terms && home.sanction && (
            <View style={[styles.card, { borderColor: colors.danger }]}>
              <Text style={styles.h}>Accès aux salons suspendu</Text>
              <Text style={styles.p}>Tu as été éjecté pour propos inappropriés. {sanctionText(home.sanction.until)}</Text>
            </View>
          )}

          {home?.terms && !home.sanction && (
            <>
              {home.room_id && (
                <View style={[styles.card, styles.current]}>
                  <Text style={styles.h}>Ton salon est ouvert</Text>
                  <Button label="Revenir dans le salon" onPress={() => openRoom(home.room_id!)} />
                  <Text style={styles.small}>Rejoindre ou créer un autre salon te fera quitter celui-ci.</Text>
                </View>
              )}

              <Card delay={80}>
                <Text style={styles.h}>Rejoindre un salon de prière</Text>
                <Text style={styles.p}>Tape le code donné par la personne qui t’invite.</Text>
                <TextInput
                  value={code}
                  onChangeText={(t) => {
                    setCode(normalizeRoomCode(t));
                    setJoinError(null);
                  }}
                  placeholder="CODE"
                  placeholderTextColor={colors.beigeDark}
                  accessibilityLabel="Code du salon"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  style={styles.code}
                />
                {joinError && (
                  <Text accessibilityRole="alert" style={styles.error}>
                    {joinError}
                  </Text>
                )}
                <Button label="Rejoindre" variant="sage" disabled={busy || code.length < ROOM_CODE_LENGTH} onPress={join} />
              </Card>

              <Card delay={220}>
                <Text style={styles.h}>Créer mon salon et inviter</Text>
                <Text style={styles.p}>Tu seras l’hôte. Invite jusqu’à {ROOM_MAX_MEMBERS - 1} personnes : elles doivent avoir installé Prière Box.</Text>
                <RoomRules
                  mode={mode}
                  seconds={seconds}
                  onChange={(p) => {
                    if (p.mode) setMode(p.mode);
                    if (p.seconds !== undefined) setSeconds(p.seconds);
                  }}
                />
                <Breathing>
                  <Button label="Créer le salon" disabled={busy} onPress={create} style={{ marginTop: 8 }} />
                </Breathing>
              </Card>

              {home.blocked.length > 0 && (
                <View style={styles.card}>
                  <Text style={styles.h}>Personnes bloquées</Text>
                  {home.blocked.map((b) => (
                    <View key={b.id} style={styles.blocked}>
                      <Text style={styles.blockedName}>{b.name}</Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Débloquer ${b.name}`}
                        hitSlop={8}
                        onPress={() =>
                          run(async () => {
                            await rooms.unblock(b.id);
                            await load();
                          })
                        }
                      >
                        <Text style={styles.link}>Débloquer</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}

              <Pressable accessibilityRole="button" onPress={() => setCharter((c) => !c)} style={{ padding: 10, alignSelf: 'center' }}>
                <Text style={[styles.link, light]}>{charter ? 'Masquer la charte' : 'Relire la charte des salons'}</Text>
              </Pressable>
              {charter && (
                <View style={styles.card}>
                  <RoomCharter />
                </View>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

/** Carte qui glisse à sa place à l'ouverture. */
function Card({ delay, children }: { delay: number; children: ReactNode }) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).springify().damping(14)} style={styles.card}>
      {children}
    </Animated.View>
  );
}

/** Bouton qui respire doucement pour attirer l'œil. */
function Breathing({ children }: { children: ReactNode }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [t]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + t.value * 0.035 }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  content: { padding: 20, paddingTop: 84, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 14, lineHeight: 20, color: colors.textMuted, marginTop: 4, marginBottom: 16 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.beigeDark, padding: 16, marginBottom: 14 },
  current: { borderColor: colors.gold, borderWidth: 2 },
  h: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 8 },
  p: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  small: { fontSize: 12, color: colors.textMuted, marginTop: 8, textAlign: 'center' },
  code: { borderWidth: 1.5, borderColor: colors.beigeDark, borderRadius: radius.md, paddingVertical: 12, marginVertical: 12, fontSize: 28, fontWeight: '800', letterSpacing: 8, textAlign: 'center', color: colors.text },
  error: { color: colors.danger, fontSize: 15, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  blocked: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  blockedName: { fontSize: 15, color: colors.text },
  link: { fontSize: 14, color: colors.sageDark, fontWeight: '700', textDecorationLine: 'underline' },
});
