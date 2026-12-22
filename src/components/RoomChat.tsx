import { ComponentRef, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { isValidMessage, MAX_MESSAGE_WORDS, RoomMessage } from '../domain/room';
import { countWords } from '../domain/words';
import { colors, radius } from '../theme';

const EMOJIS = ['🙏', '❤️', '🙌', '😊', '😢', '🔥', '🕊️', '✨', '👏', '💪', '🤗', 'Amen'];

/** Mini chat du salon : texte et émojis, 40 mots par message, ni lien ni fichier. */
export function RoomChat({ messages, me, bottom, notice, onSend, onMessage, onClose }: {
  messages: RoomMessage[];
  me: string;
  bottom: number;
  /** Refus du serveur (mot interdit, lien…), affiché au-dessus de la saisie. */
  notice: string | null;
  onSend: (text: string) => Promise<boolean>;
  /** Appui sur le message d'une autre personne : signaler ou bloquer. */
  onMessage: (m: RoomMessage) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const valid = isValidMessage(text);

  const send = async () => {
    if (!valid || busy) return;
    setBusy(true);
    if (await onSend(text.trim())) setText('');
    setBusy(false);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Fermer le chat" style={{ flex: 1 }} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: bottom + 10 }]}>
        <View style={styles.head}>
          <Text style={styles.title}>Chat du salon</Text>
          <Pressable accessibilityRole="button" onPress={onClose} hitSlop={12}>
            <Text style={styles.close}>Fermer</Text>
          </Pressable>
        </View>
        <ScrollView ref={list} style={styles.list} keyboardShouldPersistTaps="handled" onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}>
          {messages.length === 0 && <Text style={styles.empty}>Dis bonjour à ton salon 👋</Text>}
          {messages.map((m) => {
            const mine = m.user_id === me;
            return (
              <Pressable
                key={m.id}
                disabled={mine}
                accessibilityHint={mine ? undefined : 'Signaler ou bloquer'}
                onPress={() => onMessage(m)}
                style={[styles.msg, mine ? styles.mine : styles.theirs]}
              >
                {!mine && <Text style={styles.author}>{m.name}</Text>}
                <Text style={styles.msgText}>{m.text}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }}>
          {EMOJIS.map((e) => (
            <Pressable
              key={e}
              accessibilityRole="button"
              accessibilityLabel={`Ajouter ${e}`}
              onPress={() => {
                const next = text && !text.endsWith(' ') && e === 'Amen' ? `${text} ${e}` : text + e;
                if (countWords(next) <= MAX_MESSAGE_WORDS) setText(next);
              }}
              style={styles.emoji}
            >
              <Text style={{ fontSize: e === 'Amen' ? 15 : 22, fontWeight: '700', color: colors.sageDark }}>{e}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {notice && (
          <Text accessibilityRole="alert" style={styles.notice}>
            {notice}
          </Text>
        )}
        <View style={styles.inputRow}>
          <TextInput
            value={text}
            onChangeText={(t) => countWords(t) <= MAX_MESSAGE_WORDS && setText(t.slice(0, 400))}
            placeholder="Ton message…"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Message"
            style={styles.input}
            multiline
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Envoyer" disabled={!valid || busy} onPress={send} style={[styles.send, (!valid || busy) && { opacity: 0.4 }]}>
            <Text style={styles.sendText}>➤</Text>
          </Pressable>
        </View>
        <Text style={styles.count}>
          {countWords(text)}/{MAX_MESSAGE_WORDS} mots
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.25)', zIndex: 20 },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingHorizontal: 16, paddingTop: 14, maxHeight: '75%' },
  head: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  close: { fontSize: 15, color: colors.textMuted },
  list: { minHeight: 140, maxHeight: 320 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 40, fontSize: 15 },
  msg: { maxWidth: '82%', borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 8 },
  mine: { alignSelf: 'flex-end', backgroundColor: '#E4EBDD' },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.beige },
  author: { fontSize: 12, fontWeight: '800', color: colors.sageDark, marginBottom: 2 },
  msgText: { fontSize: 15, lineHeight: 21, color: colors.text },
  emoji: { paddingHorizontal: 8, paddingVertical: 8, justifyContent: 'center' },
  notice: { color: colors.danger, fontSize: 13, marginBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end' },
  input: { flex: 1, borderWidth: 1, borderColor: colors.beigeDark, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, maxHeight: 110, color: colors.text },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  sendText: { color: colors.white, fontSize: 18 },
  count: { fontSize: 11, color: colors.textMuted, marginTop: 4 },
});
