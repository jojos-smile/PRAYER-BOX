import { router } from 'expo-router';
import { AudioPlayer, createAudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CoverStrokes, penPosition } from '../components/CoverStrokes';
import { FireLetters } from '../components/FireLetters';
import { FlamingSword, SWORD_H, SWORD_W } from '../components/FlamingSword';
import { HandwrittenVerse } from '../components/HandwrittenVerse';
import { StarryBackground } from '../components/StarryBackground';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';

const PAGE_W = 140;
const PAGE_H = 190;
const ease = Easing.inOut(Easing.cubic);

const RAYS = 40;
/** Amplitude de la danse du logo, de gauche à droite. */
const DANCE_X = 10;
const DURATION_MS = 17000;
/** L'épée se tient comme un stylo pour dessiner : taille et inclinaison. */
const SWORD_DRAW_SCALE = 0.6;
const SWORD_DRAW_ANGLE = -40;
/** Distance entre le centre de l'épée et sa pointe. */
const SWORD_TIP = SWORD_H * 0.48;
/** Taille de l'épée une fois placée à côté de « BOX ». */
const SWORD_END_SCALE = 0.38;
/** Le logo se décale un peu à gauche pour laisser la place à l'épée. */
const LOGO_SHIFT = 14;
/** Hauteur de la ligne « By brother JYV ». */
const BY_H = 22;

/**
 * Animation d'ouverture (17 s) : la page rebondit 4 s pendant qu'une main métisse écrit
 * « Priez sans cesse » (1 Thessaloniciens 5:17) au stylo plume noir, avec un son d'écriture ;
 * pendant ce temps, des flammes tombent du ciel et apportent une à une les lettres de « PRIÈRE BOX » ;
 * l'écriture se transforme en épée surmontée d'une flamme, dont la pointe dessine la couverture
 * de la Bible ; la Bible se matérialise et l'épée va danser de gauche à droite à côté de « BOX » ;
 * le logo danse, la Bible s'ouvre sur Matthieu 6:33 et 40 rayons de lumière éclairent l'écran.
 * Le bouton « Passer » n'apparaît qu'avec la Bible.
 */
