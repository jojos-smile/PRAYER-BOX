import { describe, expect, it } from 'vitest';
import { countWords, isValidSubjectText, MAX_SUBJECT_WORDS } from '../words';
import { LEVELS, levelFor, levelProgress } from '../levels';
import { BOWL_CAPACITY, canAddToBowl, canDraw, drawSubject, Subject } from '../bowl';
import {
  bestTotal, recordChallengeAbandon, recordChallengeSuccess, recordDailyOpen, recordPrayer,
  recordTrackerCheck, total, Ledger,
} from '../points';
import { canEditDay, monthHalves, TRACKER_ACTIONS } from '../tracker';
import { CHALLENGES, WHEEL_CHALLENGES, canSpinWheel, drawMonthlyChallenges } from '../challenges';
import { dayKey, daysInMonth, monthKey } from '../dates';

const now = new Date(2026, 11, 14, 10, 0);
const empty: Ledger = { events: [] };

function subj(id: string, draws: string[] = [], status: Subject['status'] = 'bowl'): Subject {
  return { id, categoryId: 'spirituel/Foi', text: 'x', status, createdAt: now.toISOString(), updatedAt: now.toISOString(), draws, prayers: [] };
}
const toDay = (iso: string) => dayKey(new Date(iso));

describe('sujets : limite de 40 mots', () => {
  it('compte les mots', () => {
    expect(countWords('')).toBe(0);
    expect(countWords("  Prier pour  l'Éternel ")).toBe(3);
  });
  it('accepte 40 mots, refuse 41, le vide et un texte trop long pour la base', () => {
    const w = (n: number) => Array(n).fill('mot').join(' ');
    expect(isValidSubjectText(w(MAX_SUBJECT_WORDS))).toBe(true);
    expect(MAX_SUBJECT_WORDS).toBe(40);
    expect(isValidSubjectText(w(41))).toBe(false);
    expect(isValidSubjectText('a'.repeat(401))).toBe(false);
    expect(isValidSubjectText('   ')).toBe(false);
  });
});

describe('bol : 2 à 70 sujets', () => {
  it('tirage activé à partir de 2', () => {
    expect(BOWL_CAPACITY).toBe(70);
    expect(canDraw([subj('1')])).toBe(false);
    expect(canDraw([subj('1'), subj('2')])).toBe(true);
  });
  it('ajout bloqué à 70, sans compter exaucés et corbeille', () => {
    const full = Array.from({ length: BOWL_CAPACITY }, (_, i) => subj(String(i)));
    expect(canAddToBowl(full)).toBe(false);
    expect(canAddToBowl([...full.slice(1), subj('a', [], 'answered')])).toBe(true);
  });
  it('privilégie les sujets non tirés aujourd\'hui', () => {
    const today = now.toISOString();
    const pool = [subj('a', [today]), subj('b', [today]), subj('c', [today]), subj('d', [today]), subj('e')];
    for (let i = 0; i < 50; i++) {
      expect(drawSubject(pool, dayKey(now), toDay)?.id).toBe('e');
    }
  });
  it('ne exclut jamais définitivement un sujet', () => {
    const today = now.toISOString();
    const pool = ['a', 'b', 'c', 'd', 'e'].map((id) => subj(id, id === 'a' ? [today, today, today] : [today]));
    const seen = new Set<string>();
    let seed = 0;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 5000; i++) seen.add(drawSubject(pool, dayKey(now), toDay, rnd)!.id);
    expect(seen.has('a')).toBe(true);
  });
});

