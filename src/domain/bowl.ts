export const BOWL_MIN_TO_DRAW = 2;
/** Capacité du bol par défaut ; l'utilisateur peut la changer dans les paramètres. */
export const BOWL_CAPACITY = 70;
/** Capacités proposées dans les paramètres. */
export const BOWL_CAPACITIES = [10, 20, 30, 50, 70, 100] as const;
/** Plafond absolu (aussi vérifié par le serveur). */
export const MAX_BOWL_CAPACITY = 100;

export type SubjectStatus = 'library' | 'bowl' | 'answered' | 'trash';

export interface PrayerRecord {
  id: string;
  at: string; // ISO, fin de la prière
  seconds: number; // temps réellement prié (au plus la durée choisie)
}

export interface Subject {
  id: string;
  categoryId: string;
  text: string;
  status: SubjectStatus;
  /** Statut avant la corbeille, pour pouvoir restaurer. */
  previousStatus?: Exclude<SubjectStatus, 'trash'>;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  /** Dates et heures des tirages, du plus ancien au plus récent. */
  draws: string[]; // ISO
  prayers: PrayerRecord[];
  answeredAt?: string;
  testimony?: string;
  trashedAt?: string;
}

export function bowlSubjects(all: Subject[]): Subject[] {
  return all.filter((s) => s.status === 'bowl');
}

export function canAddToBowl(all: Subject[], capacity: number = BOWL_CAPACITY): boolean {
  return bowlSubjects(all).length < capacity;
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

export const PRAYER_SECONDS = 120;

/** Durée enregistrée d'une prière : entre 0 et la durée choisie (2 minutes par défaut). */
export function clampPrayerSeconds(elapsedMs: number, maxSeconds: number = PRAYER_SECONDS): number {
  return Math.max(0, Math.min(maxSeconds, Math.round(elapsedMs / 1000)));
}

/** Format MM:SS du chronomètre. */
export function formatClock(secondsLeft: number): string {
  const s = Math.max(0, Math.ceil(secondsLeft));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