export default function Intro() {
  const { updateFlags } = useAppState();
  const { width, height } = useWindowDimensions();
  const rayLength = Math.hypot(width, height) * 1.1;

  const star = useSharedValue(0); // 0 → 1 apparition, 1 → 2 grossissement
  const logo = useSharedValue(0); // « By brother JYV »
  const swordSway = useSharedValue(0); // -1 à gauche → 1 à droite
  const book = useSharedValue(0);
  const cover = useSharedValue(0); // 0 fermé → 180 ouvert (degrés)
  const sheet1 = useSharedValue(0);
  const sheet2 = useSharedValue(0);
  const light = useSharedValue(0);
  const verse = useSharedValue(0);
  const pulse = useSharedValue(0);
  const bounce = useSharedValue(0);
  const danceX = useSharedValue(0);
  const danceY = useSharedValue(0);
  const rays = useSharedValue(0); // 0 → 40 : nombre de rayons sortis
  const glow = useSharedValue(0);
  const write1 = useSharedValue(0); // écriture de « Priez sans cesse »
  const write2 = useSharedValue(0); // écriture de « 1 Thessaloniciens 5:17 »
  const handOn = useSharedValue(0);
  const morph = useSharedValue(0); // 0 écriture → 1 transformée en épée
  const sword = useSharedValue(0); // apparition de l'épée
  const aim = useSharedValue(0); // 0 dressée au centre → 1 pointe posée pour dessiner
  const draw = useSharedValue(0); // tracé de la couverture
  const swordMove = useSharedValue(0); // 0 sur la Bible → 1 à côté de « BOX »
  const [showSkip, setShowSkip] = useState(false);
  // Positions mesurées pour envoyer l'épée à droite de « BOX ».
  const layout = useRef({ stageY: 0, stageH: 0, logoY: 0, logoH: 0, logoW: 0 });
  const swordDX = useSharedValue(0);
  const swordDY = useSharedValue(0);
  const player = useRef<AudioPlayer | null>(null);

  const finish = () => {
    updateFlags({ introSeen: true });
    router.replace('/attention');
  };

  useEffect(() => {
    const B = 4000; // la page rebondit d'abord pendant 4 secondes
    const bounceOut = Easing.out(Easing.quad);
    const bounceIn = Easing.in(Easing.quad);
    bounce.value = withRepeat(withSequence(withTiming(1, { duration: 250, easing: bounceOut }), withTiming(0, { duration: 250, easing: bounceIn })), B / 500, false);
    pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: ease }), -1, true);
    // Une main écrit « Priez sans cesse » au stylo plume, avec le son de l'écriture.
    const WRITE_AT = 600;
    handOn.value = withSequence(withDelay(WRITE_AT - 300, withTiming(1, { duration: 300 })), withDelay(3100, withTiming(0, { duration: 400 })));
    write1.value = withDelay(WRITE_AT, withTiming(1, { duration: 2200, easing: Easing.linear }));
    write2.value = withDelay(WRITE_AT + 2250, withTiming(1, { duration: 800, easing: Easing.linear }));
    const sound = setTimeout(() => {
      try {
        const p = createAudioPlayer(require('../../assets/sfx/ecriture.m4a'));
        p.volume = 0.7;
        p.play();
        setTimeout(() => p.remove(), 3500);
      } catch {}
    }, WRITE_AT);
    // L'écriture se transforme en épée avec une flamme au-dessus de la pointe.
    const MORPH_AT = B + 400;
    morph.value = withDelay(MORPH_AT, withTiming(1, { duration: 900, easing: ease }));
    sword.value = withDelay(MORPH_AT + 500, withTiming(1, { duration: 700, easing: Easing.out(Easing.back(1.6)) }));
    // Musique entraînante (120 battements par minute) : les danses suivent son rythme, un battement toutes les 500 ms.
    const tune = setTimeout(() => {
      try {
        const p = createAudioPlayer(require('../../assets/sfx/ouverture.m4a'));
        p.volume = 0.6;
        p.play();
        player.current = p;
      } catch {}
    }, MORPH_AT);
    // La pointe de l'épée dessine la couverture, puis la Bible se matérialise.
    aim.value = withDelay(MORPH_AT + 1200, withTiming(1, { duration: 500, easing: ease }));
    draw.value = withDelay(MORPH_AT + 1700, withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.quad) }));
    const BIBLE_AT = MORPH_AT + 4300;
    logo.value = withDelay(B + 2600, withTiming(1, { duration: 900, easing: ease }));
    const skip = setTimeout(() => setShowSkip(true), BIBLE_AT);
    // L'épée rejoint « BOX » et danse de gauche à droite jusqu'à la fin.
    swordMove.value = withDelay(BIBLE_AT + 300, withTiming(1, { duration: 900, easing: ease }));
    swordSway.value = withDelay(
      BIBLE_AT + 1200,
      withSequence(withTiming(1, { duration: 250, easing: ease }), withRepeat(withSequence(withTiming(-1, { duration: 500, easing: ease }), withTiming(1, { duration: 500, easing: ease })), -1, false)),
    );
    danceX.value = withDelay(MORPH_AT + 3000, withRepeat(withSequence(withTiming(1, { duration: 500, easing: ease }), withTiming(-1, { duration: 500, easing: ease })), -1, true));
    danceY.value = withDelay(MORPH_AT + 3000, withRepeat(withSequence(withTiming(1, { duration: 250, easing: ease }), withTiming(-1, { duration: 250, easing: ease })), -1, true));
    book.value = withDelay(BIBLE_AT, withTiming(1, { duration: 800, easing: ease }));
    cover.value = withDelay(BIBLE_AT + 1200, withTiming(180, { duration: 1300, easing: ease }));
    sheet1.value = withDelay(BIBLE_AT + 1700, withTiming(180, { duration: 1100, easing: ease }));
    sheet2.value = withDelay(BIBLE_AT + 2000, withTiming(180, { duration: 1100, easing: ease }));
    light.value = withDelay(BIBLE_AT + 2500, withTiming(1, { duration: 1000 }));
    verse.value = withDelay(BIBLE_AT + 2600, withTiming(1, { duration: 1200 }));
    // 40 rayons de lumière, un par un, puis tout l'écran s'illumine.
    rays.value = withDelay(BIBLE_AT + 2800, withTiming(RAYS, { duration: 3200, easing: Easing.linear }));
    glow.value = withDelay(BIBLE_AT + 5900, withSequence(withTiming(1, { duration: 1000 }), withTiming(0.6, { duration: 800 })));
    const t = setTimeout(finish, DURATION_MS);
    return () => {
      clearTimeout(t);
      clearTimeout(sound);
      clearTimeout(skip);
      clearTimeout(tune);
      player.current?.remove();
      player.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const computeSwordTarget = () => {
    const l = layout.current;
    if (!l.stageH || !l.logoY) return;
    // Décalage depuis le centre de la scène : juste à droite du mot, à la hauteur des lettres.
    swordDX.value = l.logoW / 2 - LOGO_SHIFT + 24;
    swordDY.value = l.logoY + (l.logoH - BY_H) / 2 - (l.stageY + l.stageH / 2);
  };

  // L'écriture se resserre en une ligne verticale lumineuse, puis laisse place à l'épée.
  const messageStyle = useAnimatedStyle(() => ({
    opacity: interpolate(morph.value, [0, 0.6, 1], [1, 0.8, 0]),
    transform: [{ scaleX: interpolate(morph.value, [0, 1], [1, 0.03]) }, { scaleY: interpolate(morph.value, [0, 1], [1, 2.2]) }],
  }));
  const morphGlowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(morph.value, [0, 0.5, 0.8, 1], [0, 0.9, 0.9, 0]),
    transform: [{ scaleY: interpolate(morph.value, [0, 1], [0.2, 1]) }],
  }));
  const swordStyle = useAnimatedStyle(() => {
    const mix = (from: number, to: number, k: number) => from + (to - from) * k;
    const rad = (SWORD_DRAW_ANGLE * Math.PI) / 180;
    const pen = penPosition(draw.value);
    const go = swordMove.value;
    // Position qui pose la pointe de l'épée sur le trait en cours.
    const drawX = pen.x - Math.sin(rad) * SWORD_TIP * SWORD_DRAW_SCALE;
    const drawY = pen.y + Math.cos(rad) * SWORD_TIP * SWORD_DRAW_SCALE;
    return {
      opacity: sword.value,
      transform: [
        { translateX: mix(drawX * aim.value, swordDX.value + danceX.value * DANCE_X + swordSway.value * 6, go) },
        { translateY: mix(drawY * aim.value, swordDY.value, go) },
        { scale: interpolate(sword.value, [0, 1], [0.2, 1]) * mix(mix(1, SWORD_DRAW_SCALE, aim.value), SWORD_END_SCALE, go) },
        { rotate: `${mix(SWORD_DRAW_ANGLE * aim.value, swordSway.value * 20, go)}deg` },
      ],
    };
  });
  const pageStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -bounce.value * 34 }] }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value * 0.55 }));
  const starStyle = useAnimatedStyle(() => ({
    opacity: 0,
    transform: [{ scale: interpolate(star.value, [0, 1, 2], [0.1, 0.4, 2.2]) * (1 + pulse.value * 0.05) }],
  }));
  const logoStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: danceX.value * DANCE_X - LOGO_SHIFT * swordMove.value },
      { translateY: danceY.value * 10 },
      { rotate: `${danceX.value * 4}deg` },
    ],
  }));
  const byStyle = useAnimatedStyle(() => ({ opacity: logo.value }));
  const bookStyle = useAnimatedStyle(() => ({
    opacity: book.value,
    transform: [
      // Fermé, le livre est centré sur sa couverture ; ouvert, sur ses deux pages.
      { translateX: interpolate(cover.value, [0, 90], [-PAGE_W / 2, 0], 'clamp') },
      { scale: interpolate(cover.value, [158, 180], [0.97, 1], 'clamp') },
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
      <View pointerEvents="none" style={styles.raysOrigin}>
        {Array.from({ length: RAYS }, (_, i) => (
          <Ray key={i} index={i} progress={rays} length={rayLength} />
        ))}
      </View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.glow, glowStyle]} />
      <Animated.View style={[styles.safeWrap, pageStyle]}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.skipSlot}>
          {showSkip && (
            <Pressable accessibilityRole="button" onPress={finish} style={styles.skip} hitSlop={12}>
              <Text style={styles.skipText}>Passer</Text>
            </Pressable>
          )}
        </View>


        <View
          style={styles.stage}
          onLayout={(e) => {
            const { y, height: sh } = e.nativeEvent.layout;
            layout.current = { ...layout.current, stageY: y, stageH: sh };
            computeSwordTarget();
          }}
        >
          <Animated.View style={[styles.star, starStyle]} />
          <Animated.View pointerEvents="none" style={[styles.message, messageStyle]}>
            <HandwrittenVerse p1={write1} p2={write2} hand={handOn} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={[styles.morphGlow, morphGlowStyle]} />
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
                {/* croix dessinée (le caractère ✝ s'affichait sur fond violet sur iPhone) */}
                <View style={styles.crossV} />
                <View style={styles.crossH} />
                <Text style={styles.coverTitle}>SAINTE BIBLE</Text>
              </View>
            </Animated.View>
          </Animated.View>
          <CoverStrokes progress={draw} fade={book} />
          {/* L'épée est centrée sur la scène, au premier plan */}
          <Animated.View pointerEvents="none" style={[styles.sword, swordStyle]}>
            <FlamingSword fire="tip" />
          </Animated.View>
        </View>
        <Animated.View
          style={[styles.logo, logoStyle]}
          onLayout={(e) => {
            layout.current = { ...layout.current, logoY: e.nativeEvent.layout.y, logoH: e.nativeEvent.layout.height, logoW: e.nativeEvent.layout.width };
            computeSwordTarget();
          }}
        >
          <FireLetters text="PRIÈRE BOX" startAt={600} step={300} fall={height} />
          <Animated.Text style={[styles.logoBy, byStyle]}>By brother JYV</Animated.Text>
        </Animated.View>
      </SafeAreaView>
      </Animated.View>
    </View>
  );
}

