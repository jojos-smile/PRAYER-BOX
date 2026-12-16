import type { Session } from '@supabase/supabase-js';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dayKey } from '../domain/dates';
import { levelProgress } from '../domain/levels';
import { bestTotal, Ledger, recordDailyOpen, total } from '../domain/points';
import { fetchRemoteProfile, pushRemoteProfile } from '../lib/profileRemote';
import { supabase } from '../lib/supabase';
import { loadLedger, saveLedger } from '../storage/ledger';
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
  updateFlags: (patch: Partial<Flags>) => void;
  /** Crédite le point de la première ouverture du jour (sans effet si déjà crédité). */
  registerDailyOpen: () => boolean;
  signOut: () => Promise<void>;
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
  const uid = session?.user.id ?? null;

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
      setProfileStatus('idle');
      return;
    }
    let cancelled = false;
    setLedger(loadLedger(uid));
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
    return true;
  }, [uid]);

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
      updateFlags,
      registerDailyOpen,
      signOut,
    }),
    [authReady, session, profileStatus, profile, flags, ledger, updateProfile, updateFlags, registerDailyOpen, signOut],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState doit être utilisé dans AppStateProvider');
  return v;
}
