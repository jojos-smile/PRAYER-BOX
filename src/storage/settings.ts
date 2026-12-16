import { mergeSettings, Settings } from '../domain/settings';
import { readJSON, writeJSON } from './kv';

const key = (uid: string) => `u:${uid}:settings.v1`;
const dirtyKey = (uid: string) => `u:${uid}:settings.dirty`;

export const loadSettings = (uid: string): Settings => mergeSettings(readJSON<Partial<Settings>>(key(uid), {}));
export const saveSettings = (uid: string, s: Settings) => writeJSON(key(uid), s);
export const hasLocalSettings = (uid: string) => readJSON<unknown>(key(uid), null) != null;
export const isSettingsDirty = (uid: string) => readJSON<boolean>(dirtyKey(uid), false);
export const setSettingsDirty = (uid: string, v: boolean) => writeJSON(dirtyKey(uid), v);
