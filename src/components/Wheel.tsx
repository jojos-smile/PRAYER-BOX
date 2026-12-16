import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Polygon, Text as SvgText } from 'react-native-svg';
import { colors } from '../theme';

const N = 36;
const FILLS = ['#FFFFFF', colors.beige, '#E4EBDD', colors.goldLight];

function wedge(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M${cx} ${cy} L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`;
}

/** Roue des 36 défis : seules les cases numérotées sont visibles, jamais le contenu des défis. */
export const Wheel = memo(function Wheel({ size, rotation, highlight }: { size: number; rotation: SharedValue<number>; highlight?: number | null }) {
  const c = size / 2;
  const r = c - 6;
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));
  return (
    <View style={{ width: size, height: size + 18, alignItems: 'center' }}>
      <Animated.View style={[{ width: size, height: size, marginTop: 14 }, style]}>
        <Svg width={size} height={size}>
          <Circle cx={c} cy={c} r={r + 4} fill={colors.gold} />
          {Array.from({ length: N }, (_, i) => {
            const a0 = i * 10;
            const mid = a0 + 5;
            const tx = c + r * 0.84 * Math.sin((mid * Math.PI) / 180);
            const ty = c - r * 0.84 * Math.cos((mid * Math.PI) / 180);
            const lit = highlight === i + 1;
            return (
              <G key={i}>
                <Path d={wedge(c, c, r, a0, a0 + 10)} fill={lit ? colors.gold : FILLS[i % FILLS.length]} stroke={colors.beigeDark} strokeWidth={0.6} />
                <SvgText
                  x={tx}
                  y={ty}
                  fontSize={size * 0.036}
                  fontWeight="700"
                  fill={lit ? colors.white : colors.text}
                  textAnchor="middle"
                  alignmentBaseline="middle"
                  transform={`rotate(${mid} ${tx} ${ty})`}
                >
                  {i + 1}
                </SvgText>
              </G>
            );
          })}
          <Circle cx={c} cy={c} r={size * 0.12} fill={colors.white} stroke={colors.gold} strokeWidth={3} />
          <Path d={`M${c} ${c - size * 0.06} V${c + size * 0.06} M${c - size * 0.04} ${c - size * 0.02} H${c + size * 0.04}`} stroke={colors.gold} strokeWidth={3} strokeLinecap="round" />
        </Svg>
      </Animated.View>
      <View style={styles.pointer} pointerEvents="none">
        <Svg width={28} height={26}>
          <Polygon points="2,0 26,0 14,24" fill={colors.sageDark} />
        </Svg>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  pointer: { position: 'absolute', top: 0 },
});
