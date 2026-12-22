import { router } from 'expo-router';
import { useState } from 'react';
import { Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '../components/Button';
import { PageScreen } from '../components/PageScreen';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

/** Mes données personnelles : export (droit d'accès) et suppression du compte (droit à l'effacement). */
export default function Donnees() {
  const { exportData, deleteAccount, session } = useAppState();
  const [step, setStep] = useState<0 | 1>(0);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const doExport = async () => {
    await Share.share({ title: 'Mes données Prière Box', message: exportData() });
  };

  const doDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteAccount();
      router.dismissAll();
      router.replace('/');
    } catch {
      setError('La suppression a échoué. Vérifie ta connexion Internet et réessaie.');
      setBusy(false);
    }
  };

  return (
    <PageScreen title="Mes données personnelles" subtitle={`Compte : ${session?.user.email ?? ''}`}>
      <Text style={styles.p}>
        Tes sujets de prière, tes points, tes défis et ton suivi quotidien sont enregistrés sur ton téléphone et sauvegardés en ligne de façon sécurisée. Toi seul(e) peux les voir. Seuls les sujets que tu déposes dans un salon de prière sont visibles par les personnes de ce salon, jusqu’à la fin de la session.
      </Text>

      <Text style={styles.h}>Exporter mes données</Text>
      <Text style={styles.p}>Reçois une copie complète de tes données (format JSON), à garder ou à envoyer où tu veux.</Text>
      <Button label="Exporter mes données" variant="sage" onPress={doExport} />

      <Text style={styles.h}>Supprimer mon compte</Text>
      <Text style={styles.p}>
        La suppression efface définitivement ton compte et toutes tes données, sur ce téléphone et en ligne. Cette action est irréversible. Pense à exporter tes témoignages avant.
      </Text>
      {step === 0 ? (
        <Button label="Supprimer mon compte" variant="ghost" onPress={() => setStep(1)} />
      ) : (
        <View style={styles.box}>
          <Text style={styles.p}>Pour confirmer, écris SUPPRIMER ci-dessous.</Text>
          <TextInput value={confirm} onChangeText={setConfirm} autoCapitalize="characters" placeholder="SUPPRIMER" placeholderTextColor={colors.textMuted} style={styles.input} />
          <Button label={busy ? 'Suppression…' : 'Supprimer définitivement'} disabled={confirm.trim() !== 'SUPPRIMER' || busy} onPress={doDelete} style={{ backgroundColor: colors.danger, marginTop: 12 }} />
          <Button label="Annuler" variant="ghost" onPress={() => { setStep(0); setConfirm(''); }} style={{ marginTop: 8 }} />
          {error && <Text style={styles.error}>{error}</Text>}
        </View>
      )}
    </PageScreen>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 24, marginBottom: 6 },
  p: { fontSize: 15, lineHeight: 22, color: colors.textMuted, marginBottom: 12 },
  box: { backgroundColor: colors.beige, borderRadius: radius.lg, padding: 16 },
  input: { borderWidth: 1, borderColor: colors.beigeDark, backgroundColor: colors.white, borderRadius: radius.md, padding: 12, fontSize: 16, color: colors.text },
  error: { color: colors.danger, marginTop: 10 },
});