/** Un rayon de lumière qui sort du livre ; il apparaît quand `progress` dépasse son numéro. */
function Ray({ index, progress, length }: { index: number; progress: SharedValue<number>; length: number }) {
  // Ordre de sortie dispersé autour du cercle pour un effet plus vivant.
  const angle = ((index * 137.5) % 360);
  const style = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, progress.value - index));
    return {
      opacity: p * 0.6,
      transform: [{ rotate: `${angle}deg` }, { translateY: (-length * p) / 2 }, { scaleY: p }],
    };
  });
  return <Animated.View style={[styles.ray, { height: length, top: -length / 2, width: index % 3 === 0 ? 10 : 5, left: index % 3 === 0 ? -5 : -2.5 }, style]} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  safeWrap: { flex: 1 },
  safe: { flex: 1, alignItems: 'center' },
  raysOrigin: { position: 'absolute', left: '50%', top: '47%', width: 0, height: 0 },
  ray: { position: 'absolute', backgroundColor: '#F2CF5B', borderRadius: 6 },
  glow: { backgroundColor: '#FFF3C4' },
  skipSlot: { alignSelf: 'stretch', alignItems: 'flex-end', height: 52 },
  skip: { padding: 16 },
  message: { position: 'absolute', alignItems: 'center', paddingHorizontal: 20 },
  morphGlow: { position: 'absolute', width: 6, height: 200, borderRadius: 3, backgroundColor: colors.gold, shadowColor: colors.gold, shadowOpacity: 1, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
  sword: { position: 'absolute', width: SWORD_W, height: SWORD_H },
  crossV: { position: 'absolute', width: 8, height: 54, borderRadius: 2, backgroundColor: colors.gold, top: 40 },
  crossH: { position: 'absolute', width: 38, height: 8, borderRadius: 2, backgroundColor: colors.gold, top: 54 },
  skipText: { color: colors.textMuted, fontSize: 15 },
  logo: { marginBottom: 48, alignItems: 'center' },
  logoBy: { fontSize: 14, lineHeight: BY_H - 4, color: colors.textMuted, marginTop: 4, letterSpacing: 2 },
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
  coverTitle: { marginTop: 90, fontSize: 11, letterSpacing: 2, color: colors.gold, fontWeight: '700' },
});
