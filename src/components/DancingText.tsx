import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { colors } from '../theme';

/** Façon dont un mot bouge : `vague` ondule doucement lettre par lettre, `danse` rebondit. */
export type WordMotion = 'vague' | 'danse' | null;

/**
 * Texte centré dont certains mots bougent. Les mots sont posés un à un, car un mot
 * à l'intérieur d'un texte ne peut pas être animé ; le lecteur d'écran lit `label` en entier.
 */
export function DancingText({ label, paragraphs, motion }: { label: string; paragraphs: string[]; motion: (word: string, paragraph: number) => WordMotion }) {
  const t = useSharedValue(0);
  const wave = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.linear }), -1, false);
    wave.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.linear }), -1, false);
  }, [t, wave]);
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={label}>
      {paragraphs.map((p, k) => (
        <View key={k} style={[styles.paragraph, k > 1 && { marginTop: 16 }]}>
          {p.split(' ').map((w, i, words) => {
            const m = motion(w, k);
            if (m === 'danse') return <DancingWord key={i} t={t} index={i} word={w} />;
            // Rang de la première lettre dans la phrase : la vague passe d'un mot à l'autre sans coupure.
            if (m === 'vague') return <WavingWord key={i} t={wave} start={words.slice(0, i).join(' ').length} word={w} />;
            return (
              <Text key={i} style={styles.word}>
                {w}
              </Text>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function WavingWord({ t, start, word }: { t: SharedValue<number>; start: number; word: string }) {
  return (
    <View style={styles.letters}>
      {[...word].map((c, i) => (
        <WavingLetter key={i} t={t} index={start + i} letter={c} />
      ))}
    </View>
  );
}

function WavingLetter({ t, index, letter }: { t: SharedValue<number>; index: number; letter: string }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: Math.sin((t.value - index / 14) * Math.PI * 2) * 3 }] }));
  return <Animated.Text style={[styles.word, styles.dancing, styles.letter, style]}>{letter}</Animated.Text>;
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
  letters: { flexDirection: 'row', marginHorizontal: 2.4 },
  letter: { marginHorizontal: 0 },
  dancing: { fontWeight: '800', color: '#8A6A10' },
});
