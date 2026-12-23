import type { Weights } from '../domain/avatar3d';
import { AnyArray, BodyHeader, GarmentHeader, HairHeader, HairMeshHeader, Pack, Range, WardrobeHeader } from './donnees';

type BodySex = 'male' | 'female';

/**
 * Corps déformable, calculé sur le processeur.
 * Les déformations sont creuses et appliquées par différence : bouger un curseur ne recalcule
 * que les sommets concernés, ce qui reste fluide sur téléphone.
 */
export class BodyShape {
  readonly pack: Pack<BodyHeader>;
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly index: Uint16Array;
  readonly map: Uint16Array;
  sex: BodySex | null = null;
  private weights: Weights = {};
  private rest: Record<BodySex, Float32Array>;
  /** Triangles exprimés avec les sommets du modèle (avant séparation des coutures). */
  private tris: Uint16Array;
  private headOnly: Uint8Array;
  private edits = 0;

  constructor(bytes: Uint8Array) {
    this.pack = new Pack<BodyHeader>(bytes);
    const h = this.pack.header;
    this.map = this.pack.get(h.vm) as Uint16Array;
    this.index = this.pack.get(h.idx) as Uint16Array;
    const n = h.nv + h.anchors.length;
    this.positions = new Float32Array(n * 3);
    this.normals = new Float32Array(h.nv * 3);
    const toFloat = (a: AnyArray) => { const o = new Float32Array(a.length); for (let i = 0; i < o.length; i++) o[i] = a[i] * h.q; return o; };
    this.rest = { male: toFloat(this.pack.get(h.pos.male)), female: toFloat(this.pack.get(h.pos.female)) };
    this.tris = new Uint16Array(this.index.length);
    for (let i = 0; i < this.tris.length; i++) this.tris[i] = this.map[this.index[i]];
    // Sommets entourés uniquement de triangles de la tête : seuls ceux-là sont recalculés quand on ne touche qu'au visage.
    this.headOnly = new Uint8Array(h.nv);
    const head = this.range('tete');
    for (let i = 0; i < head.count; i++) this.headOnly[this.tris[i]] = 1;
    for (let i = head.count; i < this.tris.length; i++) this.headOnly[this.tris[i]] = 0;
  }

  range(name: string): Range {
    const r = this.pack.header.ranges.find((x) => x.name === name);
    if (!r) throw new Error(`Partie absente du modèle : ${name}`);
    return r;
  }

  /** Applique les poids demandés. Renvoie faux si rien n'a changé. */
  apply(sex: BodySex, next: Weights): boolean {
    const p = this.positions, targets = this.pack.header.t;
    let full = false, headOnly = true, changed = false;
    // Repart du repos de temps en temps pour ne pas accumuler d'erreurs d'arrondi.
    if (sex !== this.sex || this.edits > 400) {
      p.set(this.rest[sex]);
      this.sex = sex; this.weights = {}; this.edits = 0; full = true; changed = true;
    }
    for (const name of new Set([...Object.keys(this.weights), ...Object.keys(next)])) {
      const dw = (next[name] ?? 0) - (this.weights[name] ?? 0);
      const t = targets[name];
      if (Math.abs(dw) < 1e-5 || !t) continue;
      changed = true;
      const k = dw * t[0], ids = this.pack.get(t[1]), d = this.pack.get(t[2]);
      for (let i = 0, j = 0; i < ids.length; i++, j += 3) {
        const v = ids[i];
        if (headOnly && (v >= this.headOnly.length ? false : !this.headOnly[v])) headOnly = false;
        const o = v * 3;
        p[o] += d[j] * k; p[o + 1] += d[j + 1] * k; p[o + 2] += d[j + 2] * k;
      }
    }
    if (!changed) return false;
    this.edits++;
    this.weights = { ...next };
    this.computeNormals(headOnly && !full);
    return true;
  }

  private computeNormals(headOnly: boolean) {
    const p = this.positions, n = this.normals, only = this.headOnly;
    if (headOnly) { for (let v = 0; v < only.length; v++) if (only[v]) { n[v * 3] = n[v * 3 + 1] = n[v * 3 + 2] = 0; } } else n.fill(0);
    for (const r of this.pack.header.ranges) {
      if (r.sex !== 'both' && r.sex !== this.sex) continue;
      if (headOnly && r.name !== 'tete') continue;
      for (let i = r.start, e = r.start + r.count; i < e; i += 3) {
        const a = this.tris[i] * 3, b = this.tris[i + 1] * 3, c = this.tris[i + 2] * 3;
        const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
        const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        if (!headOnly || only[a / 3]) { n[a] += nx; n[a + 1] += ny; n[a + 2] += nz; }
        if (!headOnly || only[b / 3]) { n[b] += nx; n[b + 1] += ny; n[b + 2] += nz; }
        if (!headOnly || only[c / 3]) { n[c] += nx; n[c + 1] += ny; n[c + 2] += nz; }
      }
    }
  }

