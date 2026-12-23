export interface TutorialStep {
  icon: string;
  title: string;
  body: string;
}

/** Les étapes du tutoriel de prise en main. */
export const TUTORIAL_STEPS: TutorialStep[] = [
  { icon: '✍️', title: 'Écris tes sujets de prière', body: 'Choisis une catégorie, puis écris ton sujet en 20 mots maximum. Le compteur t’aide.' },
  { icon: '🥣', title: 'Dépose-les dans le bol', body: 'Ton papier se roule et tombe dans le bol. Il peut contenir jusqu’à 70 sujets (de 10 à 100, réglable dans les paramètres).' },
  { icon: '🙏', title: 'Touche « PRIÈRE »', body: 'Dès 2 sujets, un papier est tiré au hasard. Les sujets déjà tirés reviennent moins souvent.' },
  { icon: '⏱️', title: 'Prie 2 minutes', body: 'Le chronomètre t’accompagne (durée réglable dans les paramètres : 2, 3, 5, 10 ou 15 minutes). Chaque prière terminée rapporte 1 point (9 par jour au maximum).' },
  { icon: '🎉', title: 'Dieu a exaucé !', body: 'Quand une prière est exaucée, range-la dans le petit bol des exaucées et écris ton témoignage.' },
  { icon: '🎡', title: 'Mes défis', body: 'Une fois par mois, fais tourner la roue : 2 ou 3 défis t’attendent. Un défi réussi rapporte 10 points.' },
  { icon: '🤝', title: 'Invitation', body: 'Crée un salon de prière et invite jusqu’à 6 personnes avec un code, ou rejoins le salon d’un proche. Vous priez ensemble pour les sujets de chacun.' },
  { icon: '📅', title: 'Ma journée', body: 'Coche tes actions du jour d’une croix jaune : prière, lecture de la Bible, louange… 1 point par croix.' },
  { icon: '🔥', title: 'Ton avatar et tes niveaux', body: 'Touche ton avatar en bas à gauche : points, niveau, statistiques, musique, fond d’écran et paramètres.' },
];
