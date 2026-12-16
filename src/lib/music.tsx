import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { clampVolume, MelodyId, startVolume } from '../domain/settings';
import { useAppState } from '../state/AppState';

/** Mélodies originales générées pour Prière Box (voir scripts/generate-music.py). */
export const MELODY_SOURCES: Record<MelodyId, number> = {
  '1-piano-doux': require('../../assets/music/1-piano-doux.m4a'),
  '2-piano-celeste': require('../../assets/music/2-piano-celeste.m4a'),
  '3-harpe': require('../../assets/music/3-harpe.m4a'),
  '4-piano-pluie': require('../../assets/music/4-piano-pluie.m4a'),
  '5-acoustique': require('../../assets/music/5-acoustique.m4a'),
  '6-nature-oiseaux': require('../../assets/music/6-nature-oiseaux.m4a'),
  '7-meditation': require('../../assets/music/7-meditation.m4a'),
  '8-orgue-doux': require('../../assets/music/8-orgue-doux.m4a'),
  '9-flute-paisible': require('../../assets/music/9-flute-paisible.m4a'),
  '10-boite-a-musique': require('../../assets/music/10-boite-a-musique.m4a'),
  '11-cordes-douces': require('../../assets/music/11-cordes-douces.m4a'),
  '12-louange-guitare-piano': require('../../assets/music/12-louange-guitare-piano.m4a'),
};

interface Music {
  /** Mélodie en cours d'écoute d'essai (avant sélection), ou null. */
  previewing: MelodyId | null;
  preview: (id: MelodyId) => void;
  stopPreview: () => void;
}

const Ctx = createContext<Music>({ previewing: null, preview: () => {}, stopPreview: () => {} });

/**
 * Musique de fond : joue en boucle la mélodie choisie quand la musique est activée.
 * Un lecteur est créé par mélodie (plus fiable que de changer la source).
 * Le volume de départ est plafonné à 50 % et monte en douceur.
 */
export function MusicProvider({ children }: { children: ReactNode }) {
  const { settings, session } = useAppState();
  const player = useRef<AudioPlayer | null>(null);
  const current = useRef<MelodyId | null>(null);
  const fade = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [previewing, setPreviewing] = useState<MelodyId | null>(null);

  useEffect(() => {
    // playsInSilentMode : la musique s'entend même si l'iPhone est en mode silencieux.
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    return () => {
      if (fade.current) clearTimeout(fade.current);
      player.current?.remove();
      player.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    if (fade.current) clearTimeout(fade.current);
    try {
      player.current?.pause();
    } catch {}
  }, []);

  const playMelody = useCallback((id: MelodyId, volume: number) => {
    if (fade.current) clearTimeout(fade.current);
    try {
      if (!player.current || current.current !== id) {
        player.current?.remove();
        player.current = createAudioPlayer(MELODY_SOURCES[id]);
        current.current = id;
        player.current.volume = 0;
      }
      const p = player.current;
      p.loop = true;
      p.play();
      // Fondu d'entrée doux jusqu'au volume choisi.
      const target = startVolume(volume);
      const step = () => {
        const q = player.current;
        if (!q) return;
        const v = Math.min(target, q.volume + 0.05);
        q.volume = v;
        if (v < target) fade.current = setTimeout(step, 100);
      };
      if (p.volume > target) p.volume = target;
      step();
    } catch {
      // Un souci audio ne doit jamais bloquer l'application.
    }
  }, []);

  // Applique les préférences (sauf pendant une écoute d'essai).
  useEffect(() => {
    if (previewing) return;
    if (session && settings.musicOn) playMelody(settings.melody, settings.volume);
    else stop();
  }, [session, settings.musicOn, settings.melody, previewing, playMelody, stop]);

  // Changement de volume en direct.
  useEffect(() => {
    if (fade.current) clearTimeout(fade.current);
    if (player.current) player.current.volume = clampVolume(settings.volume);
  }, [settings.volume]);

  const preview = useCallback(
    (id: MelodyId) => {
      setPreviewing(id);
      playMelody(id, Math.max(settings.volume, 0.3));
    },
    [playMelody, settings.volume],
  );

  const stopPreview = useCallback(() => {
    stop();
    setPreviewing(null);
  }, [stop]);

  return <Ctx.Provider value={{ previewing, preview, stopPreview }}>{children}</Ctx.Provider>;
}

export const useMusic = () => useContext(Ctx);
