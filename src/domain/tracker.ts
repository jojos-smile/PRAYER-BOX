import { startOfDay } from './dates';

export const TRACKER_ACTIONS = [
  { id: 'bible', label: 'Lire / Méditer sa Bible' },
  { id: 'prayer', label: 'Prière' },
  { id: 'tongues', label: 'Prière en langue' },
  { id: 'proclamation', label: 'Proclamation' },
  { id: 'worship', label: 'Adoration / Louange' },
  { id: 'evangelism', label: 'Évangélisation' },
  { id: 'fellowship', label: 'Communion fraternelle' },
  { id: 'fasting', label: 'Jeûne' },
  { id: 'baptism', label: 'Nouvelle Naissance' },
] as const;

export type TrackerActionId = (typeof TRACKER_ACTIONS)[number]['id'];

/** Fenêtre de remplissage rétroactif (validée par JYV : 72 heures). */
export const RETRO_WINDOW_HOURS = 72;

export type CheckRefusal = 'future' | 'too_old';

/**
 * Peut-on cocher ou décocher une case pour le jour `day` ?
 * - jamais un jour futur ;
 * - un jour passé seulement si son début date de moins de 72 heures
 *   (en pratique : aujourd'hui, hier et avant-hier).
 */
export function canEditDay(day: Date, now: Date): { ok: true } | { ok: false; reason: CheckRefusal } {
  const d = startOfDay(day).getTime();
  const today = startOfDay(now).getTime();
  if (d > today) return { ok: false, reason: 'future' };
  if (now.getTime() - d > RETRO_WINDOW_HOURS * 3600 * 1000) return { ok: false, reason: 'too_old' };
  return { ok: true };
}

/** Les deux tableaux du mois : du 1er au 15, puis du 16 au dernier jour. */
export function monthHalves(daysInMonth: number): [number[], number[]] {
  const all = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  return [all.slice(0, 15), all.slice(15)];
}

/** Clé d'événement de points d'une croix : « tracker:AAAA-MM-JJ:action ». */
export const trackerKey = (day: string, actionId: string) => `tracker:${day}:${actionId}`;

/** Actions retenues pour les statistiques du mois (partie 8.7). */
export const STAT_ACTIONS: { id: TrackerActionId; label: string }[] = [
  { id: 'bible', label: 'Lecture biblique' },
  { id: 'prayer', label: 'Prière' },
  { id: 'tongues', label: 'Prière en langue' },
  { id: 'worship', label: 'Adoration' },
  { id: 'evangelism', label: 'Évangélisation' },
  { id: 'fellowship', label: 'Communion fraternelle' },
  { id: 'fasting', label: 'Jeûne' },
];

/**
 * Résumé d'un mois : pour chaque action, le nombre de jours cochés et le pourcentage
 * par rapport aux jours déjà écoulés du mois (le mois entier s'il est passé).
 */
export function monthSummary(checked: ReadonlySet<string>, year: number, month1to12: number, now: Date) {
  const total = new Date(year, month1to12, 0).getDate();
  const isCurrent = now.getFullYear() === year && now.getMonth() + 1 === month1to12;
  const isFuture = new Date(year, month1to12 - 1, 1) > now;
  const elapsed = isFuture ? 0 : isCurrent ? now.getDate() : total;
  const mm = String(month1to12).padStart(2, '0');
  return STAT_ACTIONS.map((a) => {
    let days = 0;
    for (let d = 1; d <= total; d++) {
      if (checked.has(trackerKey(`${year}-${mm}-${String(d).padStart(2, '0')}`, a.id))) days++;
    }
    return { ...a, days, elapsed, percent: elapsed ? Math.round((days / elapsed) * 100) : 0 };
  });
}
