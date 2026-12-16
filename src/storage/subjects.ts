import { Subject } from '../domain/bowl';
import { readJSON, writeJSON } from './kv';

const subjectsKey = (uid: string) => `u:${uid}:subjects.v1`;
const pulledKey = (uid: string) => `u:${uid}:pulled.v1`;

export const loadSubjects = (uid: string) => readJSON<Subject[]>(subjectsKey(uid), []);
export const saveSubjects = (uid: string, s: Subject[]) => writeJSON(subjectsKey(uid), s);
/** Vrai une fois les données du serveur récupérées sur cet appareil. */
export const wasPulled = (uid: string) => readJSON<boolean>(pulledKey(uid), false);
export const markPulled = (uid: string) => writeJSON(pulledKey(uid), true);
