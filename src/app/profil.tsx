import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import {
  AvatarConfig, BEARDS, DEFAULT_AVATAR, EYE_COLORS, FEMALE_HAIRS, HAIR_COLORS, MALE_HAIRS, SKINS, isValidAvatar, withSex,
} from '../domain/avatar';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

const MAX_NAME = 30;

/** Création (première fois) ou modification de l'avatar et du prénom. */
export default function ProfilScreen() {
  const { profile, updateProfile } = useAppState();
  const editing = profile != null;
  const [cfg, setCfg] = useState<AvatarConfig>(profile?.avatar ?? DEFAULT_AVATAR);
  const [name, setName] = useState(profile?.firstName ?? '');
  const bounce = useSharedValue(1);
  const bounceStyle = useAnimatedStyle(() => ({ transform: [{ scale: bounce.value }] }));

  const set = (patch: Partial<AvatarConfig>) => {
    setCfg((c) => ({ ...c, ...patch }));
    bounce.value = withSequence(withTiming(1.08, { duration: 120 }), withSpring(1));
  };

  const trimmed = name.trim();
  const valid = trimmed.length > 0 && isValidAvatar(cfg);
  const hairs = cfg.sex === 'homme' ? MALE_HAIRS : FEMALE_HAIRS;

  const save = () => {
    if (!valid) return;
    updateProfile({ firstName: trimmed, avatar: cfg, createdAt: profile?.createdAt ?? new Date().toISOString() });
    if (editing) router.back();
    else router.replace('/');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{editing ? 'Modifier mon profil' : 'Crée ton avatar'}</Text>
          {!editing && <Text style={styles.subtitle}>Deux minutes suffisent. Tu pourras le modifier plus tard.</Text>}

          <Animated.View style={[styles.preview, bounceStyle]}>
            <Avatar config={cfg} size={150} />
          </Animated.View>

          <Text style={styles.label}>Avatar</Text>
          <View style={styles.row}>
            <Chip label="Homme" selected={cfg.sex === 'homme'} onPress={() => set(withSex(cfg, 'homme'))} />
            <Chip label="Femme" selected={cfg.sex === 'femme'} onPress={() => set(withSex(cfg, 'femme'))} />
          </View>

          <Text style={styles.label}>Couleur de peau</Text>
          <View style={styles.row}>
            {SKINS.map((s) => (
              <Swatch key={s.id} color={s.color} label={s.label} selected={cfg.skin === s.id} onPress={() => set({ skin: s.id })} />
            ))}
          </View>

          <Text style={styles.label}>Couleur des yeux</Text>
          <View style={styles.row}>
            {EYE_COLORS.map((e) => (
              <Swatch key={e.id} color={e.color} label={e.label} selected={(cfg.eyeColor ?? 'marron') === e.id} onPress={() => set({ eyeColor: e.id })} />
            ))}
          </View>

          <Text style={styles.label}>Coiffure</Text>
          <View style={styles.row}>
            {hairs.map((h) => (
              <Chip key={h.id} label={h.label} selected={cfg.hair === h.id} onPress={() => set({ hair: h.id })} />
            ))}
          </View>

          <Text style={styles.label}>Couleur des cheveux</Text>
          <View style={styles.row}>
            {HAIR_COLORS.map((h) => (
              <Swatch key={h.id} color={h.color} label={h.label} selected={cfg.hairColor === h.id} onPress={() => set({ hairColor: h.id })} />
            ))}
          </View>

          {cfg.sex === 'homme' && (
            <>
              <Text style={styles.label}>Barbe</Text>
              <View style={styles.row}>
                {BEARDS.map((b) => (
                  <Chip key={b.id} label={b.label} selected={cfg.beard === b.id} onPress={() => set({ beard: b.id })} />
                ))}
              </View>
            </>
          )}

          <Text style={styles.label}>Ton prénom</Text>
          <TextInput
            value={name}
            onChangeText={(t) => setName(t.slice(0, MAX_NAME))}
            placeholder="Ex. : Marie"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            autoCapitalize="words"
            autoComplete="given-name"
            returnKeyType="done"
            onSubmitEditing={save}
          />

          <Button label={editing ? 'Enregistrer' : "C'est parti !"} onPress={save} disabled={!valid} style={{ marginTop: 24 }} />
          {editing && <Button label="Annuler" variant="ghost" onPress={() => router.back()} style={{ marginTop: 10 }} />}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Swatch({ color, label, selected, onPress }: { color: string; label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} style={styles.swatchWrap}>
      <View style={[styles.swatch, { backgroundColor: color }, selected && styles.swatchSelected]} />
      <Text style={styles.swatchLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  content: { padding: 24, paddingBottom: 48 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, textAlign: 'center' },
  subtitle: { fontSize: 15, color: colors.textMuted, textAlign: 'center', marginTop: 6 },
  preview: {
    alignSelf: 'center',
    marginVertical: 20,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: colors.beige,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.goldLight,
  },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 14, marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  swatchWrap: { alignItems: 'center', marginRight: 16, marginBottom: 6 },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'transparent' },
  swatchSelected: { borderColor: colors.gold, transform: [{ scale: 1.1 }] },
  swatchLabel: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  input: {
    backgroundColor: colors.beige,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    color: colors.text,
  },
});
