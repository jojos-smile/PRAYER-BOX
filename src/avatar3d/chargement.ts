import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { GLView } from 'expo-gl';
import { AVATAR_FILES } from './fichiers';
import type { AvatarAssets, GL, TextureName } from './rendu';

async function local(module: number): Promise<Asset> {
  const a = Asset.fromModule(module);
  await a.downloadAsync();
  return a;
}

/** Charge le modèle, les coiffures et les textures (fichiers embarqués dans l'appli). */
export async function loadAvatarAssets(): Promise<AvatarAssets> {
  const read = async (module: number) => new File((await local(module)).localUri!).bytes();
  const names = Object.keys(AVATAR_FILES.textures) as TextureName[];
  const [body, hair, clothes, ...images] = await Promise.all([read(AVATAR_FILES.body), read(AVATAR_FILES.hair), read(AVATAR_FILES.clothes), ...names.map((n) => local(AVATAR_FILES.textures[n]))]);
  return { body, hair, clothes, textures: Object.fromEntries(names.map((n, i) => [n, images[i]])) as Record<TextureName, unknown> };
}

/** Contexte graphique sans vue, pour refaire un portrait en arrière-plan. */
export async function openHeadless(): Promise<{ gl: GL; close: () => void }> {
  const gl = await GLView.createContextAsync();
  return { gl: gl as unknown as GL, close: () => { GLView.destroyContextAsync(gl).catch(() => {}); } };
}

/** Lit un tampon carré et le renvoie en image JPEG intégrée. */
export async function framebufferToJpeg(gl: GL, framebuffer: WebGLFramebuffer, size: number): Promise<string> {
  const shot = await GLView.takeSnapshotAsync(gl as never, { framebuffer, rect: { x: 0, y: 0, width: size, height: size }, format: 'jpeg', compress: 0.8 });
  const file = new File(shot.localUri);
  const data = await file.base64();
  file.delete();
  return `data:image/jpeg;base64,${data}`;
}
