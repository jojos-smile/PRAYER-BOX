import { StyleSheet, Text } from 'react-native';
import { PageScreen } from '../components/PageScreen';
import { colors } from '../theme';

export const PRIVACY_SECTIONS: [string, string][] = [
  ['Qui sommes-nous ?', 'Prière Box (PRIÈRE BOX par JYV) est une application chrétienne d’accompagnement de la vie de prière. Le responsable du traitement est l’éditeur de l’application, JYV.'],
  ['Données collectées', 'Ton adresse e-mail (pour ton compte), ton prénom et ton avatar, tes sujets de prière, tes prières exaucées et témoignages, tes points, tes défis, ton suivi quotidien et tes réglages. Aucune donnée de localisation, aucun contact, aucune publicité.'],
  ['Pourquoi ?', 'Uniquement pour faire fonctionner l’application et sauvegarder tes données d’un téléphone à l’autre. Tes données ne sont jamais vendues, ni partagées, ni utilisées pour du profilage.'],
  ['Base légale', 'Ton consentement, donné à la création du compte, et l’exécution du service que tu demandes.'],
  ['Sécurité', 'Les échanges sont chiffrés (HTTPS). Ton mot de passe est haché par notre hébergeur et n’est jamais lisible. Chaque utilisateur ne peut lire que ses propres données (règles de sécurité au niveau de la base).'],
  ['Hébergement', 'Les données sont hébergées par Supabase. La région choisie pour le projet détermine le lieu de stockage.'],
  ['Durée de conservation', 'Tant que ton compte existe. À la suppression du compte, toutes tes données sont effacées.'],
  ['Tes droits (RGPD)', 'Accès et portabilité : « Exporter mes données ». Effacement : « Supprimer mon compte ». Rectification : modifie ton profil et tes sujets à tout moment. Tu peux aussi saisir la CNIL (cnil.fr).'],
  ['Contact', 'Pour toute question sur tes données, écris à l’éditeur de l’application via la fiche de l’application sur l’App Store ou Google Play.'],
];

/** Politique de confidentialité (à relire par l'éditeur avant publication). */
export default function Confidentialite() {
  return (
    <PageScreen title="Politique de confidentialité" subtitle="Dernière mise à jour : décembre 2026">
      {PRIVACY_SECTIONS.map(([h, p]) => (
        <Text key={h}>
          <Text style={styles.h}>{h}{'\n'}</Text>
          <Text style={styles.p}>{p}{'\n\n'}</Text>
        </Text>
      ))}
    </PageScreen>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 17, fontWeight: '800', color: colors.text },
  p: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
});
