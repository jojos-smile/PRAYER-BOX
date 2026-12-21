import { BOWL_CAPACITY, bowlSubjects, Subject } from './bowl';
import { isValidSubjectText } from './words';

export type SubjectError = 'invalid_text' | 'bowl_full' | 'not_found';
export type Result = { ok: true; subjects: Subject[]; subject: Subject } | { ok: false; error: SubjectError };

const nowIso = (now: Date) => now.toISOString();

/** Nouveau sujet, déposé dans le bol ou gardé dans la bibliothèque. Jamais de suppression automatique. */
export function createSubject(
  subjects: Subject[], id: string, categoryId: string, text: string, toBowl: boolean, now: Date,
  capacity: number = BOWL_CAPACITY,
): Result {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (!isValidSubjectText(clean)) return { ok: false, error: 'invalid_text' };
  if (toBowl && bowlSubjects(subjects).length >= capacity) return { ok: false, error: 'bowl_full' };
  const subject: Subject = {
    id, categoryId, text: clean, status: toBowl ? 'bowl' : 'library',
    createdAt: nowIso(now), updatedAt: nowIso(now), draws: [], prayers: [],
  };
  return { ok: true, subjects: [...subjects, subject], subject };
}

function update(subjects: Subject[], id: string, fn: (s: Subject) => Subject | SubjectError): Result {
  const i = subjects.findIndex((s) => s.id === id);
  if (i < 0) return { ok: false, error: 'not_found' };
  const r = fn(subjects[i]);
  if (typeof r === 'string') return { ok: false, error: r };
  const next = [...subjects];
  next[i] = r;
  return { ok: true, subjects: next, subject: r };
}

/** Modifie uniquement le texte : catégorie et historique conservés. */
export function editText(subjects: Subject[], id: string, text: string, now: Date): Result {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (!isValidSubjectText(clean)) return { ok: false, error: 'invalid_text' };
  return update(subjects, id, (s) => ({ ...s, text: clean, updatedAt: nowIso(now) }));
}

export function moveToBowl(subjects: Subject[], id: string, now: Date, capacity: number = BOWL_CAPACITY): Result {
  if (bowlSubjects(subjects).length >= capacity) return { ok: false, error: 'bowl_full' };
  return update(subjects, id, (s) => ({ ...s, status: 'bowl', updatedAt: nowIso(now) }));
}

export function markDrawn(subjects: Subject[], id: string, now: Date): Result {
  return update(subjects, id, (s) => ({ ...s, draws: [...s.draws, nowIso(now)], updatedAt: nowIso(now) }));
}

export function addPrayer(subjects: Subject[], id: string, prayerId: string, seconds: number, now: Date): Result {
  return update(subjects, id, (s) => ({
    ...s, prayers: [...s.prayers, { id: prayerId, at: nowIso(now), seconds }], updatedAt: nowIso(now),
  }));
}

export function markAnswered(subjects: Subject[], id: string, now: Date): Result {
  return update(subjects, id, (s) => ({ ...s, status: 'answered', answeredAt: nowIso(now), updatedAt: nowIso(now) }));
}

export function setTestimony(subjects: Subject[], id: string, testimony: string, now: Date): Result {
  const t = testimony.trim().slice(0, 1000);
  return update(subjects, id, (s) => ({ ...s, testimony: t || undefined, updatedAt: nowIso(now) }));
}

export function moveToTrash(subjects: Subject[], id: string, now: Date): Result {
  return update(subjects, id, (s) =>
    s.status === 'trash' ? s : { ...s, previousStatus: s.status, status: 'trash', trashedAt: nowIso(now), updatedAt: nowIso(now) },
  );
}

/** Restaure depuis la corbeille. Si le bol est plein, le sujet revient dans la bibliothèque. */
export function restoreFromTrash(subjects: Subject[], id: string, now: Date, capacity: number = BOWL_CAPACITY): Result {
  const bowlFull = bowlSubjects(subjects).length >= capacity;
  return update(subjects, id, (s) => {
    if (s.status !== 'trash') return s;
    let status = s.previousStatus ?? 'bowl';
    if (status === 'bowl' && bowlFull) status = 'library';
    return { ...s, status, previousStatus: undefined, trashedAt: undefined, updatedAt: nowIso(now) };
  });
}

/** Suppression définitive (corbeille ou « Tout effacer » des prières exaucées). Renvoie les identifiants supprimés. */
export function purge(subjects: Subject[], predicate: (s: Subject) => boolean): { subjects: Subject[]; removed: string[] } {
  const removed = subjects.filter(predicate).map((s) => s.id);
  return { subjects: subjects.filter((s) => !predicate(s)), removed };
}

/** Texte exportable des témoignages, avant un « Tout effacer ». */
export function testimoniesExport(subjects: Subject[], label: (catId: string) => string): string {
  const answered = subjects.filter((s) => s.status === 'answered');
  const lines = answered.map((s) => {
    const date = s.answeredAt ? new Date(s.answeredAt).toLocaleDateString('fr-FR') : '';
    return `• ${date} · ${label(s.categoryId)}\n  ${s.text}${s.testimony ? `\n  Témoignage : ${s.testimony}` : ''}`;
  });
  return `Prière Box · Mes prières exaucées\n\n${lines.join('\n\n')}\n\n« À lui seul soit la gloire ! »`;
}
