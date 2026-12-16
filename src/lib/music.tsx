import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { MelodyId, startVolume } from '../domain/settings';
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
 * Le volume de départ est plafonné à 50 % et monte en douceur.
 */
export function MusicProvider({ children }: { children: ReactNode }) {
  const { settings, session } = useAppState();
  const player = useRef<AudioPlayer | null>(null);
  const current = useRef<MelodyId | null>(null);
  const [previewing, setPreviewing] = useState<MelodyId | null>(null);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: false, shouldPlayInBackground: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    player.current = createAudioPlayer(null);
    player.current.loop = true;
    return () => {
      player.current?.remove();
      player.current = null;
    };
  }, []);

  const playMelody = useCallback((id: MelodyId, volume: number) => {
    const p = player.current;
    if (!p) return;
    if (current.current !== id) {
      p.replace(MELODY_SOURCES[id]);
      current.current = id;
      p.volume = 0;
    }
    p.loop = true;
    p.play();
    // Fondu d'entrée doux jusqu'au volume choisi.
    const target = startVolume(volume);
    let v = Math.min(p.volume, target);
    const step = () => {
      if (!player.current) return;
      v = Math.min(target, v + 0.05);
      player.current.volume = v;
      if (v < target) setTimeout(step, 120);
    };
    step();
  }, []);

  // Applique les préférences (sauf pendant une écoute d'essai).
  useEffect(() => {
    const p = player.current;
    if (!p || previewing) return;
    if (session && settings.musicOn) playMelody(settings.melody, settings.volume);
    else p.pause();
  }, [session, settings.musicOn, settings.melody, previewing, playMelody, settings.volume]);

  useEffect(() => {
    if (player.current && current.current) player.current.volume = settings.volume;
  }, [settings.volume]);

  const preview = useCallback(
    (id: MelodyId) => {
      setPreviewing(id);
      playMelody(id, settings.volume || 0.3);
    },
    [playMelody, settings.volume],
  );

  const stopPreview = useCallback(() => {
    player.current?.pause();
    setPreviewing(null);
  }, []);

  return <Ctx.Provider value={{ previewing, preview, stopPreview }}>{children}</Ctx.Provider>;
}

export const useMusic = () => useContext(Ctx);
