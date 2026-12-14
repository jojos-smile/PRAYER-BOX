import { AvatarConfig } from '../domain/avatar';
import { readJSON, writeJSON } from './kv';

export interface Profile {
  firstName: string;
  avatar: AvatarConfig;
  createdAt: string;
}

export interface Flags {
  introSeen: boolean;
  warningAccepted: boolean;
  featuresSeen: boolean;
}

const PROFILE_KEY = 'profile.v1';
const FLAGS_KEY = 'flags.v1';
const DEFAULT_FLAGS: Flags = { introSeen: false, warningAccepted: false, featuresSeen: false };

export const loadProfile = () => readJSON<Profile | null>(PROFILE_KEY, null);
export const saveProfile = (p: Profile) => writeJSON(PROFILE_KEY, p);
export const loadFlags = () => ({ ...DEFAULT_FLAGS, ...readJSON<Partial<Flags>>(FLAGS_KEY, {}) });
export const saveFlags = (f: Flags) => writeJSON(FLAGS_KEY, f);
