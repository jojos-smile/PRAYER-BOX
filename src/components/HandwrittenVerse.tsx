import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { HAND_SIZE, PEN_TIP, WritingHand } from './WritingHand';

const SCRIPT = Platform.select({ ios: 'Snell Roundhand', android: 'cursive', default: 'cursive' });
const LINE1 = '« Priez sans cesse »';
const LINE2 = '1 Thessaloniciens 5:17';

/**
 * « Priez sans cesse » écrit à l'encre noire, lettre après lettre, par une main
 * qui tient un stylo plume. `p1` et `p2` (0 → 1) font avancer l'écriture des deux lignes ;
 * `hand` (0 → 1) fait apparaître ou disparaître la main.
 */
export function HandwrittenVerse({ p1, p2, hand }: { p1: SharedValue<number>; p2: SharedValue<number>; hand: SharedValue<number> }) {
  const [m, setM] = useState({ w1: 0, h1: 0, w2: 0, h2: 0 });
  const cw = Math.max(m.w1, m.w2);

  const reveal1 = useAnimatedStyle(() => ({ width: m.w1 * p1.value }));
  const reveal2 = useAnimatedStyle(() => ({ width: m.w2 * p2.value }));
  const handStyle = useAnimatedStyle(() => {
    const onLine2 = p1.value >= 1;
    const x = onLine2 ? (cw - m.w2) / 2 + m.w2 * p2.value : (cw - m.w1) / 2 + m.w1 * p1.value;
    const y = onLine2 ? m.h1 + m.h2 * 0.78 : m.h1 * 0.78;
    // petit mouvement d'écriture (haut / bas) pendant que la plume avance
    const wiggle = Math.sin((onLine2 ? p2.value : p1.value) * 60) * 3;
    return { opacity: hand.value, transform: [{ translateX: x - PEN_TIP.x }, { translateY: y - PEN_TIP.y + wiggle }] };
  });

  return (
    <View style={{ width: cw || undefined, alignItems: 'center' }}>
      {/* mesure invisible des deux lignes */}
      <View style={styles.measure} pointerEvents="none">
        <Text style={styles.line1} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setM((s) => ({ ...s, w1: width, h1: height })); }}>{LINE1}</Text>
        <Text style={styles.line2} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setM((s) => ({ ...s, w2: width, h2: height })); }}>{LINE2}</Text>
      </View>
      {/* chaque ligne garde sa place finale ; seule la partie déjà écrite est visible (de gauche à droite) */}
      <View style={{ width: m.w1, height: m.h1 }}>
        <Animated.View style={[styles.clip, { height: m.h1 }, reveal1]}>
          <Text style={[styles.line1, styles.abs, { width: m.w1 + 4 }]}>{LINE1}</Text>
        </Animated.View>
      </View>
      <View style={{ width: m.w2, height: m.h2 }}>
        <Animated.View style={[styles.clip, { height: m.h2 }, reveal2]}>
          <Text style={[styles.line2, styles.abs, { width: m.w2 + 4 }]}>{LINE2}</Text>
        </Animated.View>
      </View>
      <Animated.View pointerEvents="none" style={[styles.hand, handStyle]}>
        <WritingHand />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  measure: { position: 'absolute', opacity: 0, alignItems: 'flex-start', width: 2000, left: 0, top: 0 },
  clip: { overflow: 'hidden' },
  abs: { position: 'absolute', left: 0, top: 0, marginTop: 0 },
  line1: { fontFamily: SCRIPT, fontSize: 34, color: '#141414', paddingHorizontal: 2 },
  line2: { fontFamily: SCRIPT, fontSize: 20, color: '#141414', paddingHorizontal: 2 },
  hand: { position: 'absolute', left: 0, top: 0, width: HAND_SIZE, height: HAND_SIZE },
});
