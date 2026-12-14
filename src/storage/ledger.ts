import { Ledger } from '../domain/points';
import { readJSON, writeJSON } from './kv';

const LEDGER_KEY = 'ledger.v1';

export const loadLedger = () => readJSON<Ledger>(LEDGER_KEY, { events: [] });
export const saveLedger = (l: Ledger) => writeJSON(LEDGER_KEY, l);
