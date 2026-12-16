import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

/** Petite corbeille ; `shake` change → elle tremble pendant 3 secondes. */
export function TrashCan({ size = 44, shake = 0 }: { size?: number; shake?: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (shake > 0) t.value = withSequence(withRepeat(withSequence(withTiming(1, { duration: 75 }), withTiming(-1, { duration: 75 })), 20), withTiming(0, { duration: 60 }));
  }, [shake, t]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${t.value * 8}deg` }] }));
  return (
    <Animated.View style={style}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={colors.textMuted} strokeWidth={1.6} strokeLinecap="round">
        <Path d="M4 7h16M9 7V4.5h6V7" />
        <Rect x={6} y={7} width={12} height={13} rx={2} fill={colors.beige} />
        <Path d="M10 11v6M14 11v6" />
      </Svg>
    </Animated.View>
  );
}
