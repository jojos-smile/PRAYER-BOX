import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { colors } from '../theme';

/**
 * Texte centré dont certains mots dansent. Les mots sont posés un à un, car un mot
 * à l'intérieur d'un texte ne peut pas être animé ; le lecteur d'écran lit `label` en entier.
 */
export function DancingText({ label, paragraphs, dances }: { label: string; paragraphs: string[]; dances: (word: string, paragraph: number) => boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.linear }), -1, false);
  }, [t]);
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={label}>
      {paragraphs.map((p, k) => (
        <View key={k} style={[styles.paragraph, k > 1 && { marginTop: 16 }]}>
          {p.split(' ').map((w, i) =>
            dances(w, k) ? (
              <DancingWord key={i} t={t} index={i} word={w} />
            ) : (
              <Text key={i} style={styles.word}>
                {w}
              </Text>
            ),
          )}
        </View>
      ))}
    </View>
  );
}

function DancingWord({ t, index, word }: { t: SharedValue<number>; index: number; word: string }) {
  const style = useAnimatedStyle(() => {
    const a = (t.value + index * 0.18) * Math.PI * 2;
    return { transform: [{ translateX: Math.sin(a) * 2.5 }, { translateY: -Math.abs(Math.sin(a)) * 7 }, { rotate: `${Math.sin(a) * 7}deg` }] };
  });
  return <Animated.Text style={[styles.word, styles.dancing, style]}>{word}</Animated.Text>;
}

const styles = StyleSheet.create({
  paragraph: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  word: { fontSize: 17, lineHeight: 26, color: colors.text, marginHorizontal: 2.4 },
  dancing: { fontWeight: '800', color: '#8A6A10' },
});
