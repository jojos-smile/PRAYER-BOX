export interface Family {
  id: string;
  label: string;
  icon: string;
  topics: string[];
}

/** Familles de sujets de prière (cahier des charges, partie 4.1). */
export const FAMILIES: readonly Family[] = [
  {
    id: 'spirituel', label: 'Vie spirituelle', icon: '🕊️',
    topics: [
      'Vie spirituelle', 'Sanctification', 'Repentance', 'Obéissance', 'Foi', 'Être affermi dans la foi',
      "Renouvellement de l'intelligence", 'Péchés', 'Addictions', 'Maîtrise de soi', 'Porter du fruit', 'Sagesse',
      'Discernement', 'Dons spirituels', 'Baptême', 'Nouvelle naissance', 'Protection de Dieu', 'Mensonge du diable',
      'Fidélité', 'Fidélité dans les petites choses', "Prier pour la soif de l'Éternel", 'Prier pour achever la course',
      'Prier pour être focalisé sur Dieu et sa Parole', 'Accepter la volonté de Dieu', 'Révélation de la Parole', 'Consolider sa foi',
      'Conducteurs', 'Réseau', "Unité dans l'Église",
    ],
  },
  {
    id: 'famille', label: 'Famille et relations', icon: '🏡',
    topics: [
      'Famille', 'Père', 'Mère', 'Tante', 'Oncle', 'Cousin(e)s', 'Frères et sœurs', 'Un frère', 'Une sœur', 'Proches', 'Amis',
      'Relations', 'Couple', 'Époux', 'Épouse', 'Cheminement', 'Fiançailles', 'Mariage', 'Enfants', 'Éducation', 'Pardon',
      'Blessures', 'Abandon', 'Réconciliation', 'Querelles et disputes', 'Restauration', 'Amour', 'Deuils',
    ],
  },
  {
    id: 'sante', label: 'Santé et bien-être', icon: '🌿',
    topics: [
      'Santé', 'Santé mentale', 'Santé physique', 'Maladie', 'Hospitalisation', 'Guérison', 'Consolation', 'Paix', 'Sommeil', 'Peur et détresse', 'Temps difficile',
      "Guérison de l'anxiété", 'Dépression', 'Stabilité émotionnelle', 'Paix intérieure', 'La gestion du temps', 'Équilibre travail / repos', 'Santé de ma famille', 'Santé des proches',
    ],
  },
  {
    id: 'pro', label: 'Vie professionnelle et matérielle', icon: '💼',
    topics: ['Travail', "Recherche d'emploi", 'Examens', 'Appartement / Maison', 'Dettes', 'Soucis financiers', 'Titre de séjour', 'Déplacement', 'Voyage', 'Échec', 'Soucis de la vie', 'Bénédiction'],
  },
  {
    id: 'evangelisation', label: 'Évangélisation', icon: '📣',
    topics: [
      'Évangélisation des rues', 'Les ouvriers de la moisson', 'La moisson', 'Prier pour les autorités', "L'État du pays",
      'Rencontrer une personne de paix', 'Nouvelle naissance',
    ],
  },
  {
    id: 'caractere', label: 'Caractère et restauration', icon: '🌱',
    topics: [
      'La maîtrise de soi', 'La maîtrise de la langue', 'Colère', 'Fortification', 'Changement', 'Peur', 'La fidélité dans les petites choses',
      'Hypocrisie', 'Restauration', 'La jalousie', 'Manque de douceur', "L'humilité", 'Transformation du caractère',
      'Guérison des blessures du passé', 'Guérison du rejet / abandon', "Restauration de l'estime de soi", 'Restauration spirituelle',
      "Restauration de l'identité", "Libération de l'amertume", "Renouvellement de l'intelligence",
      'Mensonge', 'Impudicité', 'Miséricorde de Dieu', 'Repentance', 'Pardon',
    ],
  },
  {
    id: 'reconnaissance', label: 'Reconnaissance', icon: '🙌',
    topics: ['Rendre gloire à Dieu', 'Actions de grâce', 'Remerciements', 'Bénir la journée'],
  },
];

export const OTHER_FAMILY_ID = 'autres';

/** Identifiant stable d'un sujet de catégorie : « famille/libellé ». */
export function categoryId(familyId: string, topic: string): string {
  return `${familyId}/${topic}`;
}

/** Anciennes familles renommées : les sujets déjà écrits gardent une famille reconnue. */
const LEGACY_FAMILIES: Record<string, string> = { eglise: 'evangelisation' };

export function familyOf(catId: string): Family | undefined {
  const fam = catId.slice(0, Math.max(0, catId.indexOf('/')));
  const id = LEGACY_FAMILIES[fam] ?? fam;
  return FAMILIES.find((f) => f.id === id);
}

export function categoryLabel(catId: string): string {
  const i = catId.indexOf('/');
  return i >= 0 ? catId.slice(i + 1) : catId;
}
