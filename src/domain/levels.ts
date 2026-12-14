export interface Level {
  number: number;
  name: string;
  /** Points minimum (inclus) pour atteindre ce niveau. */
  min: number;
}

/**
 * Les 16 niveaux de PRAYER BOX. Chaque niveau va de `min` (inclus)
 * au `min` du niveau suivant (exclu). Le niveau 16 est ouvert.
 */
export const LEVELS: readonly Level[] = [
  { number: 1, name: 'Débutant(e)', min: 0 },
  { number: 2, name: 'Explorateur(trice)', min: 30 },
  { number: 3, name: 'Disciple attentif(ve)', min: 140 },
  { number: 4, name: 'Marcheur(se)', min: 560 },
  { number: 5, name: 'Persévérant(e)', min: 800 },
  { number: 6, name: 'Bâtisseur(se)', min: 1000 },
  { number: 7, name: 'Artisan(e) de paix', min: 1560 },
  { number: 8, name: 'Pilier', min: 2000 },
  { number: 9, name: 'Éclaireur(se) de constance', min: 2560 },
  { number: 10, name: 'Niveau 10', min: 3000 }, // nom à confirmer par JYV
  { number: 11, name: 'Colonne', min: 3700 },
  { number: 12, name: 'Formateur(trice)', min: 4000 },
  { number: 13, name: 'Vétéran(e) de la foi', min: 5000 },
  { number: 14, name: 'Sage', min: 6000 },
  { number: 15, name: 'Cœur fidèle', min: 6500 },
  { number: 16, name: 'Vétéran(e) engagé(e)', min: 10000 },
];

/**
 * Niveau correspondant au plus haut total de points jamais atteint.
 * On passe le maximum historique pour qu'une pénalité ne fasse jamais redescendre.
 */
export function levelFor(bestPoints: number): Level {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (bestPoints >= lvl.min) current = lvl;
  }
  return current;
}

/** Progression vers le niveau suivant, entre 0 et 1 (1 au niveau maximum). */
export function levelProgress(bestPoints: number): { level: Level; next?: Level; ratio: number } {
  const level = levelFor(bestPoints);
  const next = LEVELS.find((l) => l.number === level.number + 1);
  if (!next) return { level, ratio: 1 };
  return { level, next, ratio: (bestPoints - level.min) / (next.min - level.min) };
}
