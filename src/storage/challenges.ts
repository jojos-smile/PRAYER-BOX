import { ChallengeEntry } from '../domain/challengeState';
import { readJSON, writeJSON } from './kv';

const entriesKey = (uid: string) => `u:${uid}:challenges.v1`;
const bellKey = (uid: string) => `u:${uid}:bell.v1`;

export const loadEntries = (uid: string) => readJSON<ChallengeEntry[]>(entriesKey(uid), []);
export const saveEntries = (uid: string, e: ChallengeEntry[]) => writeJSON(entriesKey(uid), e);
/** Dernier mois pour lequel la cloche « nouveaux défis » a été vue. */
export const loadBellMonth = (uid: string) => readJSON<string | null>(bellKey(uid), null);
export const saveBellMonth = (uid: string, month: string) => writeJSON(bellKey(uid), month);
