import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { dayKey } from '../domain/dates';
import { levelProgress } from '../domain/levels';
import { bestTotal, Ledger, recordDailyOpen, total } from '../domain/points';
import { loadLedger, saveLedger } from '../storage/ledger';
import { Flags, loadFlags, loadProfile, Profile, saveFlags, saveProfile } from '../storage/profile';

interface AppState {
  profile: Profile | null;
  flags: Flags;
  ledger: Ledger;
  points: number;
  level: ReturnType<typeof levelProgress>;
  updateProfile: (p: Profile) => void;
  updateFlags: (patch: Partial<Flags>) => void;
  /** Crédite le point de la première ouverture du jour (sans effet si déjà crédité). */
  registerDailyOpen: () => boolean;
}

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(() => loadProfile());
  const [flags, setFlags] = useState<Flags>(() => loadFlags());
  const [ledger, setLedger] = useState<Ledger>(() => loadLedger());

  const updateProfile = useCallback((p: Profile) => {
    saveProfile(p);
    setProfile(p);
  }, []);

  const updateFlags = useCallback((patch: Partial<Flags>) => {
    setFlags((prev) => {
      const next = { ...prev, ...patch };
      saveFlags(next);
      return next;
    });
  }, []);

  const registerDailyOpen = useCallback(() => {
    const now = new Date();
    // Relu depuis le stockage pour ne jamais créditer deux fois, même après redémarrage.
    const current = loadLedger();
    const next = recordDailyOpen(current, dayKey(now), now);
    if (next === current) return false;
    saveLedger(next);
    setLedger(next);
    return true;
  }, []);

  const value = useMemo<AppState>(
    () => ({
      profile,
      flags,
      ledger,
      points: total(ledger),
      level: levelProgress(bestTotal(ledger)),
      updateProfile,
      updateFlags,
      registerDailyOpen,
    }),
    [profile, flags, ledger, updateProfile, updateFlags, registerDailyOpen],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState doit être utilisé dans AppStateProvider');
  return v;
}
