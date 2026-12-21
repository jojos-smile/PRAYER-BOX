import { useState } from 'react';
import { Text } from 'react-native';
import { PageScreen } from '../components/PageScreen';
import { SubjectList } from '../components/SubjectList';
import { restoreFromTrash } from '../domain/subjects';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';

/** Corbeille : restaurer un sujet ou le supprimer définitivement. */
export default function Corbeille() {
  const { subjects, applySubjects, purgeSubjects, settings } = useAppState();
  const [pending, setPending] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const trashed = subjects.filter((s) => s.status === 'trash');

  return (
    <PageScreen title="Corbeille" subtitle="Les sujets qui ne sont plus d'actualité. Tu peux les restaurer tant qu'ils ne sont pas supprimés définitivement.">
      {info && <Text style={{ color: colors.sageDark, marginBottom: 10 }}>{info}</Text>}
      <SubjectList
        items={trashed}
        empty="Ta corbeille est vide."
        extra={(s) => (pending === s.id ? 'Appuie encore une fois sur « Supprimer définitivement » pour l’effacer pour toujours.' : undefined)}
        actions={[
          {
            label: 'Restaurer',
            tone: 'gold',
            onPress: (s) => {
              const r = applySubjects((list, now) => restoreFromTrash(list, s.id, now, settings.bowlCapacity));
              setPending(null);
              if (r.ok) setInfo(r.subject.status === 'bowl' ? 'Sujet remis dans le bol.' : 'Le bol est plein : sujet remis dans ta bibliothèque.');
            },
          },
          {
            label: 'Supprimer définitivement',
            tone: 'danger',
            onPress: (s) => {
              if (pending !== s.id) return setPending(s.id);
              purgeSubjects((x) => x.id === s.id);
              setPending(null);
              setInfo('Sujet supprimé définitivement.');
            },
          },
        ]}
      />
    </PageScreen>
  );
}
