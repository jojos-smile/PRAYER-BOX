import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { ROOM_MAX_SUBJECTS_EACH, RoomState } from '../domain/room';
import { countWords, isValidSubjectText, MAX_SUBJECT_WORDS } from '../domain/words';
import { colors, radius } from '../theme';
import { Button } from './Button';

/** Distance vers le haut à partir de laquelle le papier est considéré comme glissé dans le bol. */
const DROP_DISTANCE = 70;

/** Écrire ses sujets (7 au maximum) et les glisser dans le bol ; les modifier avant le feu vert. */
export function RoomSubjects({ room, locked, onSave, onDelete, onDragging }: {
  room: RoomState;
  /** « Prêt » a été touché : les sujets ne bougent plus. */
  locked: boolean;
  onSave: (id: string | null, text: string) => Promise<boolean>;
  onDelete: (id: string) => void;
  onDragging: (on: boolean) => void;
}) {
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const full = room.mine.length >= ROOM_MAX_SUBJECTS_EACH && !editing;
  const words = countWords(text);
  const valid = isValidSubjectText(text);

  const y = useSharedValue(0);
  const fade = useSharedValue(1);
  const paper = useAnimatedStyle(() => ({ opacity: fade.value, transform: [{ translateY: y.value }, { scale: Math.max(0.35, 1 + Math.min(0, y.value) / 400) }] }));

  const save = async () => {
    if (!valid || busy) return;
    setBusy(true);
    y.value = withTiming(-260, { duration: 450 });
    fade.value = withTiming(0, { duration: 450 });
    const ok = await onSave(editing, text.trim());
    if (ok) {
      setText('');
      setEditing(null);
    }
    y.value = 0;
    fade.value = withTiming(1, { duration: 250 });
    setBusy(false);
  };
  // Le geste est créé une seule fois : il lit toujours la dernière version de save().
  const latest = useRef({ save, valid });
  latest.current = { save, valid };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => latest.current.valid,
        onMoveShouldSetPanResponder: () => latest.current.valid,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => onDragging(true),
        onPanResponderMove: (_e, g) => {
          y.value = Math.min(20, g.dy);
        },
        onPanResponderRelease: (_e, g) => {
          onDragging(false);
          if (g.dy < -DROP_DISTANCE) latest.current.save();
          else y.value = withSpring(0);
        },
        onPanResponderTerminate: () => {
          onDragging(false);
          y.value = withSpring(0);
        },
      }),
    [onDragging, y],
  );

  return (
    <View style={{ alignSelf: 'stretch' }}>
      <Text style={styles.title}>
        Mes sujets ({room.mine.length}/{ROOM_MAX_SUBJECTS_EACH})
      </Text>
      {!locked && !full && (
        <Animated.View style={[styles.paper, paper]}>
          <TextInput
            value={text}
            onChangeText={(t) => countWords(t) <= MAX_SUBJECT_WORDS && setText(t)}
            placeholder="Écris un sujet de prière…"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Sujet de prière"
            style={styles.input}
            multiline
          />
          <Text style={styles.count}>
            {words}/{MAX_SUBJECT_WORDS} mots
          </Text>
          <View {...pan.panHandlers} style={[styles.handle, !valid && { opacity: 0.35 }]}>
            <Text style={styles.handleText}>☝️ Glisse le papier vers le {room.mode === 'commun' ? 'bol' : 'cercle'}</Text>
          </View>
        </Animated.View>
      )}
      {!locked && !full && (
        <View style={styles.actions}>
          <Button label={editing ? 'Enregistrer' : 'Déposer'} variant="sage" disabled={!valid || busy} onPress={save} style={{ flex: 1 }} />
          {editing && (
            <Button
              label="Annuler"
              variant="ghost"
              onPress={() => {
                setEditing(null);
                setText('');
              }}
              style={{ marginLeft: 8 }}
            />
          )}
        </View>
      )}
      {full && !locked && <Text style={styles.hint}>Tu as déposé tes {ROOM_MAX_SUBJECTS_EACH} sujets.</Text>}
      {room.mine.map((s) => (
        <View key={s.id} style={styles.row}>
          <Text style={styles.rowText}>{s.text}</Text>
          {!locked && (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Modifier : ${s.text}`}
                hitSlop={8}
                onPress={() => {
                  setEditing(s.id);
                  setText(s.text);
                }}
              >
                <Text style={styles.icon}>✎</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Retirer : ${s.text}`} hitSlop={8} onPress={() => onDelete(s.id)}>
                <Text style={[styles.icon, { color: colors.danger }]}>✕</Text>
              </Pressable>
            </>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 14, marginBottom: 8 },
  paper: { backgroundColor: '#FFFDF7', borderRadius: radius.md, borderWidth: 1, borderColor: colors.beigeDark, padding: 12 },
  input: { fontSize: 17, lineHeight: 24, minHeight: 56, color: colors.text, textAlignVertical: 'top' },
  count: { alignSelf: 'flex-end', fontSize: 12, color: colors.textMuted },
  handle: { marginTop: 6, paddingVertical: 12, borderRadius: radius.sm, backgroundColor: colors.beige, alignItems: 'center' },
  handleText: { fontSize: 14, fontWeight: '700', color: colors.sageDark },
  actions: { flexDirection: 'row', marginTop: 10 },
  hint: { fontSize: 14, color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.beige },
  rowText: { flex: 1, fontSize: 15, lineHeight: 21, color: colors.text },
  icon: { fontSize: 19, color: colors.gold, paddingHorizontal: 8 },
});
