import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StarryBackground } from '../components/StarryBackground';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';

const PAGE_W = 140;
const PAGE_H = 190;
const ease = Easing.inOut(Easing.cubic);

/** Animation d'ouverture : étoile, logo, livre qui s'ouvre sur Matthieu 6:33. Montrée à la première ouverture. */
export default function Intro() {
  const { updateFlags } = useAppState();

  const star = useSharedValue(0); // 0 → 1 apparition, 1 → 2 grossissement
  const logo = useSharedValue(0);
  const book = useSharedValue(0);
  const cover = useSharedValue(0); // 0 fermé → 180 ouvert (degrés)
  const sheet1 = useSharedValue(0);
  const sheet2 = useSharedValue(0);
  const light = useSharedValue(0);
  const verse = useSharedValue(0);
  const pulse = useSharedValue(0);

  const finish = () => {
    updateFlags({ introSeen: true });
    router.replace('/attention');
  };

  useEffect(() => {
    star.value = withDelay(300, withSequence(withTiming(1, { duration: 600 }), withTiming(2, { duration: 1300, easing: ease })));
    pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: ease }), -1, true);
    logo.value = withDelay(2000, withTiming(1, { duration: 900, easing: ease }));
    book.value = withDelay(3200, withTiming(1, { duration: 800, easing: ease }));
    cover.value = withDelay(
      4000,
      withSequence(
        withTiming(180, { duration: 1400, easing: ease }),
        withDelay(4000, withTiming(158, { duration: 700, easing: ease })), // le livre se referme légèrement
      ),
    );
    sheet1.value = withDelay(4600, withTiming(180, { duration: 1200, easing: ease }));
    sheet2.value = withDelay(5000, withTiming(180, { duration: 1200, easing: ease }));
    light.value = withDelay(5600, withTiming(1, { duration: 1200 }));
    verse.value = withDelay(6000, withTiming(1, { duration: 1400 }));
    const t = setTimeout(finish, 10800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const starStyle = useAnimatedStyle(() => ({
    opacity: interpolate(star.value, [0, 1, 2], [0, 1, 1]) * interpolate(book.value, [0, 1], [1, 0]),
    transform: [{ scale: interpolate(star.value, [0, 1, 2], [0.1, 0.4, 2.2]) * (1 + pulse.value * 0.05) }],
  }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logo.value,
    transform: [{ translateY: interpolate(logo.value, [0, 1], [12, 0]) }],
  }));
  const bookStyle = useAnimatedStyle(() => ({
    opacity: book.value,
    transform: [
      // Fermé, le livre est centré sur sa couverture ; ouvert, sur ses deux pages.
      { translateX: interpolate(cover.value, [0, 90], [-PAGE_W / 2, 0], 'clamp') },
      { scale: interpolate(book.value, [0, 1], [0.8, 1]) * interpolate(cover.value, [158, 180], [0.97, 1], 'clamp') },
    ],
  }));
  const coverStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 900 }, { rotateY: `${-cover.value}deg` }],
  }));
  const leftPageStyle = useAnimatedStyle(() => ({ opacity: cover.value > 90 ? 1 : 0 }));
  const sheet1Style = useAnimatedStyle(() => ({
    opacity: sheet1.value > 0 && sheet1.value < 180 ? 1 : 0,
    transform: [{ perspective: 900 }, { rotateY: `${-sheet1.value}deg` }],
  }));
  const sheet2Style = useAnimatedStyle(() => ({
    opacity: sheet2.value > 0 && sheet2.value < 180 ? 1 : 0,
    transform: [{ perspective: 900 }, { rotateY: `${-sheet2.value}deg` }],
  }));
  const lightStyle = useAnimatedStyle(() => ({
    opacity: light.value * (0.55 + pulse.value * 0.25),
    transform: [{ scale: 0.9 + light.value * 0.3 }],
  }));
  const verseStyle = useAnimatedStyle(() => ({ opacity: verse.value }));

  return (
    <View style={styles.root}>
      <StarryBackground shooting={false} />
      <SafeAreaView style={styles.safe}>
        <Pressable accessibilityRole="button" onPress={finish} style={styles.skip} hitSlop={12}>
          <Text style={styles.skipText}>Passer</Text>
        </Pressable>

        <Animated.View style={[styles.logo, logoStyle]}>
          <Text style={styles.logoTitle}>PRAYER BOX</Text>
          <Text style={styles.logoBy}>par JYV</Text>
        </Animated.View>

        <View style={styles.stage}>
          <Animated.View style={[styles.star, starStyle]} />
          <Animated.View style={[styles.bookLight, lightStyle]} />
          <Animated.View style={[styles.book, bookStyle]}>
            <Animated.View style={[styles.page, styles.leftPage, leftPageStyle]}>
              <Animated.Text style={[styles.verse, verseStyle]}>
                « Cherchez premièrement le royaume et la justice de Dieu ;
              </Animated.Text>
            </Animated.View>
            <View style={[styles.page, styles.rightPage]}>
              <Animated.Text style={[styles.verse, verseStyle]}>
                et toutes ces choses vous seront données par-dessus. »
              </Animated.Text>
              <Animated.Text style={[styles.ref, verseStyle]}>Matthieu 6:33</Animated.Text>
            </View>
            <Animated.View style={[styles.page, styles.rightPage, styles.sheet, sheet2Style]} />
            <Animated.View style={[styles.page, styles.rightPage, styles.sheet, sheet1Style]} />
            <Animated.View style={[styles.cover, coverStyle]}>
              <View style={styles.coverInner}>
                <Text style={styles.coverCross}>✝</Text>
                <Text style={styles.coverTitle}>SAINTE BIBLE</Text>
              </View>
            </Animated.View>
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  safe: { flex: 1, alignItems: 'center' },
  skip: { alignSelf: 'flex-end', padding: 16 },
  skipText: { color: colors.textMuted, fontSize: 15 },
  logo: { marginTop: 24, alignItems: 'center' },
  logoTitle: { fontSize: 34, fontWeight: '800', letterSpacing: 4, color: colors.gold },
  logoBy: { fontSize: 14, color: colors.textMuted, marginTop: 4, letterSpacing: 2 },
  stage: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  star: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.goldLight,
    shadowColor: colors.gold,
    shadowOpacity: 0.9,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  bookLight: {
    position: 'absolute',
    width: 340,
    height: 260,
    borderRadius: 170,
    backgroundColor: colors.goldLight,
  },
  book: { width: PAGE_W * 2, height: PAGE_H, flexDirection: 'row' },
  page: {
    position: 'absolute',
    top: 0,
    width: PAGE_W,
    height: PAGE_H,
    backgroundColor: '#FFFDF7',
    borderColor: colors.beigeDark,
    borderWidth: 1,
    padding: 14,
    justifyContent: 'center',
  },
  leftPage: { left: 0, borderTopLeftRadius: 6, borderBottomLeftRadius: 6 },
  rightPage: { left: PAGE_W, borderTopRightRadius: 6, borderBottomRightRadius: 6 },
  sheet: { transformOrigin: 'left center', backfaceVisibility: 'hidden' },
  verse: { fontSize: 13, lineHeight: 19, color: colors.text, fontStyle: 'italic', textAlign: 'center' },
  ref: { marginTop: 10, fontSize: 12, color: colors.gold, fontWeight: '700', textAlign: 'center' },
  cover: {
    position: 'absolute',
    left: PAGE_W,
    top: -4,
    width: PAGE_W + 4,
    height: PAGE_H + 8,
    borderRadius: 8,
    backgroundColor: '#5B3A24',
    transformOrigin: 'left center',
    backfaceVisibility: 'hidden',
    padding: 8,
  },
  coverInner: { flex: 1, borderWidth: 1.5, borderColor: colors.gold, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  coverCross: { fontSize: 34, color: colors.gold },
  coverTitle: { marginTop: 8, fontSize: 11, letterSpacing: 2, color: colors.gold, fontWeight: '700' },
});
