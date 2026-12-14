export const BOWL_MIN_TO_DRAW = 5;
export const BOWL_CAPACITY = 40;

export type SubjectStatus = 'library' | 'bowl' | 'answered' | 'trash';

export interface Subject {
  id: string;
  categoryId: string;
  text: string;
  status: SubjectStatus;
  createdAt: string; // ISO
  /** Jours (clés AAAA-MM-JJ) et heures des tirages, du plus ancien au plus récent. */
  draws: string[]; // ISO
}

export function bowlSubjects(all: Subject[]): Subject[] {
  return all.filter((s) => s.status === 'bowl');
}

export function canAddToBowl(all: Subject[]): boolean {
  return bowlSubjects(all).length < BOWL_CAPACITY;
}

export function canDraw(all: Subject[]): boolean {
  return bowlSubjects(all).length >= BOWL_MIN_TO_DRAW;
}

/**
 * Poids de tirage d'un sujet pour la journée en cours :
 * - jamais tiré aujourd'hui : poids plein (1) ;
 * - déjà tiré aujourd'hui : poids faible, divisé à chaque nouveau tirage du jour ;
 * - jamais exclu (poids toujours > 0).
 */
export function drawWeight(subject: Subject, todayKey: string, toDayKey: (iso: string) => string): number {
  const timesToday = subject.draws.filter((iso) => toDayKey(iso) === todayKey).length;
  return timesToday === 0 ? 1 : 0.1 / timesToday;
}

/**
 * Tire un sujet du bol. S'il reste des sujets non tirés aujourd'hui, seuls ceux-là
 * sont candidats ; sinon tirage pondéré qui défavorise les plus tirés du jour.
 */
export function drawSubject(
  all: Subject[],
  todayKey: string,
  toDayKey: (iso: string) => string,
  random: () => number = Math.random,
): Subject | undefined {
  const pool = bowlSubjects(all);
  if (pool.length < BOWL_MIN_TO_DRAW) return undefined;
  const fresh = pool.filter((s) => drawWeight(s, todayKey, toDayKey) === 1);
  const candidates = fresh.length > 0 ? fresh : pool;
  const weights = candidates.map((s) => drawWeight(s, todayKey, toDayKey));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = random() * total;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r < 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}
