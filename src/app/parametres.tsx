import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { PageScreen } from '../components/PageScreen';
import { addCustomCategory, BACKGROUNDS, clampVolume, CONTAINER_COLORS, BOWL_CAPACITIES, CONTAINERS, MELODIES, PRAYER_MINUTES, Settings } from '../domain/settings';
import { AppBackground } from '../components/AppBackground';
import { Bowl } from '../components/Bowl';
import { bowlSubjects } from '../domain/bowl';
import { CONTACT_EMAIL } from '../domain/contact';
import { useMusic } from '../lib/music';
import { applyNotificationSettings } from '../lib/notifications';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

/** Paramètres : apparence, musique, rappels, catégories, aide. */
export default function Parametres() {
  const { settings, updateSettings, subjects } = useAppState();
  const inBowl = bowlSubjects(subjects).length;
  const [capNote, setCapNote] = useState('');
  const { previewing, preview, stopPreview } = useMusic();
  const [newCat, setNewCat] = useState('');
  const [notifRefused, setNotifRefused] = useState(false);

  useEffect(() => () => stopPreview(), [stopPreview]);

  const setNotif = async (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    updateSettings(patch);
    const ok = await applyNotificationSettings(next);
    setNotifRefused(!ok);
    if (!ok) updateSettings({ reminderOn: false, monthlyNotifOn: false });
  };

  const pct = Math.round(settings.volume * 100);

  return (
    <PageScreen title="Paramètres" subtitle="Fond d’écran, contenant, durée de prière, musique, rappels : personnalise Prière Box à ton goût.">
      <Section title="Fond d’écran" />
      <View style={styles.preview}>
        <AppBackground size={{ width: 140, height: 280 }} />
      </View>
      <View style={styles.chips}>
        {BACKGROUNDS.map((b) => (
          <Chip key={b.id} label={b.label} selected={settings.background === b.id} onPress={() => updateSettings({ background: b.id })} />
        ))}
      </View>

      <Section title="Contenant des prières" />
      <View style={styles.bowlPreview}>
        <Bowl count={8} label="SUJETS" width={180} variant={settings.container} color={settings.containerColor} />
      </View>
      <View style={styles.chips}>
        {CONTAINERS.map((c) => (
          <Chip key={c.id} label={c.label} selected={settings.container === c.id} onPress={() => updateSettings({ container: c.id })} />
        ))}
      </View>
      <Text style={styles.sub}>Couleur</Text>
      <View style={styles.swatches}>
        {CONTAINER_COLORS.map((c) => {
          const on = settings.containerColor === c.id;
          return (
            <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={c.label} accessibilityState={{ selected: on }} onPress={() => updateSettings({ containerColor: c.id })} style={styles.swatchWrap}>
              <View style={[styles.swatch, { backgroundColor: c.fill, borderColor: on ? colors.gold : c.edge, borderWidth: on ? 3 : 1.5 }]} />
              <Text style={styles.swatchLabel}>{c.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Section title="Nombre de sujets dans le bol" />
      <View style={styles.chips}>
        {BOWL_CAPACITIES.map((n) => (
          <Chip
            key={n}
            label={`${n} sujets`}
            selected={settings.bowlCapacity === n}
            onPress={() => {
              if (n < inBowl) setCapNote(`Ton bol contient déjà ${inBowl} sujets : retire-en d'abord quelques-uns pour descendre à ${n}.`);
              else {
                setCapNote('');
                updateSettings({ bowlCapacity: n });
              }
            }}
          />
        ))}
      </View>
      <Text style={styles.hint}>{capNote || `Ton bol peut contenir jusqu'à ${settings.bowlCapacity} sujets (70 par défaut).`}</Text>

      <Section title="Durée de prière" />
      <View style={styles.chips}>
        {PRAYER_MINUTES.map((m) => (
          <Chip key={m} label={`${m} minutes`} selected={settings.prayerMinutes === m} onPress={() => updateSettings({ prayerMinutes: m })} />
        ))}
      </View>
      <Text style={styles.hint}>Le chronomètre de chaque prière dure le temps choisi (2 minutes par défaut).</Text>

      <Section title="Musique" />
      <Row label="Musique de fond">
        <Switch value={settings.musicOn} onValueChange={(v) => updateSettings({ musicOn: v })} trackColor={{ true: colors.sage }} />
      </Row>
      <Row label={`Volume : ${pct} %`}>
        <View style={styles.volume}>
          <RoundBtn label="−" a11y="Baisser le volume" onPress={() => updateSettings({ volume: clampVolume(settings.volume - 0.1) })} />
          <View style={styles.volBar}>
            <View style={[styles.volFill, { width: `${pct}%` }]} />
          </View>
          <RoundBtn label="+" a11y="Monter le volume" onPress={() => updateSettings({ volume: clampVolume(settings.volume + 0.1) })} />
        </View>
      </Row>
      {MELODIES.map((m) => {
        const chosen = settings.melody === m.id;
        const playing = previewing === m.id;
        return (
          <View key={m.id} style={[styles.melody, chosen && styles.melodyChosen]}>
            <Pressable accessibilityRole="button" style={{ flex: 1 }} onPress={() => updateSettings({ melody: m.id })}>
              <Text style={styles.melodyText}>{chosen ? '✓ ' : ''}{m.label}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Arrêter l’écoute' : `Écouter ${m.label}`} onPress={() => (playing ? stopPreview() : preview(m.id))} hitSlop={8}>
              <Text style={styles.listen}>{playing ? '❚❚ Pause' : '▶ Écouter'}</Text>
            </Pressable>
          </View>
        );
      })}

      <Section title="Rappels" />
      <Row label="Rappel de prière quotidien">
        <Switch value={settings.reminderOn} onValueChange={(v) => setNotif({ reminderOn: v })} trackColor={{ true: colors.sage }} />
      </Row>
      {settings.reminderOn && (
        <Row label={`Heure : ${settings.reminderHour} h 00`}>
          <View style={styles.volume}>
            <RoundBtn label="−" a11y="Plus tôt" onPress={() => setNotif({ reminderHour: (settings.reminderHour + 23) % 24 })} />
            <RoundBtn label="+" a11y="Plus tard" onPress={() => setNotif({ reminderHour: (settings.reminderHour + 1) % 24 })} />
          </View>
        </Row>
      )}
      <Row label="Nouveaux défis le 1er du mois">
        <Switch value={settings.monthlyNotifOn} onValueChange={(v) => setNotif({ monthlyNotifOn: v })} trackColor={{ true: colors.sage }} />
      </Row>
      {notifRefused && <Text style={styles.warn}>Les notifications sont refusées. Autorise-les dans les réglages de ton téléphone.</Text>}

      <Section title="Mes catégories personnelles" />
      <View style={styles.chips}>
        {settings.customCategories.map((c) => (
          <Chip key={c} label={`${c}  ✕`} selected={false} onPress={() => updateSettings({ customCategories: settings.customCategories.filter((x) => x !== c) })} />
        ))}
      </View>
      <View style={styles.addRow}>
        <TextInput value={newCat} onChangeText={(t) => setNewCat(t.slice(0, 40))} placeholder="Nouvelle catégorie" placeholderTextColor={colors.textMuted} style={styles.input} />
        <Button
          label="Ajouter"
          disabled={!newCat.trim()}
          onPress={() => {
            updateSettings({ customCategories: addCustomCategory(settings.customCategories, newCat) });
            setNewCat('');
          }}
          style={{ marginLeft: 8, paddingHorizontal: 16 }}
        />
      </View>

      <Section title="Aide" />
      <Link label="Revoir le tutoriel" onPress={() => router.push({ pathname: '/tutoriel', params: { from: 'parametres' } })} />
      <Link label="Revoir le message d’attention" onPress={() => router.push({ pathname: '/attention', params: { from: 'menu' } })} />
      <Link label="Mes données personnelles" onPress={() => router.push('/donnees')} />
      <Link label="Politique de confidentialité" onPress={() => router.push('/confidentialite')} />
      <Link label={`Nous contacter : ${CONTACT_EMAIL}`} onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Prière Box')}`).catch(() => {})} />
    </PageScreen>
  );
}

function Section({ title }: { title: string }) {
  return <Text style={styles.section}>{title}</Text>;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      {children}
    </View>
  );
}

function RoundBtn({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress} style={styles.round}>
      <Text style={styles.roundText}>{label}</Text>
    </Pressable>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 13, fontWeight: '800', color: colors.gold, marginTop: 24, marginBottom: 8, letterSpacing: 1, textTransform: 'uppercase' },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  preview: { width: 140, height: 280, alignSelf: 'center', borderRadius: radius.lg, overflow: 'hidden', borderWidth: 2, borderColor: colors.beigeDark, marginBottom: 10, backgroundColor: colors.white },
  bowlPreview: { alignItems: 'center', marginBottom: 10 },
  sub: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 8, marginBottom: 6 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap' },
  swatchWrap: { alignItems: 'center', width: 64, marginBottom: 8 },
  swatch: { width: 36, height: 36, borderRadius: 18 },
  swatchLabel: { fontSize: 11, color: colors.textMuted, marginTop: 4, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.beige },
  rowLabel: { fontSize: 16, color: colors.text, flexShrink: 1 },
  volume: { flexDirection: 'row', alignItems: 'center' },
  volBar: { width: 90, height: 8, borderRadius: 4, backgroundColor: colors.beige, marginHorizontal: 8, overflow: 'hidden' },
  volFill: { height: 8, backgroundColor: colors.gold },
  round: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.beige, alignItems: 'center', justifyContent: 'center', marginLeft: 6 },
  roundText: { fontSize: 20, fontWeight: '800', color: colors.text },
  melody: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.beige, marginTop: 8 },
  melodyChosen: { borderColor: colors.gold, backgroundColor: '#FFFBEF' },
  melodyText: { fontSize: 15, color: colors.text },
  listen: { fontSize: 14, color: colors.sageDark, fontWeight: '700' },
  hint: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  warn: { color: colors.danger, marginTop: 8, fontSize: 14 },
  addRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  input: { flex: 1, borderWidth: 1, borderColor: colors.beigeDark, borderRadius: radius.md, padding: 12, fontSize: 16, color: colors.text },
  chevron: { fontSize: 22, color: colors.gold },
});
