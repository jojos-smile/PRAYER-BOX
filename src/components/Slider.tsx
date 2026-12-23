import { useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { clamp01, Gradient } from '../domain/avatar3d';
import { colors } from '../theme';

const THUMB = 28;

/** Curseur horizontal continu, de 0 à 1. `gradient` colore la piste, `thumbColor` le bouton. */
export function Slider({
  label, value, onChange, onEnd, valueLabel, gradient, thumbColor, minLabel, maxLabel, step = 0.05,
}: {
  label: string; value: number; onChange: (v: number) => void; onEnd: (v: number) => void; valueLabel?: string;
  gradient?: Gradient; thumbColor?: string; minLabel?: string; maxLabel?: string;
  /** Pas utilisé par VoiceOver et TalkBack. */
  step?: number;
}) {
  const [width, setWidth] = useState(0);
  const latest = useRef({ width, value, onChange, onEnd });
  latest.current = { width, value, onChange, onEnd };
  const start = useRef(0);

  const pan = useMemo(() => {
    const at = (x: number) => { const w = latest.current.width - THUMB; return w > 0 ? clamp01((x - THUMB / 2) / w) : latest.current.value; };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      // Laisse la page défiler si le geste est surtout vertical.
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
      // Une fois le bouton déplacé, plus rien ne peut reprendre le geste.
      onPanResponderTerminationRequest: (_, g) => Math.abs(g.dy) > Math.abs(g.dx) * 1.5 && Math.abs(g.dx) < 8,
      onPanResponderGrant: (e) => { start.current = e.nativeEvent.locationX; latest.current.onChange(at(start.current)); },
      onPanResponderMove: (_, g) => latest.current.onChange(at(start.current + g.dx)),
      onPanResponderRelease: (_, g) => latest.current.onEnd(at(start.current + g.dx)),
      onPanResponderTerminate: () => latest.current.onEnd(latest.current.value),
    });
  }, []);

  const id = `piste-${label.replace(/[^a-zA-Z]/g, '')}`;
  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={styles.label}>{label}</Text>
        {valueLabel != null && <Text style={styles.value}>{valueLabel}</Text>}
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100), text: valueLabel }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => onEnd(clamp01(value + (e.nativeEvent.actionName === 'increment' ? step : -step)))}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={styles.touch}
        {...pan.panHandlers}
      >
        <View pointerEvents="none" style={[styles.track, gradient && styles.trackTall]}>
          {gradient && width > 0 ? (
            <Svg width={width} height={16}>
              <Defs>
                <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
                  {gradient.map(([o, c]) => <Stop key={o} offset={o} stopColor={c} />)}
                </LinearGradient>
              </Defs>
              <Rect width={width} height={16} rx={8} fill={`url(#${id})`} />
            </Svg>
          ) : (
            <View style={[styles.fill, { width: `${value * 100}%` }]} />
          )}
        </View>
        {width > 0 && <View pointerEvents="none" style={[styles.thumb, { left: value * (width - THUMB) }, thumbColor != null && { backgroundColor: thumbColor }]} />}
      </View>
      {(minLabel || maxLabel) && (
        <View style={styles.head}>
          <Text style={styles.bound}>{minLabel}</Text>
          <Text style={styles.bound}>{maxLabel}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  head: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: 15, fontWeight: '700', color: colors.text },
  value: { fontSize: 14, color: colors.textMuted },
  touch: { height: 44, justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.beigeDark, overflow: 'hidden' },
  trackTall: { height: 16, borderRadius: 8 },
  fill: { height: 6, backgroundColor: colors.gold },
  thumb: {
    position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: colors.white, borderWidth: 3, borderColor: colors.white,
    shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 4,
  },
  bound: { fontSize: 12, color: colors.textMuted },
});
