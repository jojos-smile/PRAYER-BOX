import { Avatar3D, EYE_COLORS_3D, FacialHair, HairStyle, RGB, Weights, hairColorOf, hexToRgb, morphWeights, skinColorOf } from '../domain/avatar3d';
import { WornPiece, wornPieces } from '../domain/vetements';
import type { GarmentHeader } from './donnees';
import { BodyShape, HairShape, WardrobeShape } from './forme';
import { Mat4, lookAt, multiply, normalize3, ortho, perspective, rotationY } from './maths';
import * as S from './shaders';

/** Contexte WebGL 2 du navigateur ou d'expo-gl. */
export type GL = WebGL2RenderingContext & { endFrameEXP?: () => void; flushEXP?: () => void };
export interface AvatarAssets {
  body: Uint8Array;
  hair: Uint8Array;
  clothes: Uint8Array;
  /** Images acceptées par `texImage2D` : élément image (web) ou fichier local (expo-gl). */
  textures: Record<TextureName, unknown>;
}
export const TEXTURE_NAMES = ['pilosite', 'visage', 'details', 'teint', 'bruit', 'racines'] as const;
export type TextureName = (typeof TEXTURE_NAMES)[number];

export interface View {
  /** Rotation autour du personnage, en radians. */
  yaw: number;
  pitch: number;
  /** 0 = en pied, 1 = gros plan sur le visage. */
  zoom: number;
  /** De 0 à 1 : le zoom vise les chaussures au lieu du visage. */
  low?: number;
}
export const VIEWS = { visage: { yaw: 0.28, zoom: 0.93 }, buste: { yaw: 0.28, zoom: 0.72 }, pied: { yaw: 0.35, zoom: 0 }, profil: { yaw: Math.PI / 2, zoom: 0.94 }, dos: { yaw: Math.PI, zoom: 0.72 }, pieds: { yaw: 0.6, zoom: 0.85, low: 1 } } as const;

const SHADOW_SIZE = 1024;
const MOLES: [number, number, number][] = [[0.6914, 0.4707, 0.0032], [0.6738, 0.5527, 0.0042], [0.6035, 0.4307, 0.003], [0.835, 0.5146, 0.0034], [0.79, 0.4453, 0.0028]];
const SCAR_UV: Record<string, number[]> = { sourcil: [0.4707, 0.4458, 0.5215, 0.4375], joue: [0.6309, 0.5493, 0.7188, 0.5874], menton: [0.8203, 0.4844, 0.8691, 0.4727] };
const BROWS: Record<Avatar3D['browShape'], [number, number, number]> = { naturel: [0.05, 0.25, 0], droit: [0.12, -0.2, 0], arque: [0, 0.85, 0.1], anguleux: [0.25, 0.1, 0.75] };

interface Shell { len: number; layers: number; scale: number; curl: boolean; dense: number; lay: number; comb: [number, number, number]; fade: number; top: number }
/** Couche courte de chaque coiffure (la longueur est en décimètres). */
function shellOf(style: HairStyle, length: number, volume: number): Shell | null {
  const base: Shell = { len: 0.1, layers: 14, scale: 17, curl: false, dense: 0, lay: 0.6, comb: [0, -0.4, 0.9], fade: 0, top: 0 };
  const v = 0.6 + volume * 0.8, l = 0.5 + length;
  switch (style) {
    case 'rase': return { ...base, len: 0.012 + 0.03 * length, layers: 5, scale: 24, lay: 0.1 };
    case 'court': case 'raie': return { ...base, len: 0.05, layers: 6, scale: 18, lay: 1, comb: style === 'raie' ? [-1, -0.2, 0.2] : [0, -0.3, 0.9], fade: 0.5 };
    case 'degrade': return { ...base, len: 0.17 * l, layers: 22, scale: 0.8, curl: true, dense: volume, lay: 0, fade: 1, top: 0.6 * v };
    case 'crepus': return { ...base, len: 0.24 * l * v, layers: 26, scale: 0.75, curl: true, dense: volume, lay: 0, fade: 0.35 };
    case 'afro': return { ...base, len: 0.66 * l * v, layers: 44, scale: 0.5, curl: true, dense: 0.4 + volume * 0.6, lay: 0.05, comb: [0, -1, 0] };
    case 'nattes': return { ...base, len: 0.018, layers: 4, scale: 22, lay: 0 };
    case 'chignon': case 'queue': return { ...base, len: 0.03, layers: 5, scale: 20, lay: 1, comb: [0, 0.5, -0.9] };
    // Sous les mèches : racines denses pour qu'on ne voie jamais le crâne nu.
    default: return { ...base, len: 0.05, layers: 7, scale: 14, lay: 1, comb: [0, -0.6, -0.8] };
  }
}
/** Barbe, moustache, bouc ; longueur ; ombre sur la peau. */
const BEARDS: Record<FacialHair, { mask: [number, number, number]; len: number; layers: number } | null> = {
  aucune: null,
  naissante: { mask: [0.75, 0.75, 0.75], len: 0.016, layers: 4 },
  moustache: { mask: [0, 1, 0], len: 0.05, layers: 10 },
  bouc: { mask: [0, 1, 1], len: 0.075, layers: 12 },
  courte: { mask: [0.95, 1, 1], len: 0.055, layers: 10 },
  pleine: { mask: [1, 1, 1], len: 0.15, layers: 20 },
  longue: { mask: [1, 1, 1], len: 0.36, layers: 34 },
};