describe('points', () => {
  it('1 point par jour d\'ouverture, même en rouvrant', () => {
    let l = recordDailyOpen(empty, '2026-12-14', now);
    l = recordDailyOpen(l, '2026-12-14', now);
    expect(total(l)).toBe(1);
    l = recordDailyOpen(l, '2026-12-15', now);
    expect(total(l)).toBe(2);
  });
  it('9 points de prière maximum par jour, même après 70 prières', () => {
    let l = empty;
    for (let i = 0; i < 70; i++) l = recordPrayer(l, '2026-12-14', `p${i}`, now).ledger;
    expect(total(l)).toBe(9);
    l = recordPrayer(l, '2026-12-15', 'p99', now).ledger;
    expect(total(l)).toBe(10);
  });
  it('une même prière ne compte qu\'une fois', () => {
    let l = recordPrayer(empty, '2026-12-14', 'p1', now).ledger;
    l = recordPrayer(l, '2026-12-14', 'p1', now).ledger;
    expect(total(l)).toBe(1);
  });
  it('défi réussi +10, abandons 0, -5, puis -2', () => {
    let l = recordChallengeSuccess(empty, 3, '2026-12', '2026-12-14', now);
    l = recordChallengeSuccess(l, 3, '2026-12', '2026-12-14', now);
    expect(total(l)).toBe(10);
    l = recordChallengeAbandon(l, 4, '2026-12', '2026-12-14', now);
    expect(total(l)).toBe(10);
    l = recordChallengeAbandon(l, 5, '2026-12', '2026-12-14', now);
    expect(total(l)).toBe(5);
    l = recordChallengeAbandon(l, 7, '2026-12', '2026-12-14', now);
    expect(total(l)).toBe(3);
    l = recordChallengeAbandon(l, 8, '2026-12', '2026-12-14', now);
    expect(total(l)).toBe(1);
    l = recordChallengeAbandon(l, 6, '2027-01', '2027-01-02', now);
    expect(total(l)).toBe(1);
    expect(bestTotal(l)).toBe(10);
  });
  it('Ma journée : +1 par croix, retiré si décochée, 9 maximum', () => {
    let l = empty;
    for (const a of TRACKER_ACTIONS) l = recordTrackerCheck(l, '2026-12-14', a.id, true, now);
    expect(total(l)).toBe(9);
    l = recordTrackerCheck(l, '2026-12-14', 'bible', false, now);
    expect(total(l)).toBe(8);
  });
});

describe('niveaux', () => {
  it('16 niveaux croissants sans trou', () => {
    expect(LEVELS).toHaveLength(16);
    LEVELS.slice(1).forEach((l, i) => expect(l.min).toBeGreaterThan(LEVELS[i].min));
  });
  it('bornes', () => {
    expect(levelFor(0).number).toBe(1);
    expect(levelFor(29).number).toBe(1);
    expect(levelFor(30).number).toBe(2);
    expect(levelFor(9999).number).toBe(15);
    expect(levelFor(60000).number).toBe(16);
    expect(levelProgress(60000).ratio).toBe(1);
    expect(levelProgress(85).ratio).toBe(0.5);
  });
});

describe('défis', () => {
  it('36 défis visibles et 4 bonus invisibles', () => {
    expect(CHALLENGES).toHaveLength(40);
    expect(WHEEL_CHALLENGES).toHaveLength(36);
    expect(CHALLENGES.filter((c) => c.bonus).map((c) => c.id)).toEqual([37, 38, 39, 40]);
  });
  it('tire 2 ou 3 défis distincts hors exclus', () => {
    for (let i = 0; i < 200; i++) {
      const picked = drawMonthlyChallenges(new Set([1, 2, 3]));
      expect([2, 3]).toContain(picked.length);
      expect(new Set(picked.map((c) => c.id)).size).toBe(picked.length);
      picked.forEach((c) => expect([1, 2, 3]).not.toContain(c.id));
    }
  });
  it('un seul tirage par mois, passage d\'année géré', () => {
    expect(canSpinWheel(undefined, '2026-12')).toBe(true);
    expect(canSpinWheel('2026-12', '2026-12')).toBe(false);
    expect(canSpinWheel('2026-12', monthKey(new Date(2027, 0, 1)))).toBe(true);
  });
});

describe('Ma journée : calendrier', () => {
  it('refuse le futur, accepte aujourd\'hui, hier et avant-hier (72 h), refuse avant', () => {
    expect(canEditDay(new Date(2026, 11, 15), now)).toEqual({ ok: false, reason: 'future' });
    expect(canEditDay(new Date(2026, 11, 14), now).ok).toBe(true);
    expect(canEditDay(new Date(2026, 11, 13), now).ok).toBe(true);
    expect(canEditDay(new Date(2026, 11, 12), now).ok).toBe(true);
    expect(canEditDay(new Date(2026, 11, 11), now)).toEqual({ ok: false, reason: 'too_old' });
  });
  it('deux tableaux par mois, février bissextile', () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    const [a, b] = monthHalves(daysInMonth(2026, 2));
    expect(a).toHaveLength(15);
    expect(b).toEqual([16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28]);
  });
});

import { authErrorMessage, isValidEmail, passwordProblem } from '../account';

describe('compte', () => {
  it('valide e-mail et mot de passe', () => {
    expect(isValidEmail('marie@exemple.fr')).toBe(true);
    expect(isValidEmail('marie@exemple')).toBe(false);
    expect(passwordProblem('court1')).not.toBeNull();
    expect(passwordProblem('motdepasse')).not.toBeNull();
    expect(passwordProblem('priere2026')).toBeNull();
  });
  it('traduit les erreurs', () => {
    expect(authErrorMessage('Invalid login credentials')).toBe('E-mail ou mot de passe incorrect.');
  });
});

