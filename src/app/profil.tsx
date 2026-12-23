import { router, usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar3DHandle, Avatar3DView, ViewName } from '../components/Avatar3DView';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Slider } from '../components/Slider';
import {
  Avatar3D, BROW_SHAPES, commit, DEFAULT_3D, EARS, EYE_COLORS_3D, EYE_SHAPES, FACES, FACIAL_HAIRS, from2D, hairColorOf, HAIR_GRADIENT, hairToneName, HAIR_STYLES,
  historyOf, LIPS, MOUTH_WIDTHS, normalize3D, NOSES, Option, OUTFIT_COLORS, random3D, redo, rgbToHex, SCARS, SKIN_GRADIENT, skinColorOf, skinToneName, to2D, undo, withSex3D,
} from '../domain/avatar3d';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

const MAX_NAME = 30;

type Category = 'general' | 'visage' | 'peau' | 'cheveux' | 'yeux' | 'morphologie' | 'details';
const CATEGORIES: { id: Category; label: string; view: ViewName }[] = [
  { id: 'general', label: 'Apparence générale', view: 'pied' },
  { id: 'visage', label: 'Visage', view: 'visage' },
  { id: 'peau', label: 'Peau', view: 'visage' },
  { id: 'cheveux', label: 'Cheveux', view: 'buste' },
  { id: 'yeux', label: 'Yeux', view: 'visage' },
  { id: 'morphologie', label: 'Morphologie', view: 'pied' },
  { id: 'details', label: 'Détails physiques', view: 'visage' },
];
const VIEW_BUTTONS: { id: ViewName; label: string }[] = [
  { id: 'visage', label: 'Visage' }, { id: 'buste', label: 'Buste' }, { id: 'pied', label: 'En pied' }, { id: 'profil', label: 'Profil' }, { id: 'dos', label: 'Dos' },
];

/** Création (première fois) ou modification de l'avatar 3D et du prénom. */
export default function ProfilScreen() {
  const { profileStatus } = useAppState();
  // Attend le profil enregistré : l'éditeur part toujours du dernier avatar sauvegardé.
  return profileStatus === 'ready' ? <Editor /> : <View style={styles.root} />;
}

