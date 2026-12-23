import { router, usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { renderPortrait } from '../avatar3d/portrait';
import { Avatar3DHandle, Avatar3DView, ViewName } from '../components/Avatar3DView';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Slider } from '../components/Slider';
import { Thumbs } from '../components/Thumbs';
import { portraitOf } from '../domain/avatar';
import {
  Avatar3D, BROW_SHAPES, commit, DEFAULT_3D, EARS, EYE_COLORS_3D, EYE_SHAPES, FACES, FACIAL_HAIRS, from2D, hairColorOf, HAIR_GRADIENT, hairToneName, HAIR_STYLES,
  historyOf, isSameAvatar, LIPS, MOUTH_WIDTHS, normalize3D, NOSES, Option, random3D, redo, rgbToHex, SCARS, SKIN_GRADIENT, skinColorOf, skinToneName, summaryOf, to2D, undo, withSex3D,
} from '../domain/avatar3d';
import { CLOTH_COLORS, clothingSlots, colorKey, garmentOf, Slot, WARDROBE, wear } from '../domain/vetements';
import { useAppState } from '../state/AppState';
import { loadProfile } from '../storage/profile';
import { colors, radius } from '../theme';

const MAX_NAME = 30;

type Step = 'corps' | 'peau' | 'visage' | 'yeux' | 'cheveux' | 'details' | 'vetements' | 'chaussures' | 'recap';
const STEPS: { id: Step; label: string; view: ViewName }[] = [
  { id: 'corps', label: 'Sexe et morphologie', view: 'pied' },
  { id: 'peau', label: 'Couleur de peau', view: 'buste' },
  { id: 'visage', label: 'Visage et tête', view: 'visage' },
  { id: 'yeux', label: 'Yeux et sourcils', view: 'visage' },
  { id: 'cheveux', label: 'Cheveux et coiffures', view: 'buste' },
  { id: 'details', label: 'Barbe et détails du visage', view: 'visage' },
  { id: 'vetements', label: 'Vêtements', view: 'pied' },
  { id: 'chaussures', label: 'Chaussures', view: 'pieds' },
  { id: 'recap', label: 'Récapitulatif', view: 'pied' },
];
const FRAMINGS: { id: ViewName; label: string }[] = [{ id: 'pied', label: 'En pied' }, { id: 'buste', label: 'Buste' }, { id: 'visage', label: 'Visage' }];
const ANGLES: { yaw: number; label: string }[] = [{ yaw: 0, label: 'Face' }, { yaw: Math.PI / 2, label: 'Profil' }, { yaw: Math.PI, label: 'Dos' }];

/** Création (première fois) ou modification de l'avatar 3D et du prénom. */
export default function ProfilScreen() {
  const { profileStatus } = useAppState();
  // Attend le profil enregistré : l'éditeur part toujours du dernier avatar sauvegardé.
  return profileStatus === 'ready' ? <Editor /> : <View style={styles.root} />;
}