import {
  addPrayer, createSubject, editText, markAnswered, moveToTrash, purge, restoreFromTrash,
} from '../subjects';
import { computeStats } from '../stats';
import { clampPrayerSeconds, formatClock } from '../bowl';

describe('sujets : cycle de vie', () => {
  const t = new Date(2026, 11, 16, 9, 0);
  it('crée, refuse 41 mots, bloque le 71e sans rien supprimer', () => {
    let list: Subject[] = [];
    expect(createSubject(list, 'x', 'c', Array(41).fill('a').join(' '), true, t).ok).toBe(false);
    for (let i = 0; i < 70; i++) {
      const r = createSubject(list, `s${i}`, 'c', 'Prier pour ma famille', true, t);
      if (!r.ok) throw new Error('inattendu');
      list = r.subjects;
    }
    const full = createSubject(list, 's70', 'c', 'Encore un', true, t);
    expect(full).toEqual({ ok: false, error: 'bowl_full' });
    expect(list).toHaveLength(70);
    const lib = createSubject(list, 'lib', 'c', 'Dans la bibliothèque', false, t);
    expect(lib.ok && lib.subject.status).toBe('library');
  });
  it('modifie le texte sans perdre catégorie ni historique', () => {
    let r = createSubject([], 'a', 'famille/Père', 'Mon père', true, t);
    if (!r.ok) throw new Error();
    r = addPrayer(r.subjects, 'a', 'p1', 90, t);
    if (!r.ok) throw new Error();
    r = editText(r.subjects, 'a', 'Le salut de mon père', t);
    expect(r.ok && r.subject.categoryId).toBe('famille/Père');
    expect(r.ok && r.subject.prayers).toHaveLength(1);
  });
  it('corbeille puis restauration au même endroit', () => {
    let r = createSubject([], 'a', 'c', 'Sujet', true, t);
    if (!r.ok) throw new Error();
    r = moveToTrash(r.subjects, 'a', t);
    expect(r.ok && r.subject.status).toBe('trash');
    if (!r.ok) throw new Error();
    r = restoreFromTrash(r.subjects, 'a', t);
    expect(r.ok && r.subject.status).toBe('bowl');
  });
  it('exaucé puis tout effacer', () => {
    let r = createSubject([], 'a', 'c', 'Sujet', true, t);
    if (!r.ok) throw new Error();
    r = markAnswered(r.subjects, 'a', t);
    if (!r.ok) throw new Error();
    const p = purge(r.subjects, (s) => s.status === 'answered');
    expect(p.removed).toEqual(['a']);
    expect(p.subjects).toHaveLength(0);
  });
  it('statistiques', () => {
    let r = createSubject([], 'a', 'c', 'Sujet', true, t);
    if (!r.ok) throw new Error();
    r = addPrayer(r.subjects, 'a', 'p1', 120, t);
    if (!r.ok) throw new Error();
    const st = computeStats(r.subjects, { events: [] }, dayKey(t), toDay);
    expect(st.prayersTotal).toBe(1);
    expect(st.prayersToday).toBe(1);
  });
});

describe('chronomètre', () => {
  it('02:00 maximum, format MM:SS', () => {
    expect(formatClock(120)).toBe('02:00');
    expect(formatClock(59.2)).toBe('01:00');
    expect(formatClock(-3)).toBe('00:00');
    expect(clampPrayerSeconds(500_000)).toBe(120);
    expect(clampPrayerSeconds(45_400)).toBe(45);
    expect(clampPrayerSeconds(2_000_000, 15 * 60)).toBe(900);
    expect(clampPrayerSeconds(400_000, 5 * 60)).toBe(300);
  });
});

import { hasSpun, setStatus, spin, wheelSuccessCount, wheelTargetAngle, ChallengeEntry } from '../challengeState';

