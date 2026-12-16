import Storage from 'expo-sqlite/kv-store';

/** Lecture / écriture JSON persistantes (SQLite sur l'appareil). */
export function readJSON<T>(key: string, fallback: T): T {
  const raw = Storage.getItemSync(key);
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJSON<T>(key: string, value: T): void {
  Storage.setItemSync(key, JSON.stringify(value));
}

/** Efface de l'appareil toutes les données d'un compte (après suppression du compte). */
export function wipeUser(uid: string): void {
  for (const k of Storage.getAllKeysSync()) {
    if (k.startsWith(`u:${uid}:`)) Storage.removeItemSync(k);
  }
}
