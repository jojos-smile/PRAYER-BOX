import { StyleSheet, Text, View } from 'react-native';
import { PageScreen } from '../components/PageScreen';
import { dayKey } from '../domain/dates';
import { useState } from 'react';
import { Button } from '../components/Button';
import { canResetAll, canResetStats, computeStats } from '../domain/stats';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

/** Tableau des statistiques personnelles (jamais de classement entre utilisateurs). */
export default function Statistiques() {
  const { subjects, ledger, settings, updateSettings, resetAllProgress } = useAppState();
  const [confirm, setConfirm] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [allMsg, setAllMsg] = useState<string | null>(null);
  const resetAll = canResetAll(settings.progressResetAt, new Date());
  const doResetAll = async () => {
    setBusy(true);
    setAllMsg(null);
    try {
      await resetAllProgress();
      setAllMsg('Tout a été remis à zéro. Un nouveau départ avec le Seigneur !');
      setConfirmAll(false);
    } catch (e) {
      const m = String((e as { message?: string })?.message ?? '');
      setAllMsg(m.includes('semaine') ? 'Tu as déjà tout réinitialisé il y a moins de 7 jours.' : 'La réinitialisation a échoué. Vérifie ta connexion Internet et réessaie.');
    }
    setBusy(false);
  };
  const since = settings.statsResetAt;
  const st = computeStats(subjects, ledger, dayKey(new Date()), (iso) => dayKey(new Date(iso)), since);
  const reset = canResetStats(since, new Date());
  const rows: [string, number][] = [
    ['Prières terminées', st.prayersTotal],
    ["Prières aujourd'hui", st.prayersToday],
    ['Sujets déposés', st.subjectsDeposited],
    ['Sujets exaucés', st.subjectsAnswered],
    ['Défis réussis', st.challengesSucceeded],
    ['Défis abandonnés', st.challengesAbandoned],
    [since ? 'Points gagnés' : 'Points', st.points],
    ["Jours d'utilisation", st.daysOfUse],
  ];
  return (
    <PageScreen title="Mes statistiques" subtitle="Pour voir ton chemin, sans comparaison avec personne.">
      <View style={styles.grid}>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.tile}>
            <Text style={styles.value}>{value}</Text>
            <Text style={styles.label}>{label}</Text>
          </View>
        ))}
      </View>
      {since && <Text style={styles.since}>Statistiques depuis le {new Date(since).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.</Text>}

      {!confirm ? (
        <Button
          label="Effacer mes statistiques"
          variant="ghost"
          disabled={!reset.ok}
          onPress={() => setConfirm(true)}
          style={{ marginTop: 16 }}
        />
      ) : (
        <View style={styles.confirm}>
          <Text style={styles.confirmText}>
            Tes compteurs repartiront de zéro. Tes points, ton niveau, tes sujets et tes défis sont conservés. Tu pourras recommencer dans 24 h.
          </Text>
          <Button label="Oui, effacer" onPress={() => { updateSettings({ statsResetAt: new Date().toISOString() }); setConfirm(false); }} style={{ marginTop: 12 }} />
          <Button label="Annuler" variant="ghost" onPress={() => setConfirm(false)} style={{ marginTop: 8 }} />
        </View>
      )}
      {!reset.ok && <Text style={styles.since}>Effacement possible dans {reset.hoursLeft} h (une fois toutes les 24 h).</Text>}

      <View style={styles.danger}>
        <Text style={styles.dangerTitle}>Tout réinitialiser</Text>
        <Text style={styles.confirmText}>
          Remet à zéro tes points, ton niveau, tes défis et ton tableau « Ma journée ». Tes sujets de prière et tes prières exaucées sont conservés. Possible une fois par semaine.
        </Text>
        {!confirmAll ? (
          <Button label="Tout réinitialiser" variant="ghost" disabled={!resetAll.ok || busy} onPress={() => setConfirmAll(true)} style={{ marginTop: 12 }} />
        ) : (
          <>
            <Text style={[styles.confirmText, { fontWeight: '800', marginTop: 10 }]}>Es-tu sûr(e) ? Cette action est définitive.</Text>
            <Button label={busy ? 'Réinitialisation…' : 'Oui, tout remettre à zéro'} disabled={busy} onPress={doResetAll} style={{ marginTop: 10, backgroundColor: colors.danger }} />
            <Button label="Annuler" variant="ghost" onPress={() => setConfirmAll(false)} style={{ marginTop: 8 }} />
          </>
        )}
        {!resetAll.ok && <Text style={styles.since}>Prochaine réinitialisation possible dans {resetAll.daysLeft} jour{resetAll.daysLeft > 1 ? 's' : ''}.</Text>}
        {allMsg && <Text style={styles.since}>{allMsg}</Text>}
      </View>
    </PageScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: { width: '48%', backgroundColor: colors.beige, borderRadius: radius.lg, padding: 16, marginBottom: 12 },
  value: { fontSize: 30, fontWeight: '900', color: colors.gold, fontVariant: ['tabular-nums'] },
  label: { fontSize: 14, color: colors.text, marginTop: 4 },
  since: { fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: 8 },
  confirm: { backgroundColor: colors.beige, borderRadius: radius.lg, padding: 16, marginTop: 16 },
  confirmText: { fontSize: 15, lineHeight: 22, color: colors.text },
  danger: { borderWidth: 1.5, borderColor: colors.danger, borderRadius: radius.lg, padding: 16, marginTop: 28 },
  dangerTitle: { fontSize: 17, fontWeight: '800', color: colors.danger, marginBottom: 6 },
});
