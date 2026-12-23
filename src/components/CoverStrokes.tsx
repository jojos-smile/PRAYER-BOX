import { StyleSheet, View } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { colors } from '../theme';

/**
 * Traits de la couverture de la Bible fermée, mesurés depuis le centre de la scène : [x1, y1, x2, y2].
 * Le contour d'abord, puis la croix. Ils doivent tomber sur la couverture dessinée dans `intro.tsx`.
 */
const STROKES = [
  [-70, -99, 74, -99],
  [74, -99, 74, 99],
  [74, 99, -70, 99],
  [-70, 99, -70, -99],
  [2, -50, 2, 4],
  [-17, -32, 21, -32],
];

/** Moment (0 → 1) où chaque trait commence et finit ; entre deux traits séparés, la pointe se déplace sans dessiner. */
const TIMES = [
  [0, 0.17],
  [0.17, 0.4],
  [0.4, 0.57],
  [0.57, 0.8],
  [0.85, 0.92],
  [0.95, 1],
];

const THICKNESS = 4;

/** Position de la pointe pour un avancement donné du dessin. */
export function penPosition(p: number) {
  'worklet';
  for (let i = 0; i < STROKES.length; i++) {
    const [x1, y1, x2, y2] = STROKES[i];
    const [from, to] = TIMES[i];
    if (p < from) {
      const [, , px, py] = STROKES[i - 1];
      const start = TIMES[i - 1][1];
      const k = (p - start) / (from - start);
      return { x: px + (x1 - px) * k, y: py + (y1 - py) * k };
    }
    if (p <= to) {
      const k = (p - from) / (to - from);
      return { x: x1 + (x2 - x1) * k, y: y1 + (y2 - y1) * k };
    }
  }
  return { x: STROKES[STROKES.length - 1][2], y: STROKES[STROKES.length - 1][3] };
}

/** Traits dorés tracés par la pointe de l'épée ; ils s'effacent quand la Bible se matérialise. */
export function CoverStrokes({ progress, fade }: { progress: SharedValue<number>; fade: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: 1 - fade.value }));
  return (
    <Animated.View pointerEvents="none" style={[styles.origin, style]}>
      {STROKES.map((_, i) => (
        <Stroke key={i} index={i} progress={progress} />
      ))}
    </Animated.View>
  );
}

function Stroke({ index, progress }: { index: number; progress: SharedValue<number> }) {
  const [x1, y1, x2, y2] = STROKES[index];
  const [from, to] = TIMES[index];
  const style = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (progress.value - from) / (to - from)));
    const x = x1 + (x2 - x1) * k;
    const y = y1 + (y2 - y1) * k;
    return {
      opacity: k > 0 ? 1 : 0,
      left: Math.min(x1, x) - THICKNESS / 2,
      top: Math.min(y1, y) - THICKNESS / 2,
      width: Math.abs(x - x1) + THICKNESS,
      height: Math.abs(y - y1) + THICKNESS,
    };
  });
  return (
    <Animated.View style={[styles.stroke, style]}>
      <View style={styles.core} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  origin: { position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 },
  stroke: {
    position: 'absolute',
    borderRadius: THICKNESS / 2,
    backgroundColor: '#FF9A3C',
    shadowColor: '#FF7A1F',
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  core: { flex: 1, margin: 1, borderRadius: 1, backgroundColor: colors.gold },
});
