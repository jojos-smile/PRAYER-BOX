import { useEffect, useRef } from 'react';
import { renderPortrait } from '../avatar3d/portrait';
import { portraitOf } from '../domain/avatar';
import { normalize3D } from '../domain/avatar3d';
import { useAppState } from '../state/AppState';

/** Laisse l'écran s'afficher avant de charger le modèle 3D. */
const DELAY_MS = 2500;

/** Refait et enregistre le portrait d'un avatar 3D qui n'en a pas de valable (échec ou image vide). */
export function PortraitKeeper() {
  const { profile, updateProfile } = useAppState();
  const latest = useRef({ profile, updateProfile });
  latest.current = { profile, updateProfile };
  const tried = useRef<unknown>(null);
  const avatar = profile?.avatar;

  useEffect(() => {
    if (!avatar?.v3d || portraitOf(avatar) || tried.current === avatar.v3d) return;
    const v3d = normalize3D(avatar.v3d);
    if (!v3d) return;
    const timer = setTimeout(async () => {
      tried.current = avatar.v3d;
      try {
        const portrait = await renderPortrait(v3d);
        const now = latest.current;
        // L'avatar a pu changer pendant le rendu.
        if (now.profile?.avatar === avatar) now.updateProfile({ firstName: now.profile.firstName, createdAt: now.profile.createdAt, avatar: { ...avatar, portrait } });
      } catch (e) {
        console.warn('Portrait', e);
      }
    }, DELAY_MS);
    return () => clearTimeout(timer);
  }, [avatar]);
  return null;
}