  /** Recopie vers les sommets affichés (les coutures de texture dédoublent certains sommets). */
  expand(source: Float32Array, out: Float32Array) {
    const m = this.map;
    for (let i = 0, j = 0; i < m.length; i++, j += 3) { const o = m[i] * 3; out[j] = source[o]; out[j + 1] = source[o + 1]; out[j + 2] = source[o + 2]; }
  }

  anchor(name: string): [number, number, number] {
    const h = this.pack.header, o = (h.nv + h.anchors.indexOf(name)) * 3, p = this.positions;
    return [p[o], p[o + 1], p[o + 2]];
  }

  /** Sommet du crâne. */
  top(): number {
    let top = -1e9;
    const head = this.range('tete'), p = this.positions;
    for (let i = head.start; i < head.start + head.count; i++) top = Math.max(top, p[this.tris[i] * 3 + 1]);
    return top;
  }
}

/** Vêtements accrochés au mannequin caché du corps : chacun suit la morphologie sans être recalculé à la main. */
export class WardrobeShape {
  readonly pack: Pack<WardrobeHeader>;
  constructor(bytes: Uint8Array) { this.pack = new Pack<WardrobeHeader>(bytes); }

  mesh(piece: string): GarmentHeader {
    const m = this.pack.header.pieces[piece];
    if (!m) throw new Error(`Vêtement absent du modèle : ${piece}`);
    return m;
  }

  /** Positions et normales de la pièce, et son point le plus bas. */
  build(piece: string, body: BodyShape): { positions: Float32Array; normals: Float32Array; floor: number } {
    const m = this.mesh(piece), q = this.pack.header.q, p = body.positions, out = new Float32Array(m.n * 3), nor = new Float32Array(m.n * 3);
    const anchor = this.pack.get(m.anchor), weight = this.pack.get(m.weight), off = this.pack.get(m.off), idx = this.pack.get(m.idx);
    let floor = 1e9;
    for (let o = 0; o < out.length; o += 3) {
      const a = anchor[o] * 3, b = anchor[o + 1] * 3, c = anchor[o + 2] * 3, wa = weight[o], wb = weight[o + 1], wc = weight[o + 2], k = 1 / (wa + wb + wc);
      out[o] = (p[a] * wa + p[b] * wb + p[c] * wc) * k + off[o] * q;
      const y = (p[a + 1] * wa + p[b + 1] * wb + p[c + 1] * wc) * k + off[o + 1] * q;
      out[o + 1] = y;
      out[o + 2] = (p[a + 2] * wa + p[b + 2] * wb + p[c + 2] * wc) * k + off[o + 2] * q;
      if (y < floor) floor = y;
    }
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
      const ux = out[b] - out[a], uy = out[b + 1] - out[a + 1], uz = out[b + 2] - out[a + 2], vx = out[c] - out[a], vy = out[c + 1] - out[a + 1], vz = out[c + 2] - out[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      nor[a] += nx; nor[a + 1] += ny; nor[a + 2] += nz; nor[b] += nx; nor[b + 1] += ny; nor[b + 2] += nz; nor[c] += nx; nor[c + 1] += ny; nor[c + 2] += nz;
    }
    return { positions: out, normals: nor, floor };
  }
}

/** Coiffure en mèches : suit la tête et les épaules, avec longueur et volume réglables. */
export class HairShape {
  readonly pack: Pack<HairHeader>;
  constructor(bytes: Uint8Array) { this.pack = new Pack<HairHeader>(bytes); }

  has(style: string) { return style in this.pack.header.styles; }

  mesh(style: string): HairMeshHeader { return this.pack.header.styles[style]; }

  build(style: string, body: BodyShape, length: number, volume: number): Float32Array {
    const m = this.mesh(style), q = this.pack.header.q, out = new Float32Array(m.n * 3);
    // Trois longueurs de référence, interpolées.
    const x = length * (m.keys.length - 1), i0 = Math.min(m.keys.length - 2, Math.floor(x)), f = x - i0;
    const a = this.pack.get(m.keys[i0]), b = this.pack.get(m.keys[i0 + 1]), vol = this.pack.get(m.vol);
    const anchor = this.pack.get(m.anchor), weight = this.pack.get(m.weight), p = body.positions, kv = (volume - 0.5) * 2 * m.volScale;
    for (let v = 0, o = 0; v < m.n; v++, o += 3) {
      let px = 0, py = 0, pz = 0;
      for (let k = 0; k < 4; k++) {
        const w = weight[v * 4 + k] / 255, s = anchor[v * 4 + k] * 3;
        px += p[s] * w; py += p[s + 1] * w; pz += p[s + 2] * w;
      }
      out[o] = px + (a[o] + (b[o] - a[o]) * f) * q + vol[o] * kv;
      out[o + 1] = py + (a[o + 1] + (b[o + 1] - a[o + 1]) * f) * q + vol[o + 1] * kv;
      out[o + 2] = pz + (a[o + 2] + (b[o + 2] - a[o + 2]) * f) * q + vol[o + 2] * kv;
    }
    return out;
  }
}
