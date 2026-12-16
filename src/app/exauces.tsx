import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { PageScreen } from '../components/PageScreen';
import { SubjectList } from '../components/SubjectList';
import { categoryLabel } from '../domain/categories';
import { testimoniesExport } from '../domain/subjects';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

/** Le petit bol « PRIÈRES EXAUCÉES » : dates, témoignages, « Tout effacer ». */
export default function Exauces() {
  const { subjects, purgeSubjects } = useAppState();
  const [confirm, setConfirm] = useState(false);
  const answered = subjects.filter((s) => s.status === 'answered').sort((a, b) => (b.answeredAt ?? '').localeCompare(a.answeredAt ?? ''));

  const exportAll = () => Share.share({ message: testimoniesExport(subjects, categoryLabel) });

  return (
    <PageScreen title="Prières exaucées" subtitle="Garde la mémoire de ce que Dieu a fait. Chaque exaucement reste ici avec sa date et ton témoignage.">
      <SubjectList
        items={answered}
        actions={[]}
        empty="Aucune prière exaucée pour l'instant. Quand Dieu répond, appuie sur « DIEU A EXAUCÉ » après un tirage."
        extra={(s) => {
          const date = s.answeredAt ? `Exaucé le ${new Date(s.answeredAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}` : '';
          return s.testimony ? `${date}\nTémoignage : ${s.testimony}` : date;
        }}
      />
      {answered.length > 0 && !confirm && (
        <>
          <Button label="Partager ou enregistrer mes témoignages" variant="ghost" onPress={exportAll} style={{ marginTop: 12 }} />
          <Button label="Tout effacer" variant="ghost" onPress={() => setConfirm(true)} style={{ marginTop: 10 }} />
        </>
      )}
      {confirm && (
        <View style={styles.confirm}>
          <Text style={styles.confirmTitle}>Effacer les {answered.length} prières exaucées ?</Text>
          <Text style={styles.confirmText}>Elles seront supprimées définitivement, sur tous tes appareils. Pense à garder tes témoignages avant.</Text>
          <Button label="Garder mes témoignages d'abord" variant="sage" onPress={exportAll} style={{ marginTop: 12 }} />
          <Button
            label="Oui, tout effacer"
            onPress={() => {
              purgeSubjects((s) => s.status === 'answered');
              setConfirm(false);
            }}
            style={{ marginTop: 10, backgroundColor: colors.danger }}
          />
          <Button label="Annuler" variant="ghost" onPress={() => setConfirm(false)} style={{ marginTop: 10 }} />
        </View>
      )}
    </PageScreen>
  );
}

const styles = StyleSheet.create({
  confirm: { marginTop: 16, backgroundColor: colors.beige, borderRadius: radius.lg, padding: 16 },
  confirmTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  confirmText: { fontSize: 14, lineHeight: 20, color: colors.textMuted, marginTop: 6 },
});
