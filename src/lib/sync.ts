import { Subject } from '../domain/bowl';
import { Ledger, PointEvent } from '../domain/points';
import { readJSON, writeJSON } from '../storage/kv';
import { supabase } from './supabase';

/**
 * File d'attente de synchronisation : chaque modification est d'abord enregistrée
 * sur l'appareil, puis envoyée au serveur dès que possible (hors ligne : au prochain essai).
 */
interface Pending {
  subjects: string[];
  subjectDeletes: string[];
  events: string[];
  eventDeletes: string[];
}

const EMPTY: Pending = { subjects: [], subjectDeletes: [], events: [], eventDeletes: [] };
const key = (uid: string) => `u:${uid}:pending.v1`;
const uniq = (a: string[]) => Array.from(new Set(a));

export function enqueue(uid: string, patch: Partial<Pending>): void {
  const p = { ...EMPTY, ...readJSON<Partial<Pending>>(key(uid), {}) };
  writeJSON(key(uid), {
    subjects: uniq([...p.subjects, ...(patch.subjects ?? [])]),
    subjectDeletes: uniq([...p.subjectDeletes, ...(patch.subjectDeletes ?? [])]),
    events: uniq([...p.events, ...(patch.events ?? [])]),
    eventDeletes: uniq([...p.eventDeletes, ...(patch.eventDeletes ?? [])]),
  });
}

function subjectRow(s: Subject) {
  return {
    id: s.id,
    category_id: s.categoryId,
    text: s.text,
    status: s.status,
    previous_status: s.previousStatus ?? null,
    draws: s.draws,
    prayers: s.prayers,
    answered_at: s.answeredAt ?? null,
    testimony: s.testimony ?? null,
    trashed_at: s.trashedAt ?? null,
    created_at: s.createdAt,
    updated_at: s.updatedAt,
  };
}

let flushing = false;

/** Envoie ce qui est en attente. Sans effet si une synchronisation est déjà en cours. */
export async function flush(uid: string, subjects: Subject[], ledger: Ledger): Promise<void> {
  if (flushing) return;
  flushing = true;
  try {
    const p = { ...EMPTY, ...readJSON<Partial<Pending>>(key(uid), {}) };
    const done: Pending = { ...EMPTY };

    if (p.subjectDeletes.length) {
      const { error } = await supabase.from('subjects').delete().in('id', p.subjectDeletes);
      if (!error) done.subjectDeletes = p.subjectDeletes;
    }
    const rows = subjects.filter((s) => p.subjects.includes(s.id)).map(subjectRow);
    if (rows.length) {
      const { error } = await supabase.from('subjects').upsert(rows);
      if (!error) done.subjects = p.subjects;
    } else done.subjects = p.subjects;

    if (p.eventDeletes.length) {
      const { error } = await supabase.from('point_events').delete().in('key', p.eventDeletes);
      if (!error) done.eventDeletes = p.eventDeletes;
    }
    const events = ledger.events.filter((e) => p.events.includes(e.key));
    if (events.length) {
      const { error } = await supabase
        .from('point_events')
        .upsert(events.map((e) => ({ key: e.key, kind: e.kind, day: e.day, amount: e.amount, at: e.at })), {
          onConflict: 'user_id,key',
          ignoreDuplicates: true,
        });
      if (!error) done.events = p.events;
    } else done.events = p.events;

    // Retire de la file ce qui est parti, en gardant ce qui a été ajouté entre-temps.
    const now = { ...EMPTY, ...readJSON<Partial<Pending>>(key(uid), {}) };
    writeJSON(key(uid), {
      subjects: now.subjects.filter((id) => !done.subjects.includes(id)),
      subjectDeletes: now.subjectDeletes.filter((id) => !done.subjectDeletes.includes(id)),
      events: now.events.filter((k) => !done.events.includes(k)),
      eventDeletes: now.eventDeletes.filter((k) => !done.eventDeletes.includes(k)),
    });
  } catch {
    // Hors ligne : tout reste dans la file pour le prochain essai.
  } finally {
    flushing = false;
  }
}

/** Récupère les données du compte depuis le serveur (nouvel appareil ou réinstallation). */
export async function pullAll(): Promise<{ subjects: Subject[]; events: PointEvent[] } | null> {
  const [s, e] = await Promise.all([
    supabase.from('subjects').select('*'),
    supabase.from('point_events').select('key, kind, day, amount, at').order('at'),
  ]);
  if (s.error || e.error) return null;
  const subjects: Subject[] = (s.data ?? []).map((r) => ({
    id: r.id,
    categoryId: r.category_id,
    text: r.text,
    status: r.status,
    previousStatus: r.previous_status ?? undefined,
    draws: r.draws ?? [],
    prayers: r.prayers ?? [],
    answeredAt: r.answered_at ?? undefined,
    testimony: r.testimony ?? undefined,
    trashedAt: r.trashed_at ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
  return { subjects, events: (e.data ?? []) as PointEvent[] };
}