/** Demi-largeur de chemise visible sous chaque veste (dm) ; 0 : veste fermée jusqu'au col. */
const UNDER: Record<string, number> = { classique: 0.78, elegante: 0.78, decontractee: 0.62, moderne: 0 };
const FABRICS = { coton: 0, laine: 1, jean: 2, soie: 3, cuir: 4 } as const;

const toLinear = (c: RGB): RGB => [c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2];

class Program {
  readonly id: WebGLProgram;
  private uniforms = new Map<string, WebGLUniformLocation | null>();
  private attributes = new Map<string, number>();
  constructor(private gl: GL, vs: string, fs: string) {
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`Shader : ${gl.getShaderInfoLog(s) ?? ''}`);
      return s;
    };
    this.id = gl.createProgram()!;
    gl.attachShader(this.id, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(this.id, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(this.id);
    if (!gl.getProgramParameter(this.id, gl.LINK_STATUS)) throw new Error(`Programme : ${gl.getProgramInfoLog(this.id) ?? ''}`);
  }
  u(name: string) {
    if (!this.uniforms.has(name)) this.uniforms.set(name, this.gl.getUniformLocation(this.id, name));
    return this.uniforms.get(name)!;
  }
  a(name: string) {
    if (!this.attributes.has(name)) this.attributes.set(name, this.gl.getAttribLocation(this.id, name));
    return this.attributes.get(name)!;
  }
  f(name: string, ...v: number[]) {
    const g = this.gl, l = this.u(name);
    if (l == null) return;
    if (v.length === 1) g.uniform1f(l, v[0]); else if (v.length === 2) g.uniform2f(l, v[0], v[1]); else if (v.length === 3) g.uniform3f(l, v[0], v[1], v[2]); else g.uniform4f(l, v[0], v[1], v[2], v[3]);
  }
  m(name: string, m: Mat4) { const l = this.u(name); if (l != null) this.gl.uniformMatrix4fv(l, false, m); }
}

interface Attribute { buffer: WebGLBuffer; size: number; type: number; normalized: boolean }

/** Dessine un avatar. Une instance par contexte graphique. */
export class AvatarRenderer {
  private body: BodyShape;
  private hair: HairShape;
  private wardrobe: WardrobeShape;
  private worn: WornPiece[] = [];
  private clothesKey = '';
  private loaded: Partial<Record<string, string>> = {};
  private programs: Record<'skin' | 'cloth' | 'lash' | 'eye' | 'shell' | 'hair' | 'depth' | 'depthHair' | 'back' | 'floor' | 'copy', Program>;
  private textures = {} as Record<TextureName, WebGLTexture>;
  private buffers: Record<string, WebGLBuffer> = {};
  private shadowFb: WebGLFramebuffer | null = null;
  private shadowTex: WebGLTexture;
  private portraitFb: WebGLFramebuffer | null = null;
  private sphereCount = 0;
  private scalpCount: number;
  private beardCount: number;
  private avatar: Avatar3D | null = null;
  private weights: Weights = {};
  private blink = 0;
  private hairKey = '';
  private hairCount = 0;
  private hairSolid = false;
  private dirty = true;
  private frame = { floor: -8, top: 8.5, eyeY: 7.3, headX: 0, headY: 7.4, headZ: 0.55, headR: 1 };
  private positions: Float32Array;
  private normals: Float32Array;

