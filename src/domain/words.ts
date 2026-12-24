export const MAX_SUBJECT_WORDS = 40;
/** Longueur acceptée par la base de données : au-delà, le sujet ne serait pas sauvegardé en ligne. */
export const MAX_SUBJECT_CHARS = 400;

/** Compte les mots d'un sujet (séparés par des espaces ; « l'Éternel » compte pour un mot). */
export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/u).length;
}

export function isValidSubjectText(text: string): boolean {
  const n = countWords(text);
  return n >= 1 && fitsSubject(text);
}

/** Le texte en cours d'écriture reste-t-il dans les limites ? */
export function fitsSubject(text: string): boolean {
  return countWords(text) <= MAX_SUBJECT_WORDS && text.trim().length <= MAX_SUBJECT_CHARS;
}