function Editor() {
  const { profile, updateProfile } = useAppState();
  const editing = profile != null;
  const wide = useWindowDimensions().width >= 720;
  const [history, setHistory] = useState(() => historyOf<Avatar3D>(profile ? normalize3D(profile.avatar.v3d) ?? from2D(profile.avatar) : DEFAULT_3D.femme));
  // Valeur en cours pendant qu'un curseur bouge : une seule étape d'historique par geste.
  const [draft, setDraft] = useState<Avatar3D | null>(null);
  const [category, setCategory] = useState<Category>('general');
  const [name, setName] = useState(profile?.firstName ?? '');
  const [saving, setSaving] = useState(false);
  const preview = useRef<Avatar3DHandle>(null);
  const a = draft ?? history.present;

  const apply = (next: Avatar3D) => { setDraft(null); setHistory((h) => commit(h, next)); };
  const set = (patch: Partial<Avatar3D>) => apply({ ...a, ...patch });
  const live = (patch: Partial<Avatar3D>) => setDraft({ ...a, ...patch });
  const open = (c: (typeof CATEGORIES)[number]) => { setCategory(c.id); preview.current?.show(c.view); };

  const trimmed = name.trim();
  const valid = trimmed.length > 0;

  const [asking, setAsking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const changed = history.past.length > 0 || draft != null || name !== (profile?.firstName ?? '');
  // Seuls « Enregistrer » et « Annuler » font sortir, y compris avec le bouton retour d'Android.
  usePreventRemove(editing && !leaving, () => cancel());
  useEffect(() => { if (leaving) router.back(); }, [leaving]);
  const cancel = () => { if (changed) setAsking(true); else setLeaving(true); };

  const save = async () => {
    if (!valid || saving) return;
    setSaving(true);
    const portrait = await preview.current?.capture();
    updateProfile({
      firstName: trimmed,
      avatar: { ...to2D(a), v3d: a, ...(portrait ? { portrait } : {}) },
      createdAt: profile?.createdAt ?? new Date().toISOString(),
    });
    if (editing) setLeaving(true);
    else router.replace('/');
  };

  const slider = (key: keyof Avatar3D, label: string, minLabel: string, maxLabel: string) => (
    <Slider key={key} label={label} value={a[key] as number} minLabel={minLabel} maxLabel={maxLabel} onChange={(v) => live({ [key]: v })} onEnd={(v) => set({ [key]: v })} />
  );
  const choice = <K extends keyof Avatar3D>(key: K, label: string, options: Option<Avatar3D[K]>[]) => (
    <View key={key}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {options.map((o) => <Chip key={String(o.id)} label={o.label} selected={a[key] === o.id} onPress={() => set({ [key]: o.id } as Partial<Avatar3D>)} />)}
      </View>
    </View>
  );

  const panel = (
    <>
      {category === 'general' && (
        <>
          <Text style={styles.label}>Personnage</Text>
          <View style={styles.row}>
            <Chip label="Homme" selected={a.sex === 'homme'} onPress={() => apply(withSex3D(a, 'homme'))} />
            <Chip label="Femme" selected={a.sex === 'femme'} onPress={() => apply(withSex3D(a, 'femme'))} />
          </View>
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
          />
          <Text style={styles.label}>Couleur du haut</Text>
          <View style={styles.row}>
            {OUTFIT_COLORS.map((c) => <Swatch key={c.id} color={c.color} label={c.label} selected={a.outfit === c.id} onPress={() => set({ outfit: c.id })} />)}
          </View>
        </>
      )}
      {category === 'visage' && (
        <>
          {choice('face', 'Forme du visage', FACES[a.sex])}
          {choice('nose', 'Nez', NOSES)}
          {choice('lips', 'Lèvres', LIPS)}
          {choice('mouthWidth', 'Largeur de la bouche', MOUTH_WIDTHS)}
        </>
      )}
      {category === 'peau' && (
        <Slider
          label="Couleur de peau" value={a.skinTone} gradient={SKIN_GRADIENT} thumbColor={rgbToHex(skinColorOf(a))} valueLabel={skinToneName(a.skinTone)} step={0.03}
          minLabel="Très clair" maxLabel="Noir profond" onChange={(v) => live({ skinTone: v })} onEnd={(v) => set({ skinTone: v })}
        />
      )}
      {category === 'cheveux' && (
        <>
          {choice('hairStyle', 'Coiffure', HAIR_STYLES[a.sex])}
          <Slider
            label="Couleur des cheveux" value={a.hairTone} gradient={HAIR_GRADIENT} thumbColor={rgbToHex(hairColorOf(a))} valueLabel={hairToneName(a.hairTone)}
            onChange={(v) => live({ hairTone: v })} onEnd={(v) => set({ hairTone: v })}
          />
          {slider('hairLength', 'Longueur', 'Plus court', 'Plus long')}
          {slider('hairVolume', 'Volume', 'Plat', 'Volumineux')}
        </>
      )}
      {category === 'yeux' && (
        <>
          <Text style={styles.label}>Couleur des yeux</Text>
          <View style={styles.row}>
            {EYE_COLORS_3D.map((e) => <Swatch key={e.id} color={e.color} label={e.label} selected={a.eyeColor === e.id} onPress={() => set({ eyeColor: e.id })} />)}
          </View>
          {choice('eyeShape', 'Forme des yeux', EYE_SHAPES)}
          {slider('eyeSize', 'Taille', 'Petits', 'Grands')}
          {slider('eyeSpacing', 'Espacement', 'Rapprochés', 'Écartés')}
          {slider('eyeTilt', 'Inclinaison', 'Vers le bas', 'Vers le haut')}
          {choice('browShape', 'Forme des sourcils', BROW_SHAPES)}
          {slider('browThickness', 'Épaisseur des sourcils', 'Fins', 'Épais')}
        </>
      )}
      {category === 'morphologie' && (
        <>
          {slider('height', 'Taille', 'Petit', 'Grand')}
          {slider('weight', 'Corpulence', 'Mince', 'Fort')}
          {slider('shoulders', 'Largeur des épaules', 'Étroites', 'Larges')}
          {slider('hips', 'Largeur des hanches', 'Étroites', 'Larges')}
          {slider('waist', 'Tour de taille', 'Fin', 'Large')}
          {slider('muscle', 'Musculature', 'Légère', 'Marquée')}
          {slider('legs', 'Longueur des jambes', 'Courtes', 'Longues')}
        </>
      )}
      {category === 'details' && (
        <>
          {a.sex === 'homme' && choice('beard', 'Barbe et moustache', FACIAL_HAIRS)}
          {choice('ears', 'Forme des oreilles', EARS)}
          {choice('scar', 'Cicatrice', SCARS)}
          {choice('moles', 'Grains de beauté', [0, 1, 2, 3, 4, 5].map((n) => ({ id: n, label: n === 0 ? 'Aucun' : String(n) })))}
          {slider('freckles', 'Taches de rousseur', 'Aucune', 'Nombreuses')}
          {slider('wrinkles', 'Rides', 'Aucune', 'Marquées')}
          {slider('bodyHair', 'Pilosité des bras', 'Aucune', 'Dense')}
        </>
      )}
    </>
  );

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={{ width: 8 }} />
        <Text style={styles.title} numberOfLines={1}>{editing ? 'Modifier mon avatar' : 'Crée ton avatar'}</Text>
        <IconButton label="↺" hint="Annuler la dernière modification" disabled={history.past.length === 0} onPress={() => { setDraft(null); setHistory(undo); }} />
        <IconButton label="↻" hint="Refaire la dernière modification" disabled={history.future.length === 0} onPress={() => { setDraft(null); setHistory(redo); }} />
      </View>
      <KeyboardAvoidingView style={[styles.body, wide && { flexDirection: 'row' }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={wide ? styles.previewWide : styles.preview}>
          <Avatar3DView ref={preview} avatar={a} initialView="pied" />
          <View style={styles.views} pointerEvents="box-none">
            {VIEW_BUTTONS.map((v) => (
              <Pressable key={v.id} accessibilityRole="button" accessibilityLabel={`Vue ${v.label}`} hitSlop={6} onPress={() => preview.current?.show(v.id)} style={styles.viewButton}>
                <Text style={styles.viewText}>{v.label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.zoom} pointerEvents="box-none">
            <Pressable accessibilityRole="button" accessibilityLabel="Zoomer" onPress={() => preview.current?.zoomBy(0.18)} style={styles.zoomButton}><Text style={styles.zoomText}>+</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Dézoomer" onPress={() => preview.current?.zoomBy(-0.18)} style={styles.zoomButton}><Text style={styles.zoomText}>−</Text></Pressable>
          </View>
        </View>
        <View style={styles.controls}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={styles.tabsContent}>
            {CATEGORIES.map((c) => {
              const on = c.id === category;
              return (
                <Pressable key={c.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => open(c)} style={[styles.tab, on && styles.tabOn]}>
                  <Text style={[styles.tabText, on && styles.tabTextOn]}>{c.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <ScrollView style={{ flex: 1 }} scrollEnabled={draft == null} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {panel}
            <View style={[styles.row, { marginTop: 10 }]}>
              <Chip label="Avatar aléatoire" selected={false} onPress={() => apply(random3D(a.sex))} />
              <Chip label="Réinitialiser" selected={false} onPress={() => apply(DEFAULT_3D[a.sex])} />
            </View>
          </ScrollView>
          <View style={styles.footer}>
            {!valid && (
              <Pressable accessibilityRole="button" onPress={() => open(CATEGORIES[0])}>
                <Text style={styles.missing}>Il manque ton prénom : ajoute-le dans « Apparence générale ».</Text>
              </Pressable>
            )}
            <View style={styles.actions}>
              {editing && <Button label="Annuler" variant="ghost" onPress={cancel} disabled={saving} style={styles.cancel} />}
              <Button label={saving ? 'Enregistrement…' : 'Enregistrer mon avatar'} onPress={save} disabled={!valid || saving} style={styles.save} />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
      <ConfirmDialog
        visible={asking} title="Annuler les modifications ?" body="Tu retrouveras l’avatar que tu avais enregistré avant."
        confirm="Oui, tout annuler" cancel="Continuer à modifier" onConfirm={() => { setAsking(false); setLeaving(true); }} onCancel={() => setAsking(false)}
      />
    </SafeAreaView>
  );
}

function IconButton({ label, hint, disabled, onPress }: { label: string; hint?: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={hint ?? label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={6} style={[styles.icon, disabled && { opacity: 0.3 }]}>
      <Text style={[styles.iconText, hint != null && { fontSize: 22 }]}>{label}</Text>
    </Pressable>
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
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 48 },
  title: { flex: 1, fontSize: 18, fontWeight: '800', color: colors.text, marginLeft: 12 },
  icon: { minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 15, fontWeight: '700', color: colors.text },
  body: { flex: 1 },
  preview: { height: '46%' },
  previewWide: { flex: 1.15 },
  views: { position: 'absolute', left: 8, right: 8, bottom: 10, flexDirection: 'row', justifyContent: 'center' },
  viewButton: { backgroundColor: 'rgba(255,255,255,0.86)', borderRadius: radius.pill, paddingHorizontal: 11, paddingVertical: 7, marginHorizontal: 3 },
  viewText: { fontSize: 12, fontWeight: '700', color: colors.text },
  zoom: { position: 'absolute', right: 10, top: 10 },
  zoomButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.86)', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  zoomText: { fontSize: 22, lineHeight: 26, fontWeight: '600', color: colors.text },
  controls: { flex: 1 },
  tabs: { flexGrow: 0, borderBottomWidth: 1, borderBottomColor: colors.beigeDark },
  tabsContent: { paddingHorizontal: 12 },
  tab: { paddingHorizontal: 12, height: 46, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.gold },
  tabText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  tabTextOn: { color: colors.text, fontWeight: '800' },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20 },
  footer: { paddingHorizontal: 20, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.beige },
  actions: { flexDirection: 'row' },
  cancel: { paddingHorizontal: 18, marginRight: 10 },
  save: { flex: 1, paddingHorizontal: 12 },
  missing: { color: colors.danger, textAlign: 'center', marginBottom: 8, fontSize: 13 },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 8, marginTop: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  swatchWrap: { alignItems: 'center', marginRight: 14, marginBottom: 6, minWidth: 44 },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: colors.beigeDark },
  swatchSelected: { borderColor: colors.gold, borderWidth: 3, transform: [{ scale: 1.1 }] },
  swatchLabel: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  input: { backgroundColor: colors.beige, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 14, fontSize: 17, color: colors.text, marginBottom: 12 },
});
