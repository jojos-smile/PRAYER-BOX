export interface Challenge {
  id: number;
  title: string;
  duration: string;
  /** true pour les 4 défis bonus : absents de la roue, jamais montrés avant d'être tirés. */
  bonus: boolean;
  healthNotice?: string;
}

const FASTING_NOTICE =
  "Adapte ce jeûne à ta santé. Le jeûne à sec est déconseillé ; en cas de traitement, grossesse ou maladie, demande l'avis d'un médecin.";

const TITLES: string[] = [
  'Passer une journée (24 h) sans réseaux sociaux.',
  'Passer 48 h sans réseaux sociaux.',
  'Apprendre un verset biblique par cœur et le partager à ton église ou ton réseau.',
  'Appeler un frère ou une sœur en Christ et prendre de ses nouvelles.',
  "Partager l'Évangile avec une personne non née de nouveau de ton choix.",
  'Écrire 10 sujets de reconnaissance envers Dieu.',
  "Éliminer une distraction qui t'éloigne de tes objectifs spirituels : l'écrire sur un papier et appeler un frère ou une sœur comme témoin.",
  'Lire et méditer Éphésiens 6, puis partager ta compréhension à ton église ou ton réseau.',
  "Étudier Galates 5 : noter les fruits que tu n'as pas encore manifestés et appeler un frère ou une sœur pour prier pour toi.",
  'Te lever à 6 h du matin pour adorer Dieu pendant 1 heure.',
  'Encourager et respecter les personnes en service : policiers, gendarmes, militaires, pompiers ou soignants.',
  'Cette semaine, prier pour 3 personnes de ton quotidien (caissier·ère, boulanger·ère, voisin·e) : échanger quelques mots chaleureux et prier discrètement, ou avec leur accord.',
  "Évangéliser avec un frère ou une sœur d'une autre église ou d'un autre réseau, pour vivre l'unité du corps de Christ.",
  "Évangéliser seul·e dans la rue : aborder au moins 10 personnes et leur annoncer l'Évangile.",
  'Prier en langues 10 minutes au téléphone avec un frère ou une sœur, pour un temps d\'édification mutuelle.',
  'Prier en langues pendant 2 heures dans la journée, en réservant des plages horaires.',
  'Prier en langues pendant 3 heures dans la journée.',
  'Faire un jeûne de 24 heures pour consacrer une journée entière à la recherche de Dieu.',
  "Offrir une Bible à une personne qui cherche Dieu et qui n'en a pas.",
  'Prier pour 5 personnes en 24 heures : contacter 5 proches pour leur demander comment prier pour eux.',
  'Prier pour 10 personnes en 24 heures, puis 15 personnes en 48 heures.',
  "Laver les pieds d'un frère, d'une sœur ou de ton conjoint, avec son consentement, à l'image de Jésus.",
  'Visiter un frère ou une sœur qui traverse des difficultés : présence, écoute et prière.',
  "Envoyer un verset que tu ne comprends pas à un frère ou une sœur mature et en discuter ensemble.",
  'Prendre des nouvelles de 3 personnes en 24 heures, par un message ou un appel sincère.',
  "Prendre des nouvelles d'une personne à qui tu n'as pas parlé depuis au moins 3 jours.",
  'Aller prier pour ton voisinage (seul·e ou à plusieurs) : prier pour au moins 2 voisins dans le mois.',
  'Confier une peur ou une inquiétude à un frère ou une sœur et demander du soutien.',
  'Dire « je t\'aime » à un proche dans les 24 heures.',
  "Offrir un cadeau à un frère ou une sœur d'une autre église ou d'une autre fellowship.",
  "Écrire et remettre en main propre une lettre d'encouragement à un frère ou une sœur.",
  "Complimenter sincèrement un frère (entre frères) ou une sœur (entre sœurs) sur une qualité, un fruit de l'Esprit ou un effort.",
  'Dessiner un lieu aimé, le partager à ton réseau ou ton église et raconter pourquoi il compte.',
  "Publier en story, pendant 24 h, une vidéo d'une minute sur ta conversion.",
  "Créer un chant de louange dans le mois et le partager à l'église ou au groupe de prière.",
  'Proposer une aide matérielle ou financière, selon tes moyens, à un frère ou une sœur dans le besoin.',
  // Défis bonus (37 à 40)
  "Évangéliser dans le métro, le RER ou les transports : partager une parole d'espérance ou proposer la prière.",
  'Appeler un frère ou une sœur pour louer Dieu ensemble sur au moins 2 chants.',
  "Partager une parole, une connaissance ou une pensée reçue dans la prière lors d'un temps d'église.",
  'Prier pour un baptême (par immersion totale) dans le mois.',
];

const W = 'Dans la semaine';
const M = 'Dans le mois';
const DURATIONS = [
  '24 h', '48 h', M, W, M, '24 h', W, W, W, '1 matinée', M, W, M, '1 journée', '10 minutes', '1 journée', '1 journée',
  '24 h', M, '24 h', '24 h puis 48 h', M, M, W, '24 h', '24 h', M, W, '24 h', M, M, W, M, '24 h', M, M,
  M, W, M, M,
];

export const CHALLENGES: readonly Challenge[] = TITLES.map((title, i) => ({
  id: i + 1,
  title,
  duration: DURATIONS[i],
  bonus: i >= 36,
  healthNotice: i + 1 === 18 ? FASTING_NOTICE : undefined,
}));

export const WHEEL_CHALLENGES = CHALLENGES.filter((c) => !c.bonus);

/** Un défi bonus a moitié moins de chances d'être tiré qu'un défi de la roue. */
const BONUS_WEIGHT = 0.5;

/**
 * Tirage mensuel : 2 ou 3 défis différents, hors défis en cours ou déjà réussis.
 * Un défi refusé ou abandonné peut revenir.
 */
export function drawMonthlyChallenges(excludedIds: ReadonlySet<number>, random: () => number = Math.random): Challenge[] {
  const pool = CHALLENGES.filter((c) => !excludedIds.has(c.id));
  const count = Math.min(pool.length, random() < 0.5 ? 2 : 3);
  const picked: Challenge[] = [];
  const remaining = [...pool];
  while (picked.length < count) {
    const weights = remaining.map((c) => (c.bonus ? BONUS_WEIGHT : 1));
    let r = random() * weights.reduce((a, b) => a + b, 0);
    let idx = remaining.length - 1;
    for (let i = 0; i < remaining.length; i++) {
      r -= weights[i];
      if (r < 0) { idx = i; break; }
    }
    picked.push(remaining[idx]);
    remaining.splice(idx, 1);
  }
  return picked;
}

/** La roue ne tourne qu'une fois par mois civil. */
export function canSpinWheel(lastSpinMonth: string | undefined, currentMonth: string): boolean {
  return lastSpinMonth !== currentMonth;
}