function Editor() {
  const { profile, updateProfile, session } = useAppState();
  const editing = profile != null;
  const wide = useWindowDimensions().width >= 720;
  const [history, setHistory] = useState(() => historyOf<Avatar3D>(profile ? normalize3D(profile.avatar.v3d) ?? from2D(profile.avatar) : DEFAULT_3D.femme));
  // Valeur en cours pendant qu'un curseur bouge : une seule étape d'historique par geste.
  const [draft, setDraft] = useState<Avatar3D | null>(null);
  const [index, setIndex] = useState(0);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState(profile?.firstName ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preview = useRef<Avatar3DHandle>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const a = draft ?? history.present;
  const step = STEPS[index];

  const apply = (next: Avatar3D) => { setDraft(null); setHistory((h) => commit(h, next)); };
  const set = (patch: Partial<Avatar3D>) => apply({ ...a, ...patch });
  const live = (patch: Partial<Avatar3D>) => setDraft({ ...a, ...patch });
  const go = (i: number) => { setIndex(i); preview.current?.show(STEPS[i].view); scroll.current?.scrollTo({ y: 0, animated: false }); };

  const trimmed = name.trim();
  const valid = trimmed.length > 0;

  const [asking, setAsking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const changed = history.past.length > 0 || draft != null || name !== (profile?.firstName ?? '');
  // Seuls « Enregistrer » et « Annuler » font sortir, y compris avec le bouton retour d'Android.
  usePreventRemove(editing && !leaving, () => cancel());
  useEffect(() => { if (leaving) router.back(); }, [leaving]);
  const cancel = () => { if (saving) return; if (changed) setAsking(true); else setLeaving(true); };

  const save = async () => {
    if (!valid || saving) return;
    setSaving(true);
    setError(null);
    // Deuxième essai dans un rendu séparé si l'aperçu n'a pas pu fournir la miniature.
    const portrait = (await preview.current?.capture()) ?? (await renderPortrait(a).catch(() => null));
    const avatar = { ...to2D(a), v3d: a, ...(portrait ? { portrait } : {}) };
    updateProfile({ firstName: trimmed, avatar, createdAt: profile?.createdAt ?? new Date().toISOString() });
    // Relit ce qui est vraiment sur le téléphone : on ne quitte l'éditeur que si tout y est.
    const saved = session ? loadProfile(session.user.id) : null;
    if (!saved || !isSameAvatar(saved.avatar.v3d, a) || (portrait && portraitOf(saved.avatar) !== portrait)) {
      setSaving(false);
      setError('Ton avatar n’a pas pu être enregistré sur ce téléphone. Libère un peu d’espace, puis réessaie.');
      return;
    }
    // Sans miniature, la tête dessinée s'affiche et PortraitKeeper réessaie tout seul.
    if (editing) setLeaving(true);
    else router.replace('/');
  };

  const slider = (key: keyof Avatar3D, label: string, minLabel: string, maxLabel: string) => (
    <Slider key={key} label={label} value={a[key] as number} minLabel={minLabel} maxLabel={maxLabel} onChange={(v) => live({ [key]: v })} onEnd={(v) => set({ [key]: v })} />
  );
  const thumbs = <K extends 'face' | 'nose' | 'lips' | 'mouthWidth' | 'ears' | 'eyeShape' | 'browShape' | 'hairStyle' | 'beard' | 'scar'>(key: K, label: string, options: Option<Avatar3D[K]>[]) => (
    <View key={key}>
      <Text style={styles.label}>{label}</Text>
      <Thumbs sex={a.sex} sheet={key} options={options} selected={a[key]} onSelect={(id) => set({ [key]: id } as Partial<Avatar3D>)} />
    </View>
  );
  const nameField = (
    <>
      <Text style={styles.label}>Ton prénom</Text>
      <TextInput
        value={name} onChangeText={(t) => setName(t.slice(0, MAX_NAME))} placeholder="Ex. : Marie" placeholderTextColor={colors.textMuted}
        style={styles.input} autoCapitalize="words" autoComplete="given-name" returnKeyType="done"
      />
    </>
  );
  const shortcuts = (
    <View style={[styles.row, { marginTop: 6 }]}>
      <Chip label="Avatar aléatoire" selected={false} onPress={() => apply(random3D(a.sex))} />
      <Chip label="Réinitialiser" selected={false} onPress={() => apply(DEFAULT_3D[a.sex])} />
    </View>
  );

  const dressed = a.sex === 'femme' && a.dress !== 'aucune';
  /** Modèles puis couleurs d'une partie de la tenue. */
  const garments = (s: Slot) => {
    const hidden = dressed && (s === 'top' || s === 'bottom');
    const worn = hidden ? undefined : garmentOf(a.sex, s, a[s]);
    return (
      <>
        <Thumbs sex={a.sex} sheet={s} options={WARDROBE[a.sex][s]!.items} selected={hidden ? null : a[s]} onSelect={(id) => set(wear(a.sex, s, id))} />
        {hidden && <Text style={styles.note}>Ton avatar porte une robe. Choisis un modèle ici pour la remplacer.</Text>}
        {worn?.piece && (
          <>
            <Text style={styles.label}>Couleur</Text>
            <View style={styles.row}>
              {CLOTH_COLORS.map((c) => <Swatch key={c.id} color={c.color} label={c.label} selected={a[colorKey(s)] === c.id} onPress={() => set({ [colorKey(s)]: c.id })} />)}
            </View>
          </>
        )}
      </>
    );
  };
  const slots = clothingSlots(a.sex);
  const openSlot = slot && slots.includes(slot) ? slot : slots[0];
  const summary = summaryOf(a);

  const panels: Record<Step, () => React.ReactNode> = {
    corps: () => (
      <>
        <Text style={styles.label}>Personnage</Text>
        <View style={styles.row}>
          <Chip label="Homme" selected={a.sex === 'homme'} onPress={() => apply(withSex3D(a, 'homme'))} />
          <Chip label="Femme" selected={a.sex === 'femme'} onPress={() => apply(withSex3D(a, 'femme'))} />
        </View>
        {nameField}
        {slider('height', 'Taille', 'Petit', 'Grand')}
        {slider('weight', 'Corpulence', 'Mince', 'Fort')}
        {slider('shoulders', 'Largeur des épaules', 'Étroites', 'Larges')}
        {slider('hips', 'Largeur des hanches', 'Étroites', 'Larges')}
        {slider('waist', 'Tour de taille', 'Fin', 'Large')}
        {slider('muscle', 'Musculature', 'Légère', 'Marquée')}
        {slider('legs', 'Longueur des jambes', 'Courtes', 'Longues')}
        {slider('bodyHair', 'Pilosité des bras', 'Aucune', 'Dense')}
        {shortcuts}
      </>
    ),
    peau: () => (
      <Slider
        label="Couleur de peau" value={a.skinTone} gradient={SKIN_GRADIENT} thumbColor={rgbToHex(skinColorOf(a))} valueLabel={skinToneName(a.skinTone)} step={0.03}
        minLabel="Très clair" maxLabel="Noir profond" onChange={(v) => live({ skinTone: v })} onEnd={(v) => set({ skinTone: v })}
      />
    ),
    visage: () => (
      <>
        {thumbs('face', 'Forme du visage', FACES[a.sex])}
        {thumbs('nose', 'Nez', NOSES)}
        {thumbs('lips', 'Lèvres', LIPS)}
        {thumbs('mouthWidth', 'Largeur de la bouche', MOUTH_WIDTHS)}
        {thumbs('ears', 'Oreilles', EARS)}
      </>
    ),
    yeux: () => (
      <>
        <Text style={styles.label}>Couleur des yeux</Text>
        <View style={styles.row}>
          {EYE_COLORS_3D.map((e) => <Swatch key={e.id} color={e.color} label={e.label} selected={a.eyeColor === e.id} onPress={() => set({ eyeColor: e.id })} />)}
        </View>
        {thumbs('eyeShape', 'Forme des yeux', EYE_SHAPES)}
        {slider('eyeSize', 'Taille', 'Petits', 'Grands')}
        {slider('eyeSpacing', 'Espacement', 'Rapprochés', 'Écartés')}
        {slider('eyeTilt', 'Inclinaison', 'Vers le bas', 'Vers le haut')}
        {thumbs('browShape', 'Forme des sourcils', BROW_SHAPES)}
        {slider('browThickness', 'Épaisseur des sourcils', 'Fins', 'Épais')}
      </>
    ),
    cheveux: () => (
      <>
        {thumbs('hairStyle', 'Coiffure', HAIR_STYLES[a.sex])}
        <Slider
          label="Couleur des cheveux" value={a.hairTone} gradient={HAIR_GRADIENT} thumbColor={rgbToHex(hairColorOf(a))} valueLabel={hairToneName(a.hairTone)}
          onChange={(v) => live({ hairTone: v })} onEnd={(v) => set({ hairTone: v })}
        />
        {slider('hairLength', 'Longueur', 'Plus court', 'Plus long')}
        {slider('hairVolume', 'Volume', 'Plat', 'Volumineux')}
      </>
    ),
    details: () => (
      <>
        {a.sex === 'homme' && thumbs('beard', 'Barbe et moustache', FACIAL_HAIRS)}
        {thumbs('scar', 'Cicatrice', SCARS)}
        <Text style={styles.label}>Grains de beauté</Text>
        <View style={styles.row}>
          {[0, 1, 2, 3, 4, 5].map((n) => <Chip key={n} label={n === 0 ? 'Aucun' : String(n)} selected={a.moles === n} onPress={() => set({ moles: n })} />)}
        </View>
        {slider('freckles', 'Taches de rousseur', 'Aucune', 'Nombreuses')}
        {slider('wrinkles', 'Rides', 'Aucune', 'Marquées')}
      </>
    ),
    vetements: () => (
      <>
        <View style={styles.row}>
          {slots.map((s) => <Chip key={s} label={WARDROBE[a.sex][s]!.label} selected={s === openSlot} onPress={() => setSlot(s)} />)}
        </View>
        {garments(openSlot)}
      </>
    ),
    chaussures: () => garments('shoes'),
    recap: () => (
      <>
        {nameField}
        {STEPS.slice(0, -1).map((s, i) => (
          <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`Modifier : ${s.label}`} onPress={() => go(i)} style={styles.summary}>
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryLabel}>{s.label}</Text>
              <Text style={styles.summaryText}>{summary[s.id as keyof typeof summary]}</Text>
            </View>
            <Text style={styles.summaryEdit}>Modifier</Text>
          </Pressable>
        ))}
        {shortcuts}
      </>
    ),
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>{editing ? 'Modifier mon avatar' : 'Crée ton avatar'}</Text>
        <IconButton label="↺" hint="Annuler la dernière modification" disabled={history.past.length === 0} onPress={() => { setDraft(null); setHistory(undo); }} />
        <IconButton label="↻" hint="Refaire la dernière modification" disabled={history.future.length === 0} onPress={() => { setDraft(null); setHistory(redo); }} />
      </View>
      <KeyboardAvoidingView style={[styles.body, wide && { flexDirection: 'row' }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={wide ? styles.previewWide : styles.preview}>
          <Avatar3DView ref={preview} avatar={a} initialView="pied" />
          <View style={styles.framings} pointerEvents="box-none">
            {FRAMINGS.map((v) => <ViewButton key={v.id} label={v.label} onPress={() => preview.current?.show(v.id)} />)}
          </View>
          <View style={styles.angles} pointerEvents="box-none">
            {ANGLES.map((v) => <ViewButton key={v.label} label={v.label} onPress={() => preview.current?.turn(v.yaw)} />)}
          </View>
          <View style={styles.zoom} pointerEvents="box-none">
            <Pressable accessibilityRole="button" accessibilityLabel="Zoomer" onPress={() => preview.current?.zoomBy(0.18)} style={styles.zoomButton}><Text style={styles.zoomText}>+</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Dézoomer" onPress={() => preview.current?.zoomBy(-0.18)} style={styles.zoomButton}><Text style={styles.zoomText}>−</Text></Pressable>
          </View>
        </View>
        <View style={styles.controls}>
          <View style={styles.stepBar}>
            <Pressable accessibilityRole="button" accessibilityLabel="Étape précédente" disabled={index === 0} onPress={() => go(index - 1)} style={[styles.arrow, index === 0 && styles.arrowOff]}>
              <Text style={styles.arrowText}>‹</Text>
            </Pressable>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={styles.stepCount}>Étape {index + 1} sur {STEPS.length}</Text>
              <Text style={styles.stepName} numberOfLines={1} accessibilityRole="header">{step.id === 'details' && a.sex === 'femme' ? 'Détails du visage' : step.label}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Étape suivante" disabled={index === STEPS.length - 1} onPress={() => go(index + 1)} style={[styles.arrow, index === STEPS.length - 1 && styles.arrowOff]}>
              <Text style={styles.arrowText}>›</Text>
            </Pressable>
          </View>
          <View style={styles.dots}>
            {STEPS.map((s, i) => (
              <Pressable key={s.id} accessibilityRole="tab" accessibilityLabel={`Étape ${i + 1} : ${s.label}`} accessibilityState={{ selected: i === index }} onPress={() => go(i)} style={styles.dotTouch}>
                <View style={[styles.dot, i < index && styles.dotDone, i === index && styles.dotOn]} />
              </Pressable>
            ))}
          </View>
          <ScrollView ref={scroll} style={{ flex: 1 }} scrollEnabled={draft == null} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {panels[step.id]()}
          </ScrollView>
          <View style={styles.footer}>
            {!valid && (
              <Pressable accessibilityRole="button" onPress={() => go(0)}>
                <Text style={styles.missing}>Il manque ton prénom : ajoute-le à l’étape 1.</Text>
              </Pressable>
            )}
            {error && <Text style={styles.missing} accessibilityRole="alert">{error}</Text>}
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

function ViewButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Vue ${label}`} hitSlop={6} onPress={onPress} style={styles.viewButton}>
      <Text style={styles.viewText}>{label}</Text>
    </Pressable>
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
  framings: { position: 'absolute', left: 10, top: 10, alignItems: 'flex-start' },
  angles: { position: 'absolute', left: 8, right: 8, bottom: 10, flexDirection: 'row', justifyContent: 'center' },
  viewButton: { backgroundColor: 'rgba(255,255,255,0.86)', borderRadius: radius.pill, paddingHorizontal: 11, paddingVertical: 7, marginHorizontal: 3, marginBottom: 7 },
  viewText: { fontSize: 12, fontWeight: '700', color: colors.text },
  zoom: { position: 'absolute', right: 10, top: 10 },
  zoomButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.86)', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  zoomText: { fontSize: 22, lineHeight: 26, fontWeight: '600', color: colors.text },
  controls: { flex: 1 },
  stepBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 8 },
  arrow: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.goldLight, alignItems: 'center', justifyContent: 'center' },
  arrowOff: { opacity: 0.3 },
  arrowText: { fontSize: 28, lineHeight: 32, fontWeight: '700', color: colors.text },
  stepCount: { fontSize: 12, color: colors.textMuted },
  stepName: { fontSize: 17, fontWeight: '800', color: colors.text },
  dots: { flexDirection: 'row', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.beigeDark },
  dotTouch: { flex: 1, paddingVertical: 10, paddingHorizontal: 3 },
  dot: { height: 5, borderRadius: 3, backgroundColor: colors.beigeDark },
  dotDone: { backgroundColor: colors.sage },
  dotOn: { backgroundColor: colors.gold },
  note: { fontSize: 13, color: colors.textMuted, marginBottom: 10 },
  summary: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.beige },
  summaryLabel: { fontSize: 12, color: colors.textMuted },
  summaryText: { fontSize: 15, color: colors.text, marginTop: 2 },
  summaryEdit: { fontSize: 13, fontWeight: '700', color: colors.sageDark, marginLeft: 12 },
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
