import { StyleSheet, Text, View } from 'react-native';
import { PageScreen } from '../components/PageScreen';
import { dayKey } from '../domain/dates';
import { computeStats } from '../domain/stats';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

/** Tableau des statistiques personnelles (jamais de classement entre utilisateurs). */
export default function Statistiques() {
  const { subjects, ledger } = useAppState();
  const st = computeStats(subjects, ledger, dayKey(new Date()), (iso) => dayKey(new Date(iso)));
  const rows: [string, number][] = [
    ['Prières terminées', st.prayersTotal],
    ["Prières aujourd'hui", st.prayersToday],
    ['Sujets déposés', st.subjectsDeposited],
    ['Sujets exaucés', st.subjectsAnswered],
    ['Défis réussis', st.challengesSucceeded],
    ['Défis abandonnés', st.challengesAbandoned],
    ['Points', st.points],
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
    </PageScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: { width: '48%', backgroundColor: colors.beige, borderRadius: radius.lg, padding: 16, marginBottom: 12 },
  value: { fontSize: 30, fontWeight: '900', color: colors.gold, fontVariant: ['tabular-nums'] },
  label: { fontSize: 14, color: colors.text, marginTop: 4 },
});
