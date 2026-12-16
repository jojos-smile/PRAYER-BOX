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
    topics: ['Santé', 'Santé mentale', 'Santé physique', 'Maladie', 'Hospitalisation', 'Guérison', 'Consolation', 'Paix', 'Sommeil', 'Peur et détresse', 'Temps difficile'],
  },
  {
    id: 'pro', label: 'Vie professionnelle et matérielle', icon: '💼',
    topics: ['Travail', "Recherche d'emploi", 'Examens', 'Appartement / Maison', 'Dettes', 'Soucis financiers', 'Titre de séjour', 'Déplacement', 'Voyage', 'Échec', 'Soucis de la vie', 'Bénédiction'],
  },
  {
    id: 'eglise', label: 'Église et évangélisation', icon: '⛪',
    topics: [
      'Conducteurs', 'Saints et serviteurs de Dieu', "Unité dans l'Église", 'Fellowship', 'Évangélisation', 'La moisson', 'Autorités',
      'Pays', 'Ceux qui sont affligés', 'Les SDF', 'La famine', 'Les agressions physiques', 'Communion fraternelle',
    ],
  },
  {
    id: 'caractere', label: 'Caractère et restauration', icon: '🌱',
    topics: ['Fortification', 'Changement', 'Colère', 'Hypocrisie', 'Mensonge', 'Impudicité', 'Peur', 'Miséricorde de Dieu', 'Restauration', 'Repentance', 'Pardon'],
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

export function familyOf(catId: string): Family | undefined {
  return FAMILIES.find((f) => catId.startsWith(`${f.id}/`));
}

export function categoryLabel(catId: string): string {
  const i = catId.indexOf('/');
  return i >= 0 ? catId.slice(i + 1) : catId;
}
