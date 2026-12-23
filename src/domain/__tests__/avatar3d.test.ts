// @ts-expect-error Node n’est présent que pendant les tests ; ses types ne sont pas installés.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BodyShape, HairShape, WardrobeShape } from '../../avatar3d/forme';
import { AvatarConfig, isValidAvatar, portraitOf } from '../avatar';
import {
  Avatar3D, commit, DEFAULT_3D, FACES, from2D, gradientAt, HAIR_STYLES, historyOf, morphWeights, normalize3D, isSameAvatar, random3D, redo, rgbToHex, SKIN_GRADIENT, summaryOf, to2D, undo, withSex3D,
} from '../avatar3d';
import { CLOTH_COLORS, clothingSlots, WARDROBE, wear, wornPieces } from '../vetements';

const bin = (name: string) => new Uint8Array(readFileSync(`assets/avatar/${name}`));
/** Générateur reproductible. */
const seeded = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

describe('avatar 3D', () => {
  it('propose 5 visages et au moins 10 coiffures par sexe', () => {
    for (const s of ['homme', 'femme'] as const) {
      expect(FACES[s]).toHaveLength(5);
      expect(HAIR_STYLES[s].length).toBeGreaterThanOrEqual(10);
    }
  });

  it('interpole la couleur de peau sans palier', () => {
    const seen = new Set(Array.from({ length: 101 }, (_, i) => rgbToHex(gradientAt(SKIN_GRADIENT, i / 100))));
    expect(seen.size).toBe(101);
    expect(rgbToHex(gradientAt(SKIN_GRADIENT, 5))).toBe(SKIN_GRADIENT[SKIN_GRADIENT.length - 1][1].toLowerCase());
  });

  it('répare les données abîmées et refuse ce qui n’est pas un avatar', () => {
    expect(normalize3D(null)).toBeNull();
    expect(normalize3D({ sex: 'autre' })).toBeNull();
    const a = normalize3D({ sex: 'femme', skinTone: 9, beard: 'pleine', hairStyle: 'inconnue', moles: 99, height: NaN })!;
    expect(a).toMatchObject({ skinTone: 1, beard: 'aucune', hairStyle: DEFAULT_3D.femme.hairStyle, moles: 5, height: 0.5 });
  });

  it('un avatar enregistré est relu à l’identique', () => {
    const a = random3D('homme', seeded(4));
    expect(normalize3D(JSON.parse(JSON.stringify(a)))).toEqual(a);
  });

  it('reprend les anciens avatars et reste lisible par les anciennes versions', () => {
    const old: AvatarConfig = { sex: 'homme', skin: 'noire', hair: 'degrade', hairColor: 'noir', beard: 'bouc', eyeColor: 'vert' };
    expect(to2D(from2D(old))).toEqual(old);
    for (let i = 0; i < 200; i++) expect(isValidAvatar(to2D(random3D(i % 2 ? 'homme' : 'femme', seeded(i))))).toBe(true);
  });

  it('changer de sexe garde la peau et donne des choix valides', () => {
    const a = withSex3D({ ...DEFAULT_3D.homme, beard: 'longue', skinTone: 0.9 }, 'femme');
    expect(a.skinTone).toBe(0.9);
    expect(normalize3D(a)).toEqual(a);
  });

  it('annule et refait', () => {
    let h = historyOf(1);
    h = commit(commit(h, 2), 3);
    expect(commit(h, 3)).toBe(h);
    h = undo(h);
    expect(h.present).toBe(2);
    expect(redo(h).present).toBe(3);
    expect(commit(h, 5).future).toEqual([]);
    expect(undo(historyOf(1)).present).toBe(1);
  });

  it('n’affiche qu’un petit portrait intégré, jamais une adresse externe', () => {
    const cfg = to2D(DEFAULT_3D.femme);
    const rnd = seeded(3), chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const photo = Array.from({ length: 6000 }, () => chars[Math.floor(rnd() * 64)]).join('');
    expect(portraitOf({ ...cfg, portrait: `data:image/jpeg;base64,${photo}` })).toBeTruthy();
    // Image unie : fin de fichier répétitive, comme les portraits blancs enregistrés par erreur sur iPhone.
    expect(portraitOf({ ...cfg, portrait: `data:image/jpeg;base64,${photo.slice(0, 800)}${'KKKKACiiigAooooA'.repeat(20)}/9k=` })).toBeNull();
    for (const portrait of ['https://exemple.com/a.jpg', `data:image/svg+xml;base64,${photo}`, `data:image/jpeg;base64,${photo.repeat(11)}`]) expect(portraitOf({ ...cfg, portrait })).toBeNull();
  });
});

