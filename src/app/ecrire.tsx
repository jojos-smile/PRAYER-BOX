import { router } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RolledPaper } from '../components/Bowl';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { bowlSubjects } from '../domain/bowl';
import { categoryId, categoryLabel, Family, FAMILIES, OTHER_FAMILY_ID } from '../domain/categories';
import { createSubject } from '../domain/subjects';
import { countWords, fitsSubject, isValidSubjectText, MAX_SUBJECT_WORDS } from '../domain/words';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

const ease = Easing.inOut(Easing.cubic);

/** « + ÉCRIRE MES SUJETS » : famille → sujet → texte (40 mots) → dépôt animé dans le bol. */
export default function Ecrire() {
  const { subjects, applySubjects, settings } = useAppState();
  const capacity = settings.bowlCapacity;
  const [family, setFamily] = useState<Family | 'autres' | null>(null);
  const [catId, setCatId] = useState<string | null>(null);
  const [otherName, setOtherName] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [dropping, setDropping] = useState(false);

  const words = countWords(text);
  const valid = isValidSubjectText(text);
  const bowlFull = bowlSubjects(subjects).length >= capacity;

  const roll = useSharedValue(0); // 0 → texte, 1 → papier enroulé
  const fall = useSharedValue(0);
  const cardStyle = useAnimatedStyle(() => ({
    opacity: 1 - roll.value,
    transform: [{ scaleY: 1 - roll.value * 0.8 }, { scaleX: 1 - roll.value * 0.5 }],
  }));
  const paperStyle = useAnimatedStyle(() => ({
    opacity: roll.value > 0.6 ? 1 - fall.value * 0.2 : 0,
    transform: [{ translateY: fall.value * 520 }, { rotate: `${fall.value * 160}deg` }, { scale: 1.6 - fall.value * 0.8 }],
  }));

  const onChangeText = (t: string) => {
    // Limite stricte : on n'accepte pas un 41e mot.
    if (!fitsSubject(t)) return;
    setText(t);
    setError(null);
  };

  const save = (toBowl: boolean) => {
    if (!catId || !valid || dropping) return;
    const r = applySubjects((list, now) => createSubject(list, Crypto.randomUUID(), catId, text, toBowl, now, capacity));
    if (!r.ok) {
      setError(r.error === 'bowl_full' ? `Ton bol contient déjà ${capacity} sujets. Garde celui-ci dans ta bibliothèque.` : `Sujet invalide : 1 à ${MAX_SUBJECT_WORDS} mots.`);
      return;
    }
    if (!toBowl) return router.back();
    setDropping(true);
    roll.value = withTiming(1, { duration: 700, easing: ease });
    fall.value = withDelay(750, withSequence(withTiming(1, { duration: 900, easing: Easing.in(Easing.quad) })));
    setTimeout(() => router.back(), 1750);
  };

  // Étape 1 : familles
  if (!family) {
    return (
      <Screen title="Choisis une famille" onBack={() => router.back()}>
        <View style={styles.grid}>
          {FAMILIES.map((f) => (
            <Pressable key={f.id} accessibilityRole="button" onPress={() => setFamily(f)} style={styles.familyCard}>
              <Text style={styles.familyIcon}>{f.icon}</Text>
              <Text style={styles.familyLabel}>{f.label}</Text>
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" onPress={() => setFamily('autres')} style={styles.familyCard}>
            <Text style={styles.familyIcon}>✍️</Text>
            <Text style={styles.familyLabel}>AUTRES</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  // Étape 2 : sujet de la famille (ou catégorie libre)
  if (!catId) {
    if (family === 'autres') {
      const name = otherName.trim();
      return (
        <Screen title="Autres" onBack={() => setFamily(null)}>
          {settings.customCategories.length > 0 && (
            <>
              <Text style={styles.hint}>Tes catégories personnelles :</Text>
              <View style={styles.chips}>
                {settings.customCategories.map((c) => (
                  <Chip key={c} label={c} selected={false} onPress={() => setCatId(categoryId(OTHER_FAMILY_ID, c))} />
                ))}
              </View>
            </>
          )}
          <Text style={styles.hint}>Donne un nom à ton sujet (par exemple « Mon quartier »).</Text>
          <TextInput value={otherName} onChangeText={(t) => setOtherName(t.slice(0, 40))} placeholder="Nom du sujet" placeholderTextColor={colors.textMuted} style={styles.input} />
          <Button label="Continuer" disabled={!name} onPress={() => setCatId(categoryId(OTHER_FAMILY_ID, name))} style={{ marginTop: 16 }} />
        </Screen>
      );
    }
    return (
      <Screen title={`${family.icon}  ${family.label}`} onBack={() => setFamily(null)}>
        <View style={styles.chips}>
          {family.topics.map((t) => (
            <Chip key={t} label={t} selected={false} onPress={() => setCatId(categoryId(family.id, t))} />
          ))}
        </View>
      </Screen>
    );
  }

  // Étape 3 : écriture
  return (
    <Screen title={categoryLabel(catId)} onBack={() => (dropping ? undefined : setCatId(null))}>
      <Animated.View style={[styles.card, cardStyle]}>
        <TextInput
          value={text}
          onChangeText={onChangeText}
          placeholder="Décris brièvement ton sujet de prière"
          placeholderTextColor={colors.textMuted}
          style={styles.textArea}
          multiline
          autoFocus
          editable={!dropping}
        />
        <Text style={[styles.counter, words === MAX_SUBJECT_WORDS && { color: colors.gold }]}>
          {words}/{MAX_SUBJECT_WORDS} mots
        </Text>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.paper, paperStyle]}>
        <RolledPaper width={80} />
      </Animated.View>
      {error && <Text style={styles.error}>{error}</Text>}
      {!dropping && (
        <>
          <Button label="Déposer dans mon bol" onPress={() => save(true)} disabled={!valid || bowlFull} style={{ marginTop: 20 }} />
          {bowlFull && <Text style={styles.hint}>Ton bol est plein ({capacity} sujets) : ce sujet peut aller dans ta bibliothèque.</Text>}
          <Button label="Garder dans ma bibliothèque" variant="ghost" onPress={() => save(false)} disabled={!valid} style={{ marginTop: 10 }} />
        </>
      )}
    </Screen>
  );
}

function Screen({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Retour" onPress={onBack} hitSlop={12}>
            <Text style={styles.back}>‹ Retour</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{title}</Text>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  header: { paddingHorizontal: 20, paddingVertical: 10 },
  back: { fontSize: 16, color: colors.textMuted },
  content: { padding: 20, paddingBottom: 60 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  familyCard: { width: '48%', backgroundColor: colors.beige, borderRadius: radius.lg, padding: 16, marginBottom: 12, minHeight: 110, justifyContent: 'space-between' },
  familyIcon: { fontSize: 30 },
  familyLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  hint: { fontSize: 14, color: colors.textMuted, marginTop: 8, marginBottom: 8 },
  input: { backgroundColor: colors.beige, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 14, fontSize: 17, color: colors.text },
  card: { backgroundColor: '#FFFDF7', borderRadius: radius.md, borderWidth: 1, borderColor: colors.beigeDark, padding: 16 },
  textArea: { minHeight: 170, fontSize: 18, lineHeight: 26, color: colors.text, textAlignVertical: 'top' },
  counter: { alignSelf: 'flex-end', fontSize: 13, color: colors.textMuted, marginTop: 6, fontVariant: ['tabular-nums'] },
  paper: { position: 'absolute', left: 0, right: 0, top: 140, alignItems: 'center' },
  error: { color: colors.danger, marginTop: 12, fontSize: 14 },
});
