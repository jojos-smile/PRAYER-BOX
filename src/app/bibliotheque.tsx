import { useState } from 'react';
import { Text } from 'react-native';
import { PageScreen } from '../components/PageScreen';
import { SubjectList } from '../components/SubjectList';
import { moveToBowl, moveToTrash } from '../domain/subjects';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';

/** Bibliothèque personnelle : sujets conservés sans être dans le bol. */
export default function Bibliotheque() {
  const { subjects, applySubjects, settings } = useAppState();
  const [info, setInfo] = useState<string | null>(null);
  const kept = subjects.filter((s) => s.status === 'library');

  return (
    <PageScreen title="Ma bibliothèque" subtitle="Tes sujets gardés de côté. Dépose-les dans le bol quand tu veux.">
      {info && <Text style={{ color: colors.sageDark, marginBottom: 10 }}>{info}</Text>}
      <SubjectList
        items={kept}
        empty="Aucun sujet dans ta bibliothèque."
        actions={[
          {
            label: 'Déposer dans mon bol',
            tone: 'gold',
            onPress: (s) => {
              const r = applySubjects((list, now) => moveToBowl(list, s.id, now, settings.bowlCapacity));
              setInfo(r.ok ? 'Sujet déposé dans ton bol.' : `Ton bol contient déjà ${settings.bowlCapacity} sujets (modifiable dans les paramètres).`);
            },
          },
          { label: 'Corbeille', onPress: (s) => applySubjects((list, now) => moveToTrash(list, s.id, now)) },
        ]}
      />
    </PageScreen>
  );
}
