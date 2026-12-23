import type { Avatar3D } from '../domain/avatar3d';
import { framebufferToJpeg, loadAvatarAssets, openHeadless } from './chargement';
import { AvatarRenderer, GL } from './rendu';

/** Côté du portrait, en pixels : net jusqu'à 84 points sur un écran d'iPhone. */
export const PORTRAIT_SIZE = 240;

export function takePortrait(gl: GL, renderer: AvatarRenderer): Promise<string> {
  return framebufferToJpeg(gl, renderer.portrait(PORTRAIT_SIZE), PORTRAIT_SIZE);
}

/** Refait le portrait d'un avatar sans ouvrir l'éditeur. */
export async function renderPortrait(avatar: Avatar3D): Promise<string> {
  const { gl, close } = await openHeadless();
  try {
    const renderer = new AvatarRenderer(gl, await loadAvatarAssets());
    renderer.setAvatar(avatar);
    return await takePortrait(gl, renderer);
  } finally {
    close();
  }
}
