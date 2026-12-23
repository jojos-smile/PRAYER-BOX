import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { PrayerTimer } from '../components/PrayerTimer';
import { RoomChat } from '../components/RoomChat';
import { RoomHall } from '../components/RoomHall';
import { ClosingNotice, DepartureNotice, WarningNotice } from '../components/RoomNotices';
import { RoomBowlLook, RoomRules } from '../components/RoomOptions';
import { RoomPersonSheet } from '../components/RoomPersonSheet';
import { RoomSubjects } from '../components/RoomSubjects';
import { formatClock } from '../domain/bowl';
import { departures, MAX_WARNINGS, ROOM_MAX_MEMBERS, roomClock, RoomMember, RoomState, sanctionText, startBlocker } from '../domain/room';
import { ReportKind, rooms, useRoom } from '../lib/rooms';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

interface Target {
  id: string;
  name: string;
  kind: ReportKind;
  item: string | null;
  quote?: string;
}

/** Salon de prière : préparation des sujets, tirage, prière à tour de rôle, conclusion. */
export default function Salon() {
  useKeepAwake();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAppState();
  const me = session?.user.id ?? '';
  const { room, offset, gone, offline, refresh } = useRoom(id);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [options, setOptions] = useState(false);
  const [chat, setChat] = useState(false);
  const [target, setTarget] = useState<Target | null>(null);
  const [dragging, setDragging] = useState(false);

  // Une information s'efface seule.
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 5000);
    return () => clearTimeout(t);
  }, [note]);

  // Le bol réagit quand un papier y tombe.
  const total = room?.total ?? 0;
  const prevTotal = useRef(total);
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    if (total > prevTotal.current) setPulse((p) => p + 1);
    prevTotal.current = total;
  }, [total]);

  // Départs : chaque prénom s'affiche en grand pendant 5 secondes, l'un après l'autre.
  const known = useRef<RoomMember[]>([]);
  const [left, setLeft] = useState<string[]>([]);
  const members = room?.members;
  useEffect(() => {
    if (!members) return;
    const gone = departures(known.current, members, me);
    known.current = members;
    if (gone.length) setLeft((l) => [...l, ...gone]);
  }, [members, me]);
  const announced = left[0];
  useEffect(() => {
    if (!left.length) return;
    const t = setTimeout(() => setLeft((l) => l.slice(1)), 5000);
    return () => clearTimeout(t);
  }, [left]);

  const [warning, setWarning] = useState<number | null>(null);
  const [ejected, setEjected] = useState<{ until: string | null } | null>(null);

  // Messages non lus.
  const lastMessage = room?.messages[room.messages.length - 1];
  const [readId, setReadId] = useState<string | null>(null);
  useEffect(() => {
    if (chat && lastMessage) setReadId(lastMessage.id);
  }, [chat, lastMessage]);
  const unread = !!lastMessage && lastMessage.id !== readId && lastMessage.user_id !== me;

  // Horloge du chrono, seulement pendant une prière.
  const [now, setNow] = useState(() => Date.now());
  const ticking = !!room?.timer_started_at || !!room?.closing_at;
  useEffect(() => {
    if (!ticking) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [ticking]);
  const clock = roomClock(room?.timer_started_at ?? null, room?.seconds ?? 0, now, offset);

  /** Lance une action puis relit le salon ; affiche l'erreur éventuelle. */
  const run = useCallback(
    async (action: () => Promise<unknown>): Promise<boolean> => {
      setBusy(true);
      try {
        await action();
        setNote(null);
        await refresh();
        return true;
      } catch (e) {
        setNote((e as Error).message);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [refresh],
  );

  // Temps écoulé : la prière s'arrête d'elle-même (le serveur ignore les demandes en double).
  const lastTry = useRef(0);
  const currentId = room?.current?.id;
  useEffect(() => {
    if (!clock.over || !currentId || Date.now() - lastTry.current < 3000) return;
    lastTry.current = Date.now();
    rooms.finish(id, currentId).then(refresh, () => {});
  }, [clock.over, currentId, id, refresh, now]);

  // L'hôte est parti : le salon se ferme à la fin du compte à rebours.
  const closingIn = room?.closing_at ? Math.max(0, Math.ceil((Date.parse(room.closing_at) - now - offset) / 1000)) : null;
  useEffect(() => {
    if (closingIn === 0) refresh();
  }, [closingIn, now, refresh]);

  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (ejected) {
    return (
      <SafeAreaView style={[styles.root, styles.centered]}>
        <Text style={{ fontSize: 52 }}>🚪</Text>
        <Text style={styles.big}>Tu as été éjecté du salon pour propos inappropriés.</Text>
        <Text style={styles.soft}>{sanctionText(ejected.until)}</Text>
        <Button label="Retour" onPress={exit} style={{ marginTop: 20 }} />
      </SafeAreaView>
    );
  }
  if (gone) {
    return (
      <SafeAreaView style={[styles.root, styles.centered]}>
        <Text style={styles.big}>{gone}</Text>
        <Button label="Retour" onPress={exit} style={{ marginTop: 20 }} />
      </SafeAreaView>
    );
  }
  if (!room) {
    return (
      <SafeAreaView style={[styles.root, styles.centered]}>
        <ActivityIndicator color={colors.gold} />
        {offline && <Text style={styles.soft}>Pas de connexion au salon. Nouvel essai…</Text>}
        <Button label="Retour" variant="ghost" onPress={exit} style={{ marginTop: 24 }} />
      </SafeAreaView>
    );
  }

  const isHost = room.host_id === me;
  const self = room.members.find((m) => m.id === me);
  const nameOf = (uid: string | null) => (uid === me ? 'Toi' : (room.members.find((m) => m.id === uid)?.name ?? 'Quelqu’un'));
  const host = room.members.find((m) => m.id === room.host_id);
  const configure = (p: Partial<RoomState>) => run(() => rooms.configure({ ...room, ...p }));

  const leave = async () => {
    try {
      await rooms.leave(id);
      exit();
    } catch (e) {
      setLeaving(false);
      setNote((e as Error).message);
    }
  };

  const send = async (text: string) => {
    setBusy(true);
    try {
      const r = await rooms.send(id, text);
      if (r.ejected) {
        setEjected({ until: r.until ?? null });
        return true;
      }
      setNote(null);
      if (r.warning) setWarning(r.warning);
      await refresh();
      return !r.warning;
    } catch (e) {
      setNote((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const invite = () =>
    Share.share({
      message: `Rejoins mon salon de prière sur Prière Box 🙏\nOuvre l’application, onglet Invitation, « Rejoindre un salon de prière », puis tape le code : ${room.code}`,
    }).catch(() => {});

  return (
    <View style={styles.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.title}>Salon de prière</Text>
            <Text style={styles.sub}>
              {room.members.length}/{ROOM_MAX_MEMBERS} personnes{isHost ? ' · tu es l’hôte' : host ? ` · hôte : ${host.name}` : ''}
            </Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => setLeaving(true)} hitSlop={8} style={styles.leave}>
            <Text style={styles.leaveText}>Quitter le salon</Text>
          </Pressable>
        </View>

        {leaving && (
          <View style={styles.confirm}>
            <Text style={styles.confirmText}>
              Quitter le salon ?{room.phase !== 'termine' ? ' Tes sujets non priés seront retirés.' : ''}
              {isHost && room.members.length > 1 && room.phase !== 'termine' ? ' Le salon se fermera pour tout le monde 30 secondes après.' : ''}
            </Text>
            <View style={{ flexDirection: 'row' }}>
              <Button label="Quitter" onPress={leave} style={{ backgroundColor: colors.danger, flex: 1 }} />
              <Button label="Rester" variant="ghost" onPress={() => setLeaving(false)} style={{ flex: 1, marginLeft: 8 }} />
            </View>
          </View>
        )}
        {(note || offline) && (
          <Text accessibilityRole="alert" style={styles.note}>
            {note ?? 'Connexion perdue. Nouvel essai…'}
          </Text>
        )}

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} enabled={!chat} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" scrollEnabled={!dragging}>
            {room.phase !== 'termine' && (
              <RoomHall
                room={room}
                me={me}
                width={Math.min(width - 32, 420)}
                offset={offset}
                revealed={clock.started}
                pulse={pulse}
                onMember={(m) => setTarget({ id: m.id, name: m.name, kind: 'personne', item: null })}
                onEmpty={room.phase === 'preparation' ? invite : undefined}
              />
            )}

            {host?.host_away && !isHost && (
              <View style={styles.box}>
                <Text style={styles.soft}>{host.name} ne répond plus. Tu peux prendre le relais pour continuer.</Text>
                <Button label="Devenir l’hôte" variant="ghost" onPress={() => run(() => rooms.takeHost(id))} style={{ marginTop: 8 }} />
              </View>
            )}

            {room.phase === 'preparation' && (
              <>
                <View style={styles.codeBox}>
                  <View>
                    <Text style={styles.codeLabel}>Code du salon</Text>
                    <Text selectable style={styles.code}>
                      {room.code}
                    </Text>
                  </View>
                  {room.members.length < ROOM_MAX_MEMBERS ? <Button label="Inviter" onPress={invite} /> : <Text style={styles.sub}>Salon plein</Text>}
                </View>

                <RoomSubjects
                  room={room}
                  locked={room.mode === 'individuel' && !!self?.ready}
                  onSave={(sid, text) => run(() => rooms.saveSubject(id, sid, text))}
                  onDelete={(sid) => run(() => rooms.deleteSubject(id, sid))}
                  onDragging={setDragging}
                />

                {room.mode === 'individuel' && (
                  <Button
                    label={self?.ready ? '✅ Prêt (toucher pour modifier)' : 'Je suis prêt'}
                    variant={self?.ready ? 'ghost' : 'sage'}
                    disabled={busy}
                    onPress={() => run(() => rooms.ready(id, !self?.ready))}
                    style={styles.wide}
                  />
                )}

                {isHost ? (
                  <>
                    <Button label="🟢 Donner le feu vert" disabled={busy || !!startBlocker(room)} onPress={() => run(() => rooms.start(id))} style={styles.wide} />
                    <Text style={styles.soft}>{startBlocker(room) ?? 'Après le feu vert, les sujets ne seront plus modifiables.'}</Text>
                    <Pressable accessibilityRole="button" accessibilityState={{ expanded: options }} onPress={() => setOptions((o) => !o)} style={{ padding: 10 }}>
                      <Text style={styles.link}>{options ? 'Masquer les réglages' : 'Changer le bol, le tirage ou la durée'}</Text>
                    </Pressable>
                    {options && (
                      <View style={{ alignSelf: 'stretch' }}>
                        <RoomBowlLook container={room.container} color={room.color} onChange={configure} />
                        <RoomRules mode={room.mode} seconds={room.seconds} onChange={configure} />
                      </View>
                    )}
                  </>
                ) : (
                  <Text style={styles.soft}>{startBlocker(room) ?? `En attente du feu vert de ${host?.name ?? 'l’hôte'}.`}</Text>
                )}
              </>
            )}

            {room.phase === 'priere' && (
              <>
                {!room.current &&
                  (room.mode === 'commun' || isHost ? (
                    <>
                      <Pressable
                        accessibilityRole="button"
                        disabled={busy}
                        onPress={() => run(() => rooms.draw(id))}
                        style={({ pressed }) => [styles.prayer, pressed && { transform: [{ scale: 0.96 }] }]}
                      >
                        <Text style={styles.prayerText}>PRIÈRE</Text>
                      </Pressable>
                      <Text style={styles.soft}>
                        {room.mode === 'commun' ? 'Chacun peut toucher « Prière » : un sujet sortira du bol.' : 'Touche « Prière » : un des bols va s’avancer.'}
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.soft}>En attente de {host?.name ?? 'l’hôte'}, qui lance la prière.</Text>
                  ))}

                {room.current && (
                  <>
                    {room.mode === 'commun' && <Text style={styles.who}>{room.drawn_by === me ? 'Tu as touché « Prière »' : `${nameOf(room.drawn_by)} a touché « Prière »`}</Text>}
                    <Animated.View key={room.current.id} entering={FadeInDown.delay(room.mode === 'individuel' ? 1400 : 300).duration(600)} style={styles.paper}>
                      <Text style={styles.paperText}>{room.current.text}</Text>
                      <View style={styles.paperFoot}>
                        <Text style={styles.paperAuthor}>{room.current.author_id === me ? 'Ton sujet' : `Sujet de ${room.current.author_name ?? 'quelqu’un'}`}</Text>
                        {room.current.author_id !== me && (
                          <Pressable
                            accessibilityRole="button"
                            hitSlop={8}
                            onPress={() =>
                              setTarget({ id: room.current!.author_id, name: room.current!.author_name ?? 'Cette personne', kind: 'sujet', item: room.current!.id, quote: room.current!.text })
                            }
                          >
                            <Text style={styles.report}>Signaler</Text>
                          </Pressable>
                        )}
                      </View>
                    </Animated.View>

                    {!room.prayer_id && (
                      <>
                        <Button label="⏱ Lancer le chrono et la fléchette" disabled={busy} onPress={() => run(() => rooms.spin(id))} style={styles.wide} />
                        <Text style={styles.soft}>La fléchette désignera la personne qui prie.</Text>
                      </>
                    )}
                    {room.prayer_id && !clock.started && <Text style={styles.big}>{room.mode === 'commun' ? 'La fléchette tourne…' : 'Un bol s’avance…'}</Text>}
                    {room.prayer_id && clock.started && (
                      <Animated.View entering={FadeIn} style={{ alignItems: 'center', alignSelf: 'stretch' }}>
                        <Text style={styles.big}>{room.prayer_id === me ? 'C’est à toi de prier 🙏' : `${nameOf(room.prayer_id)} prie pour ce sujet 🙏`}</Text>
                        {room.seconds > 0 ? (
                          <PrayerTimer secondsLeft={clock.left} totalSeconds={room.seconds} size={170} />
                        ) : (
                          <Text style={styles.free}>{formatClock(clock.elapsed)}</Text>
                        )}
                        {(room.prayer_id === me || isHost) && (
                          <Button label="AMEN, PRIÈRE TERMINÉE" disabled={busy} onPress={() => run(() => rooms.finish(id, room.current!.id))} style={styles.wide} />
                        )}
                        {isHost && room.mode === 'commun' && room.members.length > 1 && (
                          <Pressable accessibilityRole="button" onPress={() => run(() => rooms.spin(id))} style={{ padding: 10 }}>
                            <Text style={styles.link}>Relancer la fléchette</Text>
                          </Pressable>
                        )}
                      </Animated.View>
                    )}
                  </>
                )}
                <Text style={styles.soft}>
                  {room.total - room.remaining}/{room.total} sujets priés
                </Text>
                {isHost && !room.current && (
                  <Pressable accessibilityRole="button" onPress={() => run(() => rooms.conclude(id))} style={{ padding: 10 }}>
                    <Text style={styles.link}>Passer à la conclusion</Text>
                  </Pressable>
                )}
              </>
            )}

            {room.phase === 'conclusion' && (
              <View style={styles.box}>
                <Text style={styles.concl}>CONCLURE LA SESSION</Text>
                {room.closer_id ? (
                  <>
                    <Text style={styles.big}>{room.closer_id === me ? 'Tu pries pour conclure 🙏' : `${nameOf(room.closer_id)} prie pour conclure 🙏`}</Text>
                    {(isHost || room.closer_id === me) && <Button label="AMEN, TERMINER LA SESSION" disabled={busy} onPress={() => run(() => rooms.end(id))} style={styles.wide} />}
                  </>
                ) : (
                  <>
                    <Text style={styles.soft}>Une personne prie pour terminer ce temps ensemble.</Text>
                    <Button label="Je prie pour conclure" disabled={busy} onPress={() => run(() => rooms.closePrayer(id))} style={styles.wide} />
                  </>
                )}
              </View>
            )}

            {room.phase === 'termine' && (
              <View style={[styles.box, { marginTop: 60 }]}>
                <Text style={styles.concl}>GLOIRE À DIEU !</Text>
                <Text style={styles.verse}>« Car là où deux ou trois sont assemblés en mon nom, je suis au milieu d’eux. »{'\n'}Matthieu 18:20</Text>
                <Text style={styles.soft}>La session est terminée. Les sujets et les messages du salon ont été effacés.</Text>
                <Button label="Quitter le salon" onPress={leave} style={styles.wide} />
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        {room.phase !== 'termine' && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Ouvrir le chat${unread ? ', nouveau message' : ''}`} onPress={() => setChat(true)} style={[styles.chatBar, { paddingBottom: insets.bottom + 12 }]}>
            <Text style={{ fontSize: 20 }}>💬</Text>
            <Text numberOfLines={1} style={styles.chatText}>
              {lastMessage ? `${lastMessage.user_id === me ? 'Toi' : (lastMessage.name ?? '')} : ${lastMessage.text}` : 'Écrire au salon…'}
            </Text>
            {unread && <View style={styles.dot} />}
          </Pressable>
        )}
      </SafeAreaView>

      {chat && room.phase !== 'termine' && (
        <RoomChat
          messages={room.messages}
          me={me}
          bottom={insets.bottom}
          notice={note}
          onSend={send}
          onMessage={(m) => setTarget({ id: m.user_id, name: m.name ?? 'Cette personne', kind: 'message', item: m.id, quote: m.text })}
          onClose={() => setChat(false)}
        />
      )}
      {target && (
        <RoomPersonSheet
          name={target.name}
          quote={target.quote}
          canKick={isHost && room.members.some((m) => m.id === target.id)}
          bottom={insets.bottom}
          onReport={async (reason) => {
            const t = target;
            setTarget(null);
            if (await run(() => rooms.report(id, t.id, t.kind, t.item, reason))) setNote('Merci, ton signalement est envoyé. Tu peux aussi bloquer cette personne.');
          }}
          onBlock={async () => {
            const t = target;
            setTarget(null);
            if (await run(() => rooms.block(t.id))) setNote(`${t.name} est bloqué. Ses messages ne s’affichent plus.`);
          }}
          onKick={() => {
            run(() => rooms.kick(id, target.id));
            setTarget(null);
          }}
          onClose={() => setTarget(null)}
        />
      )}
      {announced && closingIn === null && <DepartureNotice key={`${announced}-${left.length}`} name={announced} />}
      {warning !== null && <WarningNotice count={warning} max={MAX_WARNINGS} onClose={() => setWarning(null)} />}
      {closingIn !== null && <ClosingNotice seconds={closingIn} onLeave={leave} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  centered: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  title: { fontSize: 20, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, color: colors.textMuted },
  leave: { borderWidth: 1, borderColor: colors.danger, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7, marginLeft: 8 },
  leaveText: { color: colors.danger, fontSize: 13, fontWeight: '700' },
  confirm: { backgroundColor: colors.beige, borderRadius: radius.md, padding: 14, marginHorizontal: 16, marginBottom: 8 },
  confirmText: { fontSize: 15, lineHeight: 21, color: colors.text, marginBottom: 10 },
  note: { backgroundColor: colors.goldLight, color: colors.text, fontSize: 14, lineHeight: 20, textAlign: 'center', paddingVertical: 8, paddingHorizontal: 16 },
  content: { alignItems: 'center', padding: 16, paddingBottom: 40 },
  codeBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch', backgroundColor: colors.beige, borderRadius: radius.md, padding: 14, marginTop: 12 },
  codeLabel: { fontSize: 12, color: colors.textMuted },
  code: { fontSize: 26, fontWeight: '900', letterSpacing: 4, color: colors.text },
  wide: { alignSelf: 'stretch', marginTop: 16 },
  soft: { fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center', marginTop: 10 },
  link: { fontSize: 14, color: colors.sageDark, fontWeight: '700', textDecorationLine: 'underline', textAlign: 'center' },
  box: { alignSelf: 'stretch', alignItems: 'center', marginTop: 12 },
  prayer: { width: 130, height: 130, borderRadius: 65, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', marginTop: 16, elevation: 6, shadowColor: colors.gold, shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 4 } },
  prayerText: { color: colors.white, fontSize: 23, fontWeight: '900', letterSpacing: 2 },
  who: { fontSize: 14, fontWeight: '700', color: colors.sageDark, marginTop: 12 },
  paper: { alignSelf: 'stretch', backgroundColor: '#FFFDF7', borderRadius: radius.md, borderWidth: 1, borderColor: colors.beigeDark, padding: 16, marginTop: 12 },
  paperText: { fontSize: 20, lineHeight: 28, fontStyle: 'italic', color: colors.text },
  paperFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  paperAuthor: { fontSize: 13, fontWeight: '700', color: colors.sageDark },
  report: { fontSize: 12, color: colors.textMuted, textDecorationLine: 'underline' },
  big: { fontSize: 19, lineHeight: 26, fontWeight: '800', color: colors.text, textAlign: 'center', marginVertical: 14 },
  free: { fontSize: 44, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  concl: { fontSize: 22, fontWeight: '900', letterSpacing: 1, color: colors.gold, textAlign: 'center' },
  verse: { fontSize: 17, lineHeight: 26, fontStyle: 'italic', color: colors.text, textAlign: 'center', marginTop: 16 },
  chatBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.beigeDark, backgroundColor: colors.white },
  chatText: { flex: 1, marginLeft: 10, fontSize: 15, color: colors.textMuted },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.danger },
});