describe('défis du mois', () => {
  const t = new Date(2026, 11, 16);
  let n = 0;
  const id = () => `e${n++}`;
  it('un seul tirage par mois, 2 ou 3 défis', () => {
    const r = spin([], '2026-12', t, id);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect([2, 3]).toContain(r.changed.length);
    expect(hasSpun(r.entries, '2026-12')).toBe(true);
    expect(spin(r.entries, '2026-12', t, id)).toEqual({ ok: false, error: 'already_spun' });
    expect(spin(r.entries, '2027-01', t, id).ok).toBe(true);
  });
  it('transitions : accepter puis terminer ; jamais terminer sans accepter', () => {
    const r = spin([], '2026-12', t, id);
    if (!r.ok) throw new Error();
    const e = r.changed[0];
    expect(setStatus(r.entries, e.id, 'succeeded', t).ok).toBe(false);
    const a = setStatus(r.entries, e.id, 'in_progress', t);
    if (!a.ok) throw new Error();
    const d = setStatus(a.entries, e.id, 'succeeded', t);
    expect(d.ok).toBe(true);
  });
  it('ne retire pas un défi en cours ou réussi', () => {
    const entries: ChallengeEntry[] = Array.from({ length: 34 }, (_, i) => ({
      id: `x${i}`, challengeId: i + 1, month: '2026-01', status: 'succeeded', drawnAt: '', updatedAt: '',
    }));
    for (let k = 0; k < 50; k++) {
      const r = spin(entries, '2026-12', t, id);
      if (!r.ok) throw new Error();
      r.changed.forEach((c) => expect(c.challengeId).toBeGreaterThan(34));
    }
    expect(wheelSuccessCount(entries)).toBe(34);
  });
  it('angle de la roue', () => {
    expect(wheelTargetAngle(1, 0)).toBe(355);
    expect(wheelTargetAngle(36, 1)).toBe(360 + 5);
  });
});

import { monthSummary, trackerKey } from '../tracker';

describe('Ma journée : statistiques du mois', () => {
  it('compte les jours et le pourcentage sur les jours écoulés', () => {
    const checked = new Set([trackerKey('2026-12-01', 'bible'), trackerKey('2026-12-02', 'bible'), trackerKey('2026-12-02', 'prayer')]);
    const s = monthSummary(checked, 2026, 12, new Date(2026, 11, 4));
    const bible = s.find((x) => x.id === 'bible')!;
    expect(bible.days).toBe(2);
    expect(bible.elapsed).toBe(4);
    expect(bible.percent).toBe(50);
    const past = monthSummary(checked, 2026, 11, new Date(2026, 11, 4));
    expect(past[0].elapsed).toBe(30);
  });
});

import { addCustomCategory, BACKGROUNDS, clampVolume, CONTAINER_COLORS, CONTAINERS, MELODIES, mergeSettings, startVolume } from '../settings';

describe('paramètres', () => {
  it('12 fonds, 12 mélodies, 10 contenants, 12 couleurs, volume de départ bas', () => {
    expect(BACKGROUNDS).toHaveLength(12);
    expect(MELODIES).toHaveLength(12);
    expect(CONTAINERS).toHaveLength(10);
    expect(CONTAINER_COLORS).toHaveLength(12);
    expect(mergeSettings({ containerColor: 'vert-fonce' as never }).containerColor).toBe('vert-clair');
    expect(mergeSettings({ container: 'inconnu' as never, melody: 'x' as never }).container).toBe('bol');
    expect(mergeSettings({}).volume).toBeLessThanOrEqual(0.3);
    expect(startVolume(1)).toBe(0.5);
    expect(clampVolume(1.7)).toBe(1);
  });
  it('catégories personnelles sans doublon', () => {
    const a = addCustomCategory([], '  Mon quartier ');
    expect(a).toEqual(['Mon quartier']);
    expect(addCustomCategory(a, 'mon QUARTIER')).toBe(a);
  });
});

import { TUTORIAL_STEPS } from '../tutorial';

describe('tutoriel', () => {
  it('compte exactement 9 étapes, toutes renseignées', () => {
    expect(TUTORIAL_STEPS).toHaveLength(9);
    for (const s of TUTORIAL_STEPS) {
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.body.length).toBeGreaterThan(0);
    }
  });
});

import { expirePastMonths, finishAvailability, setStatus as setChallengeStatus } from '../challengeState';
import { FAMILIES, familyOf } from '../categories';

