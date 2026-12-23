import { describe, expect, it } from 'vitest';
import { arrowTarget, departures, isValidMessage, missingAvatars, normalizeRoomCode, roomClock, RoomMember, sanctionText, seatAngle, startBlocker, withAvatars } from '../room';

const member = (name: string, ready: boolean, present = true) => ({ name, ready, present }) as RoomMember;

describe('salons de prière', () => {
  it('ne recharge un portrait que s’il a changé', () => {
    const plain = { sex: 'femme' } as RoomMember['avatar'];
    const full = { sex: 'femme', portrait: 'data:' } as RoomMember['avatar'];
    const m = { ...member('Marie', true), id: 'a', avatar: plain, avatar_version: '1' };
    const cache = new Map([['a', { id: 'a', version: '1', avatar: full }]]);
    expect(missingAvatars([m], new Map())).toEqual(['a']);
    expect(missingAvatars([m], cache)).toEqual([]);
    expect(missingAvatars([{ ...m, avatar_version: '2' }], cache)).toEqual(['a']);
    expect(withAvatars({ members: [m] }, cache).members[0].avatar).toBe(full);
    // Serveur sans le script 0010 : l'avatar complet arrive déjà dans l'état du salon.
    const old = { ...m, avatar: full, avatar_version: undefined };
    expect(missingAvatars([old], new Map())).toEqual([]);
    expect(withAvatars({ members: [old] }, new Map()).members[0].avatar).toBe(full);
  });
  it('nettoie le code saisi', () => {
    expect(normalizeRoomCode(' ab-c 2d9zz')).toBe('ABC2D9');
  });
  it('limite un message à 40 mots', () => {
    expect(isValidMessage(Array(40).fill('🙏').join(' '))).toBe(true);
    expect(isValidMessage(Array(41).fill('mot').join(' '))).toBe(false);
    expect(isValidMessage('   ')).toBe(false);
  });
  it('demande 3 sujets, et tout le monde prêt avec un bol par personne', () => {
    expect(startBlocker({ total: 1, mode: 'commun', members: [] })).toContain('2 sujets');
    expect(startBlocker({ total: 3, mode: 'commun', members: [member('Marie', false)] })).toBeNull();
    expect(startBlocker({ total: 3, mode: 'individuel', members: [member('Marie', false), member('Paul', true)] })).toContain('Marie');
    // Une personne absente ne bloque pas le salon.
    expect(startBlocker({ total: 3, mode: 'individuel', members: [member('Marie', false, false), member('Paul', true)] })).toBeNull();
  });
  it('arrête la fléchette sur la bonne place', () => {
    expect(seatAngle(0, 7)).toBe(0);
    expect(arrowTarget(2, 4) % 360).toBe(180);
  });
  it('suit le chrono à l’heure du serveur', () => {
    const start = '2026-12-22T10:00:00.000Z';
    const t = Date.parse(start);
    expect(roomClock(start, 180, t - 2000, 0).started).toBe(false);
    // Téléphone en retard de 60 s : le décalage corrige l'affichage.
    expect(roomClock(start, 180, t - 50_000, 60_000).left).toBe(170);
    expect(roomClock(start, 180, t + 181_000, 0)).toMatchObject({ left: 0, over: true });
    expect(roomClock(start, 0, t + 999_000, 0).over).toBe(false);
  });
});

describe('départs et exclusions', () => {
  const m = (id: string) => ({ id, name: id }) as RoomMember;
  it('annonce les personnes parties, jamais soi-même', () => {
    expect(departures([m('Jonas'), m('Marie'), m('Paul')], [m('Paul'), m('Ruth')], 'Jonas')).toEqual(['Marie']);
    expect(departures([], [m('Paul')], 'Jonas')).toEqual([]);
  });
  it('distingue une exclusion à durée limitée et à vie', () => {
    expect(sanctionText(null)).toContain('définitivement');
    expect(sanctionText('2026-12-24T10:00:00Z')).toContain('24 décembre 2026');
  });
});
