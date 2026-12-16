import { Ledger } from '../domain/points';
import { readJSON, writeJSON } from './kv';

const ledgerKey = (uid: string) => `u:${uid}:ledger.v1`;

export const loadLedger = (uid: string) => readJSON<Ledger>(ledgerKey(uid), { events: [] });
export const saveLedger = (uid: string, l: Ledger) => writeJSON(ledgerKey(uid), l);
