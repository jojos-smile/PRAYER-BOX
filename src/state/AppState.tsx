import type { Session } from '@supabase/supabase-js';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dayKey } from '../domain/dates';
import { levelProgress } from '../domain/levels';
import * as Crypto from 'expo-crypto';
import { AppState as RNAppState } from 'react-native';
import { Subject } from '../domain/bowl';
import * as Ch from '../domain/challengeState';
import { monthKey } from '../domain/dates';
import { bestTotal, Ledger, MAX_PRAYER_POINTS_PER_DAY, recordChallengeAbandon, recordChallengeSuccess, recordDailyOpen, recordPrayer, recordTrackerCheck, sumFor, total } from '../domain/points';
import { canEditDay, CheckRefusal, trackerKey } from '../domain/tracker';
import { flamesToday } from '../domain/stats';
import * as Ops from '../domain/subjects';
import { mergeSettings, Settings } from '../domain/settings';
import { deleteMyAccount, fetchRemoteProfile, fetchRemoteSettings, pushRemoteProfile, pushRemoteSettings, resetMyProgress } from '../lib/profileRemote';
import { wipeUser } from '../storage/kv';
import { hasLocalSettings, isSettingsDirty, loadSettings, saveSettings, setSettingsDirty } from '../storage/settings';
import { supabase } from '../lib/supabase';
import { dropPendingProgress, enqueue, flush, pullAll } from '../lib/sync';
import { loadEntries, saveEntries } from '../storage/challenges';
import { loadLedger, saveLedger } from '../storage/ledger';
import { loadSubjects, markPulled, saveSubjects, wasPulled } from '../storage/subjects';
import {
  Flags, isProfileDirty, loadFlags, loadProfile, Profile, saveFlags, saveProfile, setProfileDirty,
} from '../storage/profile';

type ProfileStatus = 'idle' | 'loading' | 'ready';

interface AppState {
  /** false tant que la session enregistrée n'a pas été relue. */
  authReady: boolean;
  session: Session | null;
  profileStatus: ProfileStatus;
  profile: Profile | null;
  flags: Flags;
  ledger: Ledger;
  points: number;
  level: ReturnType<typeof levelProgress>;
  updateProfile: (p: Omit<Profile, 'privacyAcceptedAt'>) => void;
  /** S'assure que le profil existe sur le serveur (les autres le voient dans un salon). Lève une erreur sinon. */
  ensureProfileOnline: () => Promise<void>;
  updateFlags: (patch: Partial<Flags>) => void;
  /** Crédite le point de la première ouverture du jour (sans effet si déjà crédité). */
  registerDailyOpen: () => boolean;
  signOut: () => Promise<void>;
  subjects: Subject[];
  flames: number;
  /** Applique une opération sur les sujets, l'enregistre et la synchronise. */
  applySubjects: (op: (list: Subject[], now: Date) => Ops.Result) => Ops.Result;
  /** Supprime définitivement les sujets choisis. */
  purgeSubjects: (predicate: (s: Subject) => boolean) => number;
  /** Termine une prière : enregistre la durée et le point (10 maximum par jour). */
  completePrayer: (subjectId: string, seconds: number) => { awarded: boolean; prayerPointsToday: number; reachedTen: boolean };
  entries: Ch.ChallengeEntry[];
  /** Tirage du mois (une seule fois par mois). */
  spinWheel: () => Ch.ChallengeResult;
  /** Accepter, refuser, réussir ou abandonner un défi, avec les points correspondants. */
  decideChallenge: (entryId: string, status: Ch.EntryStatus) => Ch.ChallengeResult & { points?: number };
  /** Classe les défis d'un mois passé non terminés ; renvoie le nombre de défis expirés. */
  expireChallenges: () => number;
  /** Croix de « Ma journée » (clés tracker:AAAA-MM-JJ:action). */
  trackerChecks: Set<string>;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  /** Supprime définitivement le compte et toutes ses données. */
  deleteAccount: () => Promise<void>;
  /** Remet à zéro points, niveau, défis et « Ma journée » (une fois par semaine). */
  resetAllProgress: () => Promise<void>;
  /** Toutes les données de l'utilisateur, lisibles (export RGPD). */
  exportData: () => string;
  toggleTracker: (day: Date, actionId: string) => { ok: true; checked: boolean } | { ok: false; reason: CheckRefusal };
}