describe('défis : 6 h et fin de mois', () => {
  const base = { id: 'e1', challengeId: 3, month: '2026-12', status: 'in_progress' as const, drawnAt: '2026-12-10T08:00:00.000Z', decidedAt: '2026-12-10T08:00:00.000Z', updatedAt: '2026-12-10T08:00:00.000Z' };
  it('« DÉFI TERMINÉ » seulement 6 h après l’acceptation', () => {
    const a = finishAvailability(base, new Date('2026-12-10T13:30:00.000Z'), '2026-12');
    expect(a).toEqual({ ok: false, reason: 'wait', minutesLeft: 30 });
    expect(finishAvailability(base, new Date('2026-12-10T14:00:00.000Z'), '2026-12').ok).toBe(true);
  });
  it('plus possible le mois suivant', () => {
    expect(finishAvailability(base, new Date('2027-01-02T10:00:00.000Z'), '2027-01')).toEqual({ ok: false, reason: 'month_over' });
  });
  it('nouveau mois : en cours → non accompli, tiré → refusé, réussi inchangé', () => {
    const list = [base, { ...base, id: 'e2', status: 'drawn' as const }, { ...base, id: 'e3', status: 'succeeded' as const }, { ...base, id: 'e4', month: '2027-01' }];
    const r = expirePastMonths(list, '2027-01', new Date('2027-01-01T09:00:00.000Z'));
    expect(r.expired).toBe(1);
    expect(r.entries.map((e) => e.status)).toEqual(['expired', 'refused', 'succeeded', 'in_progress']);
    expect(setChallengeStatus(r.entries, 'e1', 'succeeded', new Date()).ok).toBe(false);
  });
});

describe('catégories', () => {
  it('Évangélisation remplace Église et évangélisation, anciens sujets reconnus', () => {
    expect(FAMILIES.some((f) => f.id === 'eglise')).toBe(false);
    expect(FAMILIES.find((f) => f.id === 'evangelisation')?.topics).toHaveLength(7);
    expect(familyOf('eglise/Conducteurs')?.id).toBe('evangelisation');
    expect(FAMILIES.find((f) => f.id === 'spirituel')?.topics).toContain('Réseau');
  });
});

import { canResetStats } from '../stats';

describe('effacer mes statistiques', () => {
  it('une fois toutes les 24 h', () => {
    const at = '2026-12-16T10:00:00.000Z';
    expect(canResetStats(undefined, new Date()).ok).toBe(true);
    expect(canResetStats(at, new Date('2026-12-17T09:00:00.000Z'))).toEqual({ ok: false, hoursLeft: 1 });
    expect(canResetStats(at, new Date('2026-12-17T10:00:00.000Z')).ok).toBe(true);
  });
  it('les compteurs repartent de zéro, les points du registre restent intacts', () => {
    let l = recordPrayer(empty, '2026-12-14', 'p1', new Date('2026-12-14T08:00:00.000Z')).ledger;
    l = recordPrayer(l, '2026-12-16', 'p2', new Date('2026-12-16T12:00:00.000Z')).ledger;
    const st = computeStats([], l, '2026-12-16', (iso) => iso.slice(0, 10), '2026-12-16T10:00:00.000Z');
    expect(st.points).toBe(1);
    expect(total(l)).toBe(2);
  });
});

import { canResetAll } from '../stats';

describe('tout réinitialiser', () => {
  it('une fois par semaine au maximum', () => {
    expect(canResetAll(undefined, new Date()).ok).toBe(true);
    expect(canResetAll('2026-12-10T10:00:00.000Z', new Date('2026-12-15T10:00:00.000Z'))).toEqual({ ok: false, daysLeft: 2 });
    expect(canResetAll('2026-12-10T10:00:00.000Z', new Date('2026-12-17T10:00:00.000Z')).ok).toBe(true);
  });
  it('la musique est coupée par défaut', () => {
    expect(mergeSettings(null).musicOn).toBe(false);
  });
});

import { mergeSettings as mergeS } from '../settings';
describe('durée de prière', () => {
  it('vaut 2 minutes par défaut et refuse les valeurs inconnues', () => {
    expect(mergeS(null).prayerMinutes).toBe(2);
    expect(mergeS({ prayerMinutes: 10 }).prayerMinutes).toBe(10);
    expect(mergeS({ prayerMinutes: 7 }).prayerMinutes).toBe(2);
  });
});

import { createSubject as cs } from '../subjects';
describe('capacité du bol réglable', () => {
  it('vaut 70 par défaut, accepte 10 à 100, refuse le reste', () => {
    expect(mergeS(null).bowlCapacity).toBe(70);
    expect(mergeS({ bowlCapacity: 100 }).bowlCapacity).toBe(100);
    expect(mergeS({ bowlCapacity: 40 }).bowlCapacity).toBe(70);
  });
  it('bloque le dépôt quand le bol atteint la capacité choisie', () => {
    const ten = Array.from({ length: 10 }, (_, i) => subj(String(i), []));
    expect(cs(ten, 'n', 'foi', 'Merci Seigneur', true, now, 10)).toEqual({ ok: false, error: 'bowl_full' });
    expect(cs(ten, 'n', 'foi', 'Merci Seigneur', true, now, 20).ok).toBe(true);
    expect(canAddToBowl(ten, 10)).toBe(false);
  });
});
