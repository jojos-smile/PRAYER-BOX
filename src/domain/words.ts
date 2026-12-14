export const MAX_SUBJECT_WORDS = 20;

/** Compte les mots d'un sujet (séparés par des espaces ; « l'Éternel » compte pour un mot). */
export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/u).length;
}

export function isValidSubjectText(text: string): boolean {
  const n = countWords(text);
  return n >= 1 && n <= MAX_SUBJECT_WORDS;
}
