import { GLView } from 'expo-gl';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, StyleSheet, Text, View } from 'react-native';
import { loadAvatarAssets } from '../avatar3d/chargement';
import { takePortrait } from '../avatar3d/portrait';
import { AvatarRenderer, GL, VIEWS } from '../avatar3d/rendu';
import { Avatar3D, clamp01, to2D } from '../domain/avatar3d';
import { colors } from '../theme';
import { Avatar } from './Avatar';

const IDLE_MS = 33;
/** Même angle, au plus près de l'angle actuel : le personnage tourne par le plus court chemin. */
const nearestTurn = (from: number, to: number) => to + Math.round((from - to) / (Math.PI * 2)) * Math.PI * 2;
export type ViewName = keyof typeof VIEWS;

export interface Avatar3DHandle {
  /** Va vers un angle de vue, en douceur. */
  show: (view: ViewName) => void;
  /** Tourne vers la face, le profil ou le dos sans changer le cadrage. */
  turn: (yaw: number) => void;
  zoomBy: (delta: number) => void;
  /** Portrait en image intégrée ; null si le rendu 3D n'est pas disponible. */
  capture: () => Promise<string | null>;
}

/** Personnage 3D interactif : glisser pour tourner (360°), pincer pour zoomer. */
export const Avatar3DView = forwardRef<Avatar3DHandle, { avatar: Avatar3D; initialView?: ViewName }>(function Avatar3DView({ avatar, initialView = 'visage' }, ref) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const renderer = useRef<AvatarRenderer | null>(null);
  const context = useRef<GL | null>(null);
  const alive = useRef(true);
  const frame = useRef(0);
  const current = useRef(avatar);
  current.current = avatar;
  // Vue affichée et vue visée : la première rejoint la seconde à chaque image.
  const view = useRef({ yaw: VIEWS[initialView].yaw as number, pitch: 0, zoom: VIEWS[initialView].zoom as number, low: 0 });
  const goal = useRef({ ...view.current });

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      cancelAnimationFrame(frame.current);
      renderer.current = null;
    };
  }, []);

  const draw = useCallback((now: number) => {
    const r = renderer.current, gl = context.current;
    if (!r || !gl) return;
    const v = view.current, g = goal.current;
    v.yaw += (g.yaw - v.yaw) * 0.2; v.pitch += (g.pitch - v.pitch) * 0.2; v.zoom += (g.zoom - v.zoom) * 0.16; v.low += (g.low - v.low) * 0.16;
    const t = now / 1000, cycle = t % 4.3;
    r.setAvatar(current.current);
    r.setBlink(cycle < 0.22 ? Math.sin((cycle / 0.22) * Math.PI) : 0);
    r.render(v, gl.drawingBufferWidth, gl.drawingBufferHeight, t);
    gl.endFrameEXP?.();
  }, []);

  const onContextCreate = useCallback(async (raw: unknown) => {
    try {
      const gl = raw as GL;
      const assets = await loadAvatarAssets();
      if (!alive.current) return;
      context.current = gl;
      renderer.current = new AvatarRenderer(gl, assets);
      let last = 0, shown: Avatar3D | null = null;
      const loop = (now: number) => {
        if (!alive.current) return;
        frame.current = requestAnimationFrame(loop);
        const v = view.current, g = goal.current;
        const moving = shown !== current.current || Math.abs(g.yaw - v.yaw) + Math.abs(g.zoom - v.zoom) + Math.abs(g.pitch - v.pitch) + Math.abs(g.low - v.low) > 0.002;
        // Pleine cadence pendant une action, moitié moins au repos pour ménager la batterie.
        if (!moving && now - last < IDLE_MS) return;
        last = now; shown = current.current;
        try { draw(now); } catch (e) { console.warn('Avatar 3D', e); alive.current = false; setStatus('failed'); }
      };
      draw(0);
      setStatus('ready');
      frame.current = requestAnimationFrame(loop);
    } catch (e) {
      console.warn('Avatar 3D', e);
      if (alive.current) setStatus('failed');
    }
  }, [draw]);

  useImperativeHandle(ref, () => ({
    show: (name) => {
      const v = VIEWS[name];
      goal.current = { yaw: nearestTurn(goal.current.yaw, v.yaw), pitch: 0, zoom: v.zoom, low: 'low' in v ? v.low : 0 };
    },
    turn: (yaw) => { goal.current = { ...goal.current, yaw: nearestTurn(goal.current.yaw, yaw), pitch: 0 }; },
    zoomBy: (d) => { goal.current.zoom = clamp01(goal.current.zoom + d); },
    capture: async () => {
      const r = renderer.current, gl = context.current;
      if (!r || !gl) return null;
      try {
        r.setAvatar(current.current);
        return await takePortrait(gl, r);
      } catch (e) {
        console.warn('Portrait', e);
        return null;
      }
    },
  }), []);

  const pan = useMemo(() => {
    let start = { ...goal.current }, spread = 0;
    const distance = (t: { pageX: number; pageY: number }[]) => Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => { start = { ...goal.current }; spread = 0; },
      onPanResponderMove: (e, g) => {
        const touches = e.nativeEvent.touches;
        if (touches.length >= 2) {
          const d = distance(touches as unknown as { pageX: number; pageY: number }[]);
          if (!spread) { spread = d; start = { ...goal.current }; }
          goal.current.zoom = clamp01(start.zoom + Math.log(d / spread) * 0.6);
        } else if (!spread) {
          goal.current.yaw = start.yaw + g.dx * 0.012;
          goal.current.pitch = Math.max(-0.25, Math.min(0.5, start.pitch + g.dy * 0.004));
        }
      },
    });
  }, []);

  return (
    <View style={styles.root} accessible accessibilityRole="image" accessibilityLabel="Aperçu de ton avatar. Glisse pour le faire tourner, pince pour zoomer." {...pan.panHandlers}>
      {status !== 'failed' && <GLView style={StyleSheet.absoluteFill} pointerEvents="none" msaaSamples={4} onContextCreate={onContextCreate} />}
      {status !== 'ready' && (
        <View style={styles.wait} pointerEvents="none">
          <Avatar config={to2D(avatar)} size={150} />
          {status === 'loading' ? <ActivityIndicator color={colors.gold} style={{ marginTop: 12 }} /> : <Text style={styles.note}>L’aperçu 3D n’est pas disponible sur cet appareil. Tes choix sont quand même enregistrés.</Text>}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.beige, overflow: 'hidden' },
  wait: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.beige, padding: 24 },
  note: { marginTop: 12, textAlign: 'center', color: colors.textMuted },
});