describe('modèle 3D', () => {
  const body = new BodyShape(bin('corps.bin')), hair = new HairShape(bin('cheveux.bin'));
  const shape = (a: Avatar3D) => { body.apply(a.sex === 'homme' ? 'male' : 'female', morphWeights(a)); return Float32Array.from(body.positions); };

  it('connaît toutes les déformations demandées', () => {
    for (let i = 0; i < 400; i++) {
      for (const name of Object.keys(morphWeights(random3D(i % 2 ? 'homme' : 'femme', seeded(i * 7 + 1))))) expect(body.pack.header.t, name).toHaveProperty([name]);
    }
  });

  it('chaque forme de visage change réellement la géométrie', () => {
    for (const s of ['homme', 'femme'] as const) {
      const shapes = FACES[s].map((f) => shape({ ...DEFAULT_3D[s], face: f.id }));
      for (let i = 0; i < shapes.length; i++) for (let j = 0; j < i; j++) {
        expect(shapes[i].reduce((m, v, k) => Math.max(m, Math.abs(v - shapes[j][k])), 0)).toBeGreaterThan(0.03);
      }
    }
  });

  it('chaque curseur de morphologie agit', () => {
    for (const k of ['height', 'weight', 'shoulders', 'hips', 'waist', 'muscle', 'legs'] as const) {
      const lo = shape({ ...DEFAULT_3D.homme, [k]: 0 }), hi = shape({ ...DEFAULT_3D.homme, [k]: 1 });
      expect(lo.reduce((m, v, i) => Math.max(m, Math.abs(v - hi[i])), 0), k).toBeGreaterThan(0.1);
    }
  });

  it('les modifications successives ne dérivent pas', () => {
    const direct = shape(DEFAULT_3D.femme);
    for (let i = 0; i < 300; i++) shape(random3D('femme', seeded(i)));
    const after = shape(DEFAULT_3D.femme);
    expect(direct.reduce((m, v, i) => Math.max(m, Math.abs(v - after[i])), 0)).toBeLessThan(0.002);
  });

  it('les coiffures longues et volumineuses restent bien formées', () => {
    shape(DEFAULT_3D.homme);
    for (const style of Object.keys(hair.pack.header.styles)) for (const l of [0, 0.5, 1]) {
      const p = hair.build(style, body, l, l);
      expect(p.every(Number.isFinite), style).toBe(true);
      const idx = hair.pack.get(hair.mesh(style).idx) as Uint16Array;
      expect(idx.reduce((m, v) => Math.max(m, v), 0)).toBeLessThan(hair.mesh(style).n);
    }
  });
});

describe('garde-robe', () => {
  it('respecte le nombre de modèles et les 8 couleurs demandées', () => {
    expect(CLOTH_COLORS).toHaveLength(8);
    for (const [sex, slots] of [['homme', ['top', 'jacket', 'bottom', 'shoes']], ['femme', ['dress', 'top', 'bottom', 'shoes']]] as const) {
      for (const slot of slots) expect(WARDROBE[sex][slot]!.items.filter((g) => slot === 'jacket' || g.piece)).toHaveLength(5);
    }
  });

  it('une robe et un ensemble haut-bas ne sont jamais portés ensemble', () => {
    const base = DEFAULT_3D.femme;
    const dressed = { ...base, ...wear('femme', 'dress', 'longue') };
    expect(wornPieces('femme', dressed).map((p) => p.slot)).toEqual(['dress', 'shoes']);
    const back = { ...dressed, ...wear('femme', 'top', 'long') };
    expect(wornPieces('femme', back).map((p) => p.slot)).toEqual(['top', 'bottom', 'shoes']);
  });

  it('changer de couleur ne change pas le modèle', () => {
    const a = { ...DEFAULT_3D.homme, ...wear('homme', 'jacket', 'elegante') };
    expect(wornPieces('homme', { ...a, jacketColor: 'vert' }).map((p) => p.piece)).toEqual(wornPieces('homme', a).map((p) => p.piece));
  });

  it('chaque modèle existe dans le fichier 3D et suit la morphologie sans valeur invalide', () => {
    const wardrobe = new WardrobeShape(bin('vetements.bin')), body = new BodyShape(bin('corps.bin'));
    for (const sex of ['homme', 'femme'] as const) {
      body.apply(sex === 'homme' ? 'male' : 'female', morphWeights({ ...DEFAULT_3D[sex], weight: 1, height: 0, hips: 1 }));
      for (const slot of [...clothingSlots(sex), 'shoes'] as const) {
        for (const g of WARDROBE[sex][slot]!.items) {
          if (!g.piece) continue;
          const { positions, floor } = wardrobe.build(g.piece, body);
          expect(positions.length, g.piece).toBeGreaterThan(300);
          expect(positions.every(Number.isFinite), g.piece).toBe(true);
          expect(floor, g.piece).toBeGreaterThan(-12);
        }
      }
    }
  });

  it('reprend la couleur du haut des avatars enregistrés avant la garde-robe', () => {
    const { top, topColor, jacket, jacketColor, bottom, bottomColor, shoes, shoesColor, dress, dressColor, ...old } = DEFAULT_3D.homme;
    expect(normalize3D({ ...old, outfit: 3 })).toMatchObject({ top: 'classique', topColor: 'bleu', jacket: 'aucune' });
  });

  it('la vérification après enregistrement repère toute différence', () => {
    const a = random3D('femme', seeded(8));
    expect(isSameAvatar(JSON.parse(JSON.stringify(a)), a)).toBe(true);
    expect(isSameAvatar({ ...a, shoesColor: a.shoesColor === 'vert' ? 'noir' : 'vert' }, a)).toBe(false);
    expect(isSameAvatar(undefined, a)).toBe(false);
  });

  it('le récapitulatif décrit la tenue portée', () => {
    expect(summaryOf({ ...DEFAULT_3D.femme, ...wear('femme', 'dress', 'unie') }).vetements).toBe('Classique unie (bleu)');
    expect(summaryOf(DEFAULT_3D.homme).vetements).toBe('Classique (blanc), Droit (bleu)');
  });
});
