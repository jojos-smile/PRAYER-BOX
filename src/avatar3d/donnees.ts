/** Lecture des fichiers binaires du modèle : u32 longueur, en-tête JSON, puis tableaux typés alignés sur 4 octets. */
export type Ref = [offset: number, count: number, type: 'u8' | 'i8' | 'u16' | 'i16' | 'f32'];
export interface Range { name: string; sex: 'both' | 'male' | 'female'; start: number; count: number }

export interface BodyHeader {
  q: number; nv: number; ng: number; ranges: Range[]; anchors: string[];
  pos: Record<'male' | 'female', Ref>; vm: Ref; idx: Ref; uv: Ref; aux: Ref; scalp: Ref; beard: Ref;
  t: Record<string, [scale: number, index: Ref, delta: Ref]>;
}
export interface HairMeshHeader { n: number; idx: Ref; keys: Ref[]; vol: Ref; volScale: number; nrm: Ref; tan: Ref; uv: Ref; anchor: Ref; weight: Ref; twoSided: boolean }
export interface HairHeader { q: number; styles: Record<string, HairMeshHeader> }

export interface GarmentHeader {
  n: number; idx: Ref; anchor: Ref; weight: Ref; off: Ref; aux: Ref;
  /** Nombre d'indices : tissu porteur d'ombre, puis tissu entier ; le reste est le col. */
  ombre: number; corps: number;
}
export interface WardrobeHeader { q: number; pieces: Record<string, GarmentHeader> }

export type AnyArray = Uint8Array | Int8Array | Uint16Array | Int16Array | Float32Array;

export class Pack<H> {
  readonly header: H;
  private base: number;
  private buffer: ArrayBuffer;
  constructor(bytes: Uint8Array) {
    // Recopie si besoin : les vues typées exigent un début aligné.
    const b = bytes.byteOffset % 4 === 0 ? bytes : new Uint8Array(bytes);
    this.buffer = b.buffer as ArrayBuffer;
    const len = new DataView(this.buffer, b.byteOffset, 4).getUint32(0, true);
    let json = '';
    for (let i = 0; i < len; i += 4096) json += String.fromCharCode.apply(null, Array.from(b.subarray(4 + i, 4 + Math.min(len, i + 4096))));
    this.header = JSON.parse(json) as H;
    this.base = b.byteOffset + 4 + len;
  }
  get(ref: Ref): AnyArray {
    const [o, n, t] = ref, at = this.base + o;
    switch (t) {
      case 'u8': return new Uint8Array(this.buffer, at, n);
      case 'i8': return new Int8Array(this.buffer, at, n);
      case 'u16': return new Uint16Array(this.buffer, at, n);
      case 'i16': return new Int16Array(this.buffer, at, n);
      case 'f32': return new Float32Array(this.buffer, at, n);
    }
  }
}
