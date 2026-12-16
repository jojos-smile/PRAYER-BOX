import { AvatarConfig } from '../domain/avatar';
import { readJSON, writeJSON } from './kv';

export interface Profile {
  firstName: string;
  avatar: AvatarConfig;
  createdAt: string;
  privacyAcceptedAt: string;
}

/** Étapes d'accueil, communes à l'appareil (pas liées à un compte). */
export interface Flags {
  introSeen: boolean;
  warningAccepted: boolean;
  featuresSeen: boolean;
}

const FLAGS_KEY = 'flags.v1';
const DEFAULT_FLAGS: Flags = { introSeen: false, warningAccepted: false, featuresSeen: false };

// Les données personnelles sont rangées par compte : deux comptes sur un même téléphone ne se voient pas.
const profileKey = (uid: string) => `u:${uid}:profile.v1`;
const dirtyKey = (uid: string) => `u:${uid}:profile.dirty`;

export const loadProfile = (uid: string) => readJSON<Profile | null>(profileKey(uid), null);
export const saveProfile = (uid: string, p: Profile) => writeJSON(profileKey(uid), p);
/** Vrai si la dernière modification du profil n'a pas encore été envoyée au serveur. */
export const isProfileDirty = (uid: string) => readJSON<boolean>(dirtyKey(uid), false);
export const setProfileDirty = (uid: string, dirty: boolean) => writeJSON(dirtyKey(uid), dirty);

export const loadFlags = () => ({ ...DEFAULT_FLAGS, ...readJSON<Partial<Flags>>(FLAGS_KEY, {}) });
export const saveFlags = (f: Flags) => writeJSON(FLAGS_KEY, f);
