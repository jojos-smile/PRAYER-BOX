import { Asset } from 'expo-asset';
import { AVATAR_FILES } from './fichiers';
import type { AvatarAssets, GL, TextureName } from './rendu';

const uriOf = (module: number) => Asset.fromModule(module).uri;

export async function loadAvatarAssets(): Promise<AvatarAssets> {
  const read = async (module: number) => new Uint8Array(await (await fetch(uriOf(module))).arrayBuffer());
  const image = async (module: number) => { const i = new Image(); i.src = uriOf(module); await i.decode(); return i; };
  const names = Object.keys(AVATAR_FILES.textures) as TextureName[];
  const [body, hair, clothes, ...images] = await Promise.all([read(AVATAR_FILES.body), read(AVATAR_FILES.hair), read(AVATAR_FILES.clothes), ...names.map((n) => image(AVATAR_FILES.textures[n]))] as const);
  return { body, hair, clothes, textures: Object.fromEntries(names.map((n, i) => [n, images[i]])) as Record<TextureName, unknown> };
}

export async function openHeadless(): Promise<{ gl: GL; close: () => void }> {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) throw new Error('WebGL 2 indisponible');
  return { gl: gl as GL, close: () => gl.getExtension('WEBGL_lose_context')?.loseContext() };
}

export async function framebufferToJpeg(gl: GL, framebuffer: WebGLFramebuffer, size: number): Promise<string> {
  const px = new Uint8Array(size * size * 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, px);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!, img = ctx.createImageData(size, size), row = size * 4;
  for (let y = 0; y < size; y++) img.data.set(px.subarray((size - 1 - y) * row, (size - y) * row), y * row);
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/jpeg', 0.8);
}