  constructor(private gl: GL, assets: AvatarAssets) {
    this.body = new BodyShape(assets.body);
    this.hair = new HairShape(assets.hair);
    this.wardrobe = new WardrobeShape(assets.clothes);
    const P = (vs: string, fs: string) => new Program(gl, vs, fs);
    this.programs = {
      skin: P(S.BODY_VS, S.SKIN_FS), cloth: P(S.CLOTH_VS, S.CLOTH_FS), lash: P(S.BODY_VS, S.LASH_FS), eye: P(S.EYE_VS, S.EYE_FS), shell: P(S.SHELL_VS, S.SHELL_FS),
      hair: P(S.HAIR_VS, S.HAIR_FS), depth: P(S.DEPTH_VS, S.DEPTH_FS), depthHair: P(S.HAIR_VS, S.DEPTH_HAIR_FS), back: P(S.BACK_VS, S.BACK_FS), floor: P(S.FLOOR_VS, S.FLOOR_FS), copy: P(S.BACK_VS, S.COPY_FS),
    };
    for (const name of TEXTURE_NAMES) this.textures[name] = this.texture(assets.textures[name], name === 'bruit' || name === 'racines');
    const h = this.body.pack.header;
    this.positions = new Float32Array(h.ng * 3);
    this.normals = new Float32Array(h.ng * 3);
    this.upload('uv', this.body.pack.get(h.uv));
    this.upload('aux', this.body.pack.get(h.aux));
    this.upload('index', this.body.index, true);
    const scalp = this.body.pack.get(h.scalp), beard = this.body.pack.get(h.beard);
    this.scalpCount = scalp.length; this.beardCount = beard.length;
    this.upload('scalp', scalp, true);
    this.upload('beard', beard, true);
    this.upload('quad', new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    this.sphere();
    this.shadowTex = gl.createTexture()!;
    this.shadowTarget();
  }

  private upload(name: string, data: ArrayBufferView, index = false, dynamic = false) {
    const g = this.gl, target = index ? g.ELEMENT_ARRAY_BUFFER : g.ARRAY_BUFFER;
    this.buffers[name] ??= g.createBuffer()!;
    g.bindBuffer(target, this.buffers[name]);
    g.bufferData(target, data, dynamic ? g.DYNAMIC_DRAW : g.STATIC_DRAW);
  }

  private texture(source: unknown, repeat: boolean): WebGLTexture {
    const g = this.gl, t = g.createTexture()!;
    g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, source as TexImageSource);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, repeat ? g.REPEAT : g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, repeat ? g.REPEAT : g.CLAMP_TO_EDGE);
    return t;
  }

  private shadowTarget() {
    const g = this.gl;
    g.bindTexture(g.TEXTURE_2D, this.shadowTex);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, SHADOW_SIZE, SHADOW_SIZE, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    for (const p of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, p, g.NEAREST);
    for (const p of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, p, g.CLAMP_TO_EDGE);
    const fb = g.createFramebuffer()!, depth = g.createRenderbuffer()!;
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.shadowTex, 0);
    g.bindRenderbuffer(g.RENDERBUFFER, depth);
    g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT16, SHADOW_SIZE, SHADOW_SIZE);
    g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, depth);
    // Sans tampon d'ombre, l'avatar reste affiché, simplement sans ombre portée.
    this.shadowFb = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE ? fb : null;
    g.bindFramebuffer(g.FRAMEBUFFER, null);
  }

  private sphere() {
    // Demi-sphère avant de l'œil (la face arrière est toujours cachée par la tête).
    const rings = 24, seg = 40, pos: number[] = [], idx: number[] = [];
    for (let r = 0; r <= rings; r++) for (let s = 0; s <= seg; s++) {
      const a = (r / rings) * Math.PI * 0.56, b = (s / seg) * Math.PI * 2;
      pos.push(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a));
      if (r < rings && s < seg) { const i = r * (seg + 1) + s; idx.push(i, i + seg + 1, i + 1, i + 1, i + seg + 1, i + seg + 2); }
    }
    this.sphereCount = idx.length;
    this.upload('spherePos', new Float32Array(pos));
    this.upload('sphereIdx', new Uint16Array(idx), true);
  }

  setAvatar(a: Avatar3D) {
    if (this.avatar === a) return;
    this.avatar = a;
    this.weights = morphWeights(a);
    this.dirty = true;
  }

  /** Clignement des yeux : 0 ouvert, 1 fermé. */
  setBlink(v: number) {
    if (Math.abs(v - this.blink) < 0.004) return;
    this.blink = v;
    this.dirty = true;
  }

  private update() {
    const a = this.avatar;
    if (!a || !this.dirty) return;
    this.dirty = false;
    const sex = a.sex === 'homme' ? 'male' : 'female';
    if (this.body.apply(sex, { ...this.weights, blink: this.blink })) {
      this.body.expand(this.body.positions, this.positions);
      this.body.expand(this.body.normals, this.normals);
      this.upload('pos', this.positions, false, true);
      this.upload('nor', this.normals, false, true);
      const l = this.body.anchor('leye'), r = this.body.anchor('reye'), top = this.body.top(), floor = this.frame.floor;
      const eyeY = (l[1] + r[1]) / 2;
      this.frame = { floor, top, eyeY, headX: 0, headY: eyeY + 0.12, headZ: (l[2] + r[2]) / 2 - 0.72, headR: Math.max(0.6, top - eyeY) };
    }
    this.dress(a, sex);
    const style = this.hair.has(a.hairStyle) ? a.hairStyle : '';
    // Le clignement ne déplace pas les cheveux : inutile de les recalculer.
    const key = JSON.stringify([style, a.hairLength, a.hairVolume, sex, a.height, a.weight, a.muscle, a.face, a.shoulders, a.wrinkles, a.hips, a.waist, a.legs]);
    if (key === this.hairKey) return;
    this.hairKey = key;
    this.hairCount = 0;
    if (style) {
      const m = this.hair.mesh(style), pack = this.hair.pack, index = pack.get(m.idx);
      this.upload('hairPos', this.hair.build(style, this.body, a.sex === 'homme' ? a.hairLength * 0.7 : a.hairLength, a.hairVolume), false, true);
      this.upload('hairNor', pack.get(m.nrm));
      this.upload('hairTan', pack.get(m.tan));
      this.upload('hairUv', pack.get(m.uv));
      this.upload('hairIdx', index, true);
      this.hairCount = index.length;
      this.hairSolid = !m.twoSided;
    }
  }

  /** Recalcule les vêtements portés si la tenue ou la morphologie a changé (pas pour un clignement). */
  private dress(a: Avatar3D, sex: string) {
    this.worn = wornPieces(a.sex, a);
    const key = JSON.stringify([sex, this.worn.map((w) => w.piece), a.height, a.weight, a.muscle, a.shoulders, a.hips, a.waist, a.legs]);
    if (key === this.clothesKey) return;
    this.clothesKey = key;
    for (const { slot, piece } of this.worn) {
      const shape = this.wardrobe.build(piece, this.body), pack = this.wardrobe.pack, m = this.wardrobe.mesh(piece);
      this.upload(`${slot}Pos`, shape.positions, false, true);
      this.upload(`${slot}Nor`, shape.normals, false, true);
      if (this.loaded[slot] !== piece) { this.upload(`${slot}Aux`, pack.get(m.aux)); this.upload(`${slot}Idx`, pack.get(m.idx), true); this.loaded[slot] = piece; }
      if (slot === 'shoes') this.frame.floor = shape.floor;
    }
  }

  private pieceCount(m: GarmentHeader) { return m.idx[1]; }

  private bindCloth(p: Program, slot: string) {
    const g = this.gl, b = this.buffers;
    this.bind(p, 'aPos', { buffer: b[`${slot}Pos`], size: 3, type: g.FLOAT, normalized: false });
    this.bind(p, 'aNor', { buffer: b[`${slot}Nor`], size: 3, type: g.FLOAT, normalized: false });
    this.bind(p, 'aAux', { buffer: b[`${slot}Aux`], size: 4, type: g.UNSIGNED_BYTE, normalized: true });
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, b[`${slot}Idx`]);
  }

  private camera(view: View, aspect: number) {
    const f = this.frame, z = Math.max(0, Math.min(1, view.zoom)), k = z * z * (3 - 2 * z);
    // Hauteur visible (dm) et point visé : du personnage entier au visage.
    const full = (f.top - f.floor) * 1.3, low = view.low ?? 0, close = f.headR * 2.95 * (1 - low) + 4.4 * low;
    const narrow = aspect < 0.72 ? 0.72 / aspect : 1;
    const span = Math.exp(Math.log(full) * (1 - k) + Math.log(close * narrow) * k);
    const cy = ((f.top + f.floor) / 2 - 0.6) * (1 - k) + ((f.eyeY - f.headR * 0.12) * (1 - low) + (f.floor + 1) * low) * k;
    const target: [number, number, number] = [0, cy, 0.45 * k];
    const fov = 0.36, dist = span / 2 / Math.tan(fov / 2);
    const eye: [number, number, number] = [0, target[1] + Math.sin(view.pitch) * dist, target[2] + Math.cos(view.pitch) * dist];
    return { vp: multiply(perspective(fov, aspect, Math.max(0.5, dist - 9), dist + 12), lookAt(eye, target)), eye, k };
  }

  private bind(p: Program, name: string, at: Attribute) {
    const g = this.gl, l = p.a(name);
    if (l < 0) return;
    g.bindBuffer(g.ARRAY_BUFFER, at.buffer);
    g.enableVertexAttribArray(l);
    g.vertexAttribPointer(l, at.size, at.type, at.normalized, 0, 0);
  }
  private use(p: Program) {
    const g = this.gl;
    for (let i = 0; i < 5; i++) g.disableVertexAttribArray(i);
    g.useProgram(p.id);
  }
  private bindBody(p: Program) {
    const g = this.gl, b = this.buffers;
    this.bind(p, 'aPos', { buffer: b.pos, size: 3, type: g.FLOAT, normalized: false });
    this.bind(p, 'aNor', { buffer: b.nor, size: 3, type: g.FLOAT, normalized: false });
    this.bind(p, 'aUv', { buffer: b.uv, size: 2, type: g.FLOAT, normalized: false });
    this.bind(p, 'aAux', { buffer: b.aux, size: 4, type: g.UNSIGNED_BYTE, normalized: true });
  }
  private bindHair(p: Program) {
    const g = this.gl, b = this.buffers;
    this.bind(p, 'aPos', { buffer: b.hairPos, size: 3, type: g.FLOAT, normalized: false });
    this.bind(p, 'aNor', { buffer: b.hairNor, size: 4, type: g.BYTE, normalized: true });
    this.bind(p, 'aTan', { buffer: b.hairTan, size: 4, type: g.BYTE, normalized: true });
    this.bind(p, 'aUv', { buffer: b.hairUv, size: 4, type: g.UNSIGNED_BYTE, normalized: true });
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, b.hairIdx);
  }
  private tex(p: Program, unit: number, uniform: string, t: WebGLTexture) {
    const g = this.gl, l = p.u(uniform);
    if (l == null) return;
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(g.TEXTURE_2D, t);
    g.uniform1i(l, unit);
  }
  private part(name: string) {
    const g = this.gl, r = this.body.range(name);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.buffers.index);
    g.drawElements(g.TRIANGLES, r.count, g.UNSIGNED_SHORT, r.start * 2);
  }

  /** `target` : tampon de destination ; à omettre pour l'écran. */
  render(view: View, width: number, height: number, time = 0, target: WebGLFramebuffer | null = null) {
    const a = this.avatar;
    if (!a) return;
    this.update();
    const g = this.gl, P = this.programs, f = this.frame, T = this.textures;
    const model = rotationY(view.yaw), cam = this.camera(view, width / height);

    // Lumière principale : cadrée sur la tête en gros plan, sur le corps entier sinon.
    const half = 2.1 * cam.k + 9.6 * (1 - cam.k), cy = f.headY * cam.k + ((f.top + f.floor) / 2) * (1 - cam.k) - 0.35 * cam.k;
    const dir = normalize3([0.482, 0.536, 0.693]), c: [number, number, number] = [0, cy, 0.2];
    const light = multiply(ortho(half, 1, 41), lookAt([c[0] + dir[0] * 20, c[1] + dir[1] * 20, c[2] + dir[2] * 20], c));
    const jacket = this.worn.find((w) => w.slot === 'jacket');

    g.enable(g.DEPTH_TEST);
    g.depthFunc(g.LEQUAL);
    g.depthMask(true);
    g.disable(g.CULL_FACE);
    g.disable(g.BLEND);
    if (this.shadowFb) {
      g.bindFramebuffer(g.FRAMEBUFFER, this.shadowFb);
      g.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
      g.clearColor(1, 1, 1, 1);
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      this.use(P.depth);
      P.depth.m('uVP', light); P.depth.m('uModel', model);
      this.bindBody(P.depth);
      for (const n of ['tete', 'corps']) this.part(n);
      for (const w of this.worn) {
        if (jacket && w.slot === 'top') continue;
        this.bindCloth(P.depth, w.slot);
        g.drawElements(g.TRIANGLES, this.wardrobe.mesh(w.piece).ombre, g.UNSIGNED_SHORT, 0);
      }
      if (this.hairCount) {
        this.use(P.depthHair);
        P.depthHair.m('uVP', light); P.depthHair.m('uModel', model); P.depthHair.f('uTime', time); P.depthHair.f('uSolid', this.hairSolid ? 1 : 0);
        this.tex(P.depthHair, 0, 'uNoise', T.bruit);
        this.bindHair(P.depthHair);
        g.drawElements(g.TRIANGLES, this.hairCount, g.UNSIGNED_SHORT, 0);
      }
      }
    g.bindFramebuffer(g.FRAMEBUFFER, target);

    g.viewport(0, 0, width, height);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const quad: Attribute = { buffer: this.buffers.quad, size: 2, type: g.FLOAT, normalized: false };
    {
      g.depthMask(false);
      this.use(P.back);
      this.bind(P.back, 'aPos', quad);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      if (view.pitch > -0.02) {
        g.enable(g.BLEND);
        g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
        this.use(P.floor);
        P.floor.m('uVP', cam.vp); P.floor.f('uFloor', f.floor);
        this.bind(P.floor, 'aPos', quad);
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
        g.disable(g.BLEND);
      }
      g.depthMask(true);
    }

    const common = (p: Program) => {
      this.use(p);
      p.m('uVP', cam.vp); p.m('uModel', model); p.m('uLight', light);
      p.f('uEye', ...cam.eye); p.f('uShadowOn', this.shadowFb ? 1 : 0); p.f('uTime', time);
      p.f('uSexF', a.sex === 'femme' ? 1 : 0); p.f('uFemale', a.sex === 'femme' ? 1 : 0); p.f('uBreath', 0);
      this.tex(p, 0, 'uShadow', this.shadowTex);
      this.tex(p, 1, 'uNoise', T.bruit);
      this.tex(p, 2, 'uPilo', T.pilosite);
      this.tex(p, 3, 'uFace', T.visage);
      this.tex(p, 4, 'uDetail', T.details);
      this.tex(p, 5, 'uTint', T.teint);
      this.tex(p, 6, 'uRoots', T.racines);
    };
    const skin = toLinear(skinColorOf(a)), hair = toLinear(hairColorOf(a)).map((v) => v * 0.98 + 0.007) as RGB, beard = BEARDS[a.beard];
    const shell = shellOf(a.hairStyle, a.hairLength, a.hairVolume);

    const s = P.skin;
    common(s);
    s.f('uSkin', ...skin); s.f('uHair', ...hair); s.f('uTone', a.skinTone);
    s.f('uBrow', ...BROWS[a.browShape], 0.20 + 0.42 * a.browThickness);
    s.f('uBeard', ...(beard ? beard.mask : [0, 0, 0] as const)); s.f('uScalp', shell ? 1 : 0);
    s.f('uFreckles', a.freckles); s.f('uWrinkles', a.wrinkles); s.f('uBodyHair', a.bodyHair);
    MOLES.forEach((m, i) => s.f(`uMoles[${i}]`, m[0], m[1], m[2], i < a.moles ? 0.92 : 0));
    const scar = SCAR_UV[a.scar];
    s.f('uScarOn', scar ? 1 : 0);
    if (scar) s.f('uScar', ...scar);
    this.bindBody(s);
    this.part('tete');
    this.part('corps');

    const cl = P.cloth;
    common(cl);
    for (const { slot, piece, garment: o, color } of this.worn) {
      const m = this.wardrobe.mesh(piece), main = toLinear(hexToRgb(color)), upper = slot !== 'bottom' && slot !== 'shoes';
      this.bindCloth(cl, slot);
      cl.f('uColor', ...main);
      cl.f('uTrim', ...(o.trim ? toLinear(hexToRgb(o.trim)) : main));
      // Boutons ton sur ton par défaut, éclaircis ou assombris pour rester visibles.
      cl.f('uButton', ...(o.button ? toLinear(hexToRgb(o.button)) : main.map((v) => ((main[0] + main[1] + main[2]) / 3 > 0.35 ? v * 0.72 : v * 1.6 + 0.03)) as RGB));
      cl.f('uFabric', FABRICS[o.fabric ?? 'coton']); cl.f('uFloral', o.floral ? 1 : 0); cl.f('uCrease', o.crease ? 1 : 0);
      cl.f('uBreath', upper ? 0.012 + 0.012 * Math.sin(time * 1.5) : 0);
      // Sous une veste, seul le devant de la chemise reste visible.
      const under = slot === 'top' && jacket ? UNDER[jacket.garment.id] ?? 0 : 9;
      cl.f('uUnder', under);
      if (under > 0) g.drawElements(g.TRIANGLES, m.corps, g.UNSIGNED_SHORT, 0);
      cl.f('uUnder', 9);
      const rest = this.pieceCount(m) - m.corps;
      // Le blouson a son propre col : celui de la chemise ne dépasse pas.
      if (under > 0 && rest > 0 && !(slot === 'top' && jacket?.garment.id === 'decontractee')) g.drawElements(g.TRIANGLES, rest, g.UNSIGNED_SHORT, m.corps * 2);
    }

    const e = P.eye;
    common(e);
    this.bind(e, 'aPos', { buffer: this.buffers.spherePos, size: 3, type: g.FLOAT, normalized: false });
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.buffers.sphereIdx);
    e.f('uIris', ...toLinear(hexToRgb((EYE_COLORS_3D.find((x) => x.id === a.eyeColor) ?? EYE_COLORS_3D[0]).color))); e.f('uTone', a.skinTone);
    // Le regard suit légèrement la caméra, avec de petits mouvements naturels.
    const back = Math.cos(view.yaw) < 0.2, lx = (back ? 0 : -Math.max(-0.22, Math.min(0.22, Math.sin(view.yaw) * 0.55))) + Math.sin(time * 0.7) * Math.sin(time * 0.31) * 0.05;
    for (const side of ['l', 'r'] as const) {
      const o = this.body.anchor(`${side}eye`), front = this.body.anchor(`${side}front`), radius = Math.hypot(front[0] - o[0], front[1] - o[1], front[2] - o[2]);
      e.f('uBall', o[0], o[1], o[2], radius); e.f('uLook', lx, view.pitch * 0.4); e.f('uSide', side === 'l' ? 1 : 2);
      g.drawElements(g.TRIANGLES, this.sphereCount, g.UNSIGNED_SHORT, 0);
    }

    const la = P.lash;
    common(la);
    la.f('uHair', ...hair);
    this.bindBody(la);
    this.part('cils');

    const sh = P.shell;
    common(sh);
    this.bindBody(sh);
    sh.f('uHair', ...hair); sh.f('uHead', f.headX, f.headY, f.headZ, f.headR);
    const drawShell = (d: Shell, mode: number, mask: readonly number[]) => {
      sh.f('uMode', mode); sh.f('uLen', d.len); sh.f('uScale', d.scale * (d.curl ? 1 : 2)); sh.f('uCurl', d.curl ? 1 : 0); sh.f('uDense', d.dense); sh.f('uLay', d.lay);
      sh.f('uComb', ...d.comb); sh.f('uFade', d.fade); sh.f('uTop', d.top); sh.f('uDither', 1.4 / d.layers); sh.f('uBeard', mask[0], mask[1], mask[2]);
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, mode ? this.buffers.beard : this.buffers.scalp);
      for (let i = d.layers; i > 0; i--) { sh.f('uH', i / d.layers); g.drawElements(g.TRIANGLES, mode ? this.beardCount : this.scalpCount, g.UNSIGNED_SHORT, 0); }
    };
    if (shell) drawShell(shell, 0, [0, 0, 0]);
    if (beard) drawShell({ len: beard.len, layers: beard.layers, scale: 17, curl: false, dense: 0, lay: 0.75, comb: [0, -1, 0], fade: 0, top: 0 }, 1, beard.mask);

    if (this.hairCount) {
      const h = P.hair;
      common(h);
      h.f('uHair', ...hair); h.f('uSolid', this.hairSolid ? 1 : 0);
      this.bindHair(h);
      g.drawElements(g.TRIANGLES, this.hairCount, g.UNSIGNED_SHORT, 0);
    }
  }

  /**
   * Portrait carré (tête et épaules) dans un petit tampon hors écran, prêt à être lu.
   * Lève une erreur si l'image est restée vide, pour ne jamais enregistrer un portrait blanc.
   */
  portrait(size: number): WebGLFramebuffer {
    const g = this.gl, big = 512;
    const targetOf = (side: number, depth: boolean) => {
      const tex = g.createTexture()!, fb = g.createFramebuffer()!;
      g.bindTexture(g.TEXTURE_2D, tex);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, side, side, 0, g.RGBA, g.UNSIGNED_BYTE, null);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      g.bindFramebuffer(g.FRAMEBUFFER, fb);
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0);
      let rb: WebGLRenderbuffer | null = null;
      if (depth) {
        rb = g.createRenderbuffer()!;
        g.bindRenderbuffer(g.RENDERBUFFER, rb);
        g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT16, side, side);
        g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, rb);
      }
      return { tex, fb, rb };
    };
    this.setBlink(0);
    const large = targetOf(big, true);
    this.render({ yaw: 0.25, pitch: 0, zoom: 0.87 }, big, big, 0, large.fb);
    // Réduction par mipmaps : lisse les cheveux fins, que l'anticrénelage de l'écran ne couvre pas ici.
    g.bindTexture(g.TEXTURE_2D, large.tex);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    this.portraitFb ??= targetOf(size, false).fb;
    g.bindFramebuffer(g.FRAMEBUFFER, this.portraitFb);
    g.viewport(0, 0, size, size);
    g.disable(g.DEPTH_TEST);
    const p = this.programs.copy;
    this.use(p);
    this.tex(p, 0, 'uImage', large.tex);
    this.bind(p, 'aPos', { buffer: this.buffers.quad, size: 2, type: g.FLOAT, normalized: false });
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.deleteFramebuffer(large.fb); g.deleteTexture(large.tex); g.deleteRenderbuffer(large.rb);
    // expo-gl garde les commandes en attente ; la capture native, elle, lit le tampon sans les attendre.
    g.flushEXP?.();
    const row = new Uint8Array(size * 4);
    g.bindFramebuffer(g.FRAMEBUFFER, this.portraitFb);
    g.readPixels(0, size >> 1, size, 1, g.RGBA, g.UNSIGNED_BYTE, row);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    let min = 255, max = 0;
    for (let i = 0; i < row.length; i += 4) { min = Math.min(min, row[i]); max = Math.max(max, row[i]); }
    if (max - min < 12) throw new Error('Portrait vide');
    return this.portraitFb;
  }

  dispose() {
    const g = this.gl;
    for (const b of Object.values(this.buffers)) g.deleteBuffer(b);
    for (const t of Object.values(this.textures)) g.deleteTexture(t);
    g.deleteTexture(this.shadowTex);
    if (this.shadowFb) g.deleteFramebuffer(this.shadowFb);
    for (const p of Object.values(this.programs)) g.deleteProgram(p.id);
  }
}