const Ctx = createContext<AppState | null>(null);
const EMPTY_LEDGER: Ledger = { events: [] };

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [flags, setFlags] = useState<Flags>(() => loadFlags());
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>('idle');
  const [ledger, setLedger] = useState<Ledger>(EMPTY_LEDGER);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [entries, setEntries] = useState<Ch.ChallengeEntry[]>([]);
  const [settings, setSettings] = useState<Settings>(mergeSettings(null));
  const uid = session?.user.id ?? null;

  const sync = useCallback(() => {
    if (uid) flush(uid, loadSubjects(uid), loadLedger(uid), loadEntries(uid));
  }, [uid]);

  // Synchronise au retour au premier plan (ce qui n'a pas pu partir hors ligne).
  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (st) => {
      if (st === 'active') sync();
    });
    return () => sub.remove();
  }, [sync]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // Charge les données du compte connecté : d'abord l'appareil, sinon le serveur.
  useEffect(() => {
    if (!uid) {
      setProfile(null);
      setLedger(EMPTY_LEDGER);
      setSubjects([]);
      setEntries([]);
      setSettings(mergeSettings(null));
      setProfileStatus('idle');
      return;
    }
    let cancelled = false;
    setLedger(loadLedger(uid));
    setSubjects(loadSubjects(uid));
    setEntries(loadEntries(uid));
    setSettings(loadSettings(uid));
    if (isSettingsDirty(uid)) {
      pushRemoteSettings(uid, loadSettings(uid)).then(() => setSettingsDirty(uid, false)).catch(() => {});
    } else if (!hasLocalSettings(uid)) {
      fetchRemoteSettings(uid)
        .then((remote) => {
          if (cancelled || !remote || Object.keys(remote).length === 0 || hasLocalSettings(uid)) return;
          const merged = mergeSettings(remote);
          saveSettings(uid, merged);
          setSettings(merged);
        })
        .catch(() => {});
    }
    if (!wasPulled(uid)) {
      // Premier lancement de ce compte sur cet appareil : on récupère ses données en ligne.
      pullAll().then((remote) => {
        if (cancelled || !remote) return;
        const localSubjects = loadSubjects(uid);
        const byId = new Map(remote.subjects.map((x) => [x.id, x]));
        for (const x of localSubjects) {
          const r = byId.get(x.id);
          if (!r || r.updatedAt < x.updatedAt) byId.set(x.id, x);
        }
        const mergedSubjects = Array.from(byId.values());
        const localLedger = loadLedger(uid);
        const keys = new Set(remote.events.map((e) => e.key));
        const mergedLedger = { events: [...remote.events, ...localLedger.events.filter((e) => !keys.has(e.key))].sort((a, b) => a.at.localeCompare(b.at)) };
        const entryMap = new Map(remote.entries.map((x) => [x.id, x]));
        for (const x of loadEntries(uid)) {
          const r = entryMap.get(x.id);
          if (!r || r.updatedAt < x.updatedAt) entryMap.set(x.id, x);
        }
        const mergedEntries = Array.from(entryMap.values());
        saveSubjects(uid, mergedSubjects);
        saveLedger(uid, mergedLedger);
        saveEntries(uid, mergedEntries);
        setSubjects(mergedSubjects);
        setLedger(mergedLedger);
        setEntries(mergedEntries);
        markPulled(uid);
        flush(uid, mergedSubjects, mergedLedger, mergedEntries);
      });
    } else {
      flush(uid, loadSubjects(uid), loadLedger(uid), loadEntries(uid));
    }
    const local = loadProfile(uid);
    if (local) {
      setProfile(local);
      setProfileStatus('ready');
      if (isProfileDirty(uid)) {
        pushRemoteProfile(uid, local).then(() => setProfileDirty(uid, false)).catch(() => {});
      }
      return;
    }
    setProfileStatus('loading');
    fetchRemoteProfile(uid)
      .then((remote) => {
        if (cancelled) return;
        if (remote) saveProfile(uid, remote);
        setProfile(remote);
      })
      .catch(() => {
        if (!cancelled) setProfile(null);
      })
      .finally(() => {
        if (!cancelled) setProfileStatus('ready');
      });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const updateProfile = useCallback(
    (p: Omit<Profile, 'privacyAcceptedAt'>) => {
      if (!uid || !session) return;
      const privacyAcceptedAt =
        profile?.privacyAcceptedAt ?? (session.user.user_metadata?.privacy_accepted_at as string | undefined) ?? new Date().toISOString();
      const full: Profile = { ...p, privacyAcceptedAt };
      saveProfile(uid, full);
      setProfileDirty(uid, true);
      setProfile(full);
      pushRemoteProfile(uid, full)
        .then(() => setProfileDirty(uid, false))
        .catch(() => {}); // renvoyé au prochain lancement
    },
    [uid, session, profile],
  );

  const ensureProfileOnline = useCallback(async () => {
    const local = uid ? loadProfile(uid) : null;
    if (!uid || !local) throw new Error('Crée d’abord ton profil.');
    try {
      await pushRemoteProfile(uid, local);
      setProfileDirty(uid, false);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === '42501') throw new Error('Le serveur refuse l’accès à ton profil. Écris à l’éditeur en donnant ce code : 42501.');
      throw new Error(`Ton profil n’a pas pu être envoyé. Vérifie ta connexion et réessaie.${code ? ` (code ${code})` : ''}`);
    }
  }, [uid]);

  const updateFlags = useCallback((patch: Partial<Flags>) => {
    setFlags((prev) => {
      const next = { ...prev, ...patch };
      saveFlags(next);
      return next;
    });
  }, []);

  const registerDailyOpen = useCallback(() => {
    if (!uid) return false;
    const now = new Date();
    // Relu depuis le stockage pour ne jamais créditer deux fois, même après redémarrage.
    const current = loadLedger(uid);
    const next = recordDailyOpen(current, dayKey(now), now);
    if (next === current) return false;
    saveLedger(uid, next);
    setLedger(next);
    enqueue(uid, { events: [next.events[next.events.length - 1].key] });
    sync();
    return true;
  }, [uid, sync]);

  const applySubjects = useCallback(
    (op: (list: Subject[], now: Date) => Ops.Result): Ops.Result => {
      if (!uid) return { ok: false, error: 'not_found' };
      const r = op(loadSubjects(uid), new Date());
      if (r.ok) {
        saveSubjects(uid, r.subjects);
        setSubjects(r.subjects);
        enqueue(uid, { subjects: [r.subject.id] });
        sync();
      }
      return r;
    },
    [uid, sync],
  );

  const purgeSubjects = useCallback(
    (predicate: (s: Subject) => boolean) => {
      if (!uid) return 0;
      const { subjects: next, removed } = Ops.purge(loadSubjects(uid), predicate);
      saveSubjects(uid, next);
      setSubjects(next);
      enqueue(uid, { subjectDeletes: removed });
      sync();
      return removed.length;
    },
    [uid, sync],
  );

  const completePrayer = useCallback(
    (subjectId: string, seconds: number) => {
      if (!uid) return { awarded: false, prayerPointsToday: 0, reachedTen: false };
      const now = new Date();
      const day = dayKey(now);
      const prayerId = Crypto.randomUUID();
      const r = Ops.addPrayer(loadSubjects(uid), subjectId, prayerId, seconds, now);
      if (r.ok) {
        saveSubjects(uid, r.subjects);
        setSubjects(r.subjects);
        enqueue(uid, { subjects: [subjectId] });
      }
      const before = loadLedger(uid);
      const { ledger: next, awarded } = recordPrayer(before, day, prayerId, now);
      if (awarded) {
        saveLedger(uid, next);
        setLedger(next);
        enqueue(uid, { events: [`prayer:${prayerId}`] });
      }
      sync();
      const prayerPointsToday = sumFor(next, 'prayer', day);
      return { awarded, prayerPointsToday, reachedTen: awarded && prayerPointsToday === MAX_PRAYER_POINTS_PER_DAY };
    },
    [uid, sync],
  );

  const spinWheel = useCallback((): Ch.ChallengeResult => {
    if (!uid) return { ok: false, error: 'not_found' };
    const now = new Date();
    const r = Ch.spin(loadEntries(uid), monthKey(now), now, () => Crypto.randomUUID());
    if (r.ok) {
      saveEntries(uid, r.entries);
      setEntries(r.entries);
      enqueue(uid, { challenges: r.changed.map((e) => e.id) });
      sync();
    }
    return r;
  }, [uid, sync]);

  const decideChallenge = useCallback(
    (entryId: string, status: Ch.EntryStatus) => {
      if (!uid) return { ok: false as const, error: 'not_found' as const };
      const now = new Date();
      const r = Ch.setStatus(loadEntries(uid), entryId, status, now);
      if (!r.ok) return r;
      saveEntries(uid, r.entries);
      setEntries(r.entries);
      enqueue(uid, { challenges: [entryId] });
      let points: number | undefined;
      const e = r.changed[0];
      if (status === 'succeeded' || status === 'abandoned') {
        const before = loadLedger(uid);
        const fn = status === 'succeeded' ? recordChallengeSuccess : recordChallengeAbandon;
        const next = fn(before, e.challengeId, e.month, dayKey(now), now);
        if (next !== before) {
          const added = next.events[next.events.length - 1];
          points = added.amount;
          saveLedger(uid, next);
          setLedger(next);
          enqueue(uid, { events: [added.key] });
        }
      }
      sync();
      return { ...r, points };
    },
    [uid, sync],
  );

  const expireChallenges = useCallback((): number => {
    if (!uid) return 0;
    const now = new Date();
    const r = Ch.expirePastMonths(loadEntries(uid), monthKey(now), now);
    if (r.changed.length === 0) return 0;
    saveEntries(uid, r.entries);
    setEntries(r.entries);
    enqueue(uid, { challenges: r.changed.map((e) => e.id) });
    sync();
    return r.expired;
  }, [uid, sync]);

  const toggleTracker = useCallback(
    (day: Date, actionId: string): { ok: true; checked: boolean } | { ok: false; reason: CheckRefusal } => {
      const now = new Date();
      const allowed = canEditDay(day, now);
      if (!allowed.ok) return allowed;
      if (!uid) return { ok: false, reason: 'too_old' };
      const dk = dayKey(day);
      const key = trackerKey(dk, actionId);
      const before = loadLedger(uid);
      const checked = !before.events.some((e) => e.key === key);
      const next = recordTrackerCheck(before, dk, actionId, checked, now);
      saveLedger(uid, next);
      setLedger(next);
      enqueue(uid, checked ? { events: [key] } : { eventDeletes: [key] });
      sync();
      return { ok: true, checked };
    },
    [uid, sync],
  );

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      if (!uid) return;
      const next = { ...loadSettings(uid), ...patch };
      saveSettings(uid, next);
      setSettings(next);
      setSettingsDirty(uid, true);
      pushRemoteSettings(uid, next)
        .then(() => setSettingsDirty(uid, false))
        .catch(() => {});
    },
    [uid],
  );

  const exportData = useCallback(() => {
    if (!uid) return '';
    return JSON.stringify(
      {
        application: 'Prière Box',
        exporteLe: new Date().toISOString(),
        compte: { email: session?.user.email },
        profil: loadProfile(uid),
        preferences: loadSettings(uid),
        sujets: loadSubjects(uid),
        points: loadLedger(uid).events,
        defis: loadEntries(uid),
      },
      null,
      2,
    );
  }, [uid, session]);

  const deleteAccount = useCallback(async () => {
    if (!uid) return;
    await deleteMyAccount();
    wipeUser(uid);
    await supabase.auth.signOut();
  }, [uid]);

  const resetAllProgress = useCallback(async () => {
    if (!uid) return;
    const at = await resetMyProgress();
    dropPendingProgress(uid);
    saveLedger(uid, EMPTY_LEDGER);
    setLedger(EMPTY_LEDGER);
    saveEntries(uid, []);
    setEntries([]);
    const when = at && at !== 'null' ? new Date(at).toISOString() : new Date().toISOString();
    updateSettings({ progressResetAt: when, statsResetAt: when });
  }, [uid, updateSettings]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AppState>(
    () => ({
      authReady,
      session,
      profileStatus,
      profile,
      flags,
      ledger,
      points: total(ledger),
      level: levelProgress(bestTotal(ledger)),
      updateProfile,
      ensureProfileOnline,
      updateFlags,
      registerDailyOpen,
      signOut,
      subjects,
      flames: flamesToday(ledger, dayKey(new Date())),
      applySubjects,
      purgeSubjects,
      completePrayer,
      entries,
      spinWheel,
      decideChallenge,
      expireChallenges,
      trackerChecks: new Set(ledger.events.filter((e) => e.kind === 'tracker').map((e) => e.key)),
      toggleTracker,
      settings,
      updateSettings,
      deleteAccount,
      resetAllProgress,
      exportData,
    }),
    [authReady, session, profileStatus, profile, flags, ledger, updateProfile, ensureProfileOnline, updateFlags, registerDailyOpen, signOut, subjects, applySubjects, purgeSubjects, completePrayer, entries, spinWheel, decideChallenge, expireChallenges, toggleTracker, settings, updateSettings, deleteAccount, resetAllProgress, exportData],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState doit être utilisé dans AppStateProvider');
  return v;
}
