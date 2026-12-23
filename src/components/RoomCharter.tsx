import { StyleSheet, Text, View } from 'react-native';
import { CONTACT_EMAIL } from '../domain/contact';
import { colors } from '../theme';

const RULES = [
  'Parle avec amour et respect. Les insultes, menaces, moqueries, propos haineux ou à caractère sexuel sont interdits.',
  'Ce qui est confié dans un salon reste dans le salon : ne répète pas et ne photographie pas les sujets des autres.',
  'Ne donne pas d’informations privées sur toi ou sur une autre personne (adresse, téléphone, dossier médical…).',
  'Ne demande jamais d’argent et ne fais pas de publicité. Les liens et les fichiers sont bloqués.',
  'Les propos inappropriés sont refusés : deux avertissements, puis l’éjection du salon et une exclusion de 6 heures. Elle s’allonge à chaque récidive, jusqu’à devenir définitive.',
  `Un problème ? Touche la personne ou son message pour la signaler ou la bloquer. L’éditeur examine les signalements et peut retirer l’accès aux salons. Tu peux aussi écrire à ${CONTACT_EMAIL}.`,
  'Tes sujets, ton prénom et ton avatar sont visibles par les personnes du salon. Les sujets et les messages sont effacés à la fin de la session.',
];

/** Charte des salons : à accepter avant d'écrire à d'autres utilisateurs. */
export function RoomCharter() {
  return (
    <View>
      {RULES.map((r) => (
        <View key={r} style={styles.row}>
          <Text style={styles.dot}>•</Text>
          <Text style={styles.text}>{r}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginBottom: 8 },
  dot: { color: colors.gold, fontSize: 16, width: 16, fontWeight: '900' },
  text: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.text },
});
