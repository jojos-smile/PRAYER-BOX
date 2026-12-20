import { router } from 'expo-router';
import { useRef } from 'react';
import { Animated, PanResponder, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

/** Menu personnel ouvert en touchant l'avatar. */
export default function Menu() {
  const { profile, points, level, signOut, session, settings, updateSettings } = useAppState();
  if (!profile) return null;
  const pct = Math.round(level.ratio * 100);
  // Le menu est un volet transparent posé sur l'accueil : on le referme avant d'ouvrir une page,
  // pour que la page s'affiche bien par-dessus l'accueil.
  const go = (href: Parameters<typeof router.push>[0]) => {
    router.back();
    router.push(href);
  };

  return (
    <SwipeDownToClose>
      {(onScroll) => (
      <ScrollView contentContainerStyle={styles.content} onScroll={onScroll} scrollEventThrottle={16}>
        <View style={styles.header}>
          <Avatar config={profile.avatar} size={84} />
          <View style={{ marginLeft: 14, flex: 1 }}>
            <Text style={styles.name}>{profile.firstName}</Text>
            <Text style={styles.levelName}>
              Niveau {level.level.number} · {level.level.name}
            </Text>
          </View>
        </View>

        <View style={styles.pointsCard}>
          <Text style={styles.points}>{points} points spirituels</Text>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${pct}%` }]} />
          </View>
          <Text style={styles.next}>
            {level.next ? `${level.next.min - Math.max(points, level.level.min)} points avant le niveau ${level.next.number} (${level.next.name})` : 'Niveau maximum atteint. Gloire à Dieu !'}
          </Text>
        </View>

        <Item label="Modifier mon avatar et mon prénom" onPress={() => go('/profil')} />
        <Item label="Paramètres (fond d’écran, mélodie, volume, durée de prière…)" onPress={() => go('/parametres')} />
        <Item
          label={settings.musicOn ? 'Couper la musique' : 'Activer la musique'}
          onPress={() => updateSettings({ musicOn: !settings.musicOn })}
        />
        <Item label="Mes données personnelles" onPress={() => go('/donnees')} />
        <Item label="Politique de confidentialité" onPress={() => go('/confidentialite')} />
        <Item label="Revoir le message d’attention" onPress={() => go({ pathname: '/attention', params: { from: 'menu' } })} />
        <Item label="Revoir l’animation d’ouverture" onPress={() => go('/intro')} />

        <Item
          label="Se déconnecter"
          onPress={async () => {
            await signOut();
            router.dismissAll();
            router.replace('/');
          }}
        />

        <Item label="Consulter mes statistiques" onPress={() => go('/statistiques')} />

        <Text style={styles.section}>À propos</Text>
        <Text style={styles.about}>Connecté avec {session?.user.email}{'\n'}PRIÈRE BOX par JYV · version 1.1.0{'\n'}« Cherchez premièrement le royaume et la justice de Dieu. » Matthieu 6:33</Text>

      </ScrollView>
      )}
    </SwipeDownToClose>
  );
}

/**
 * Fermeture du menu : glisser la page vers le bas (quand on est tout en haut),
 * ou toucher la petite flèche en haut à droite. Retour à l'accueil.
 */
function SwipeDownToClose({ children }: { children: (onScroll: (e: { nativeEvent: { contentOffset: { y: number } } }) => void) => React.ReactNode }) {
  const { height } = useWindowDimensions();
  const y = useRef(new Animated.Value(0)).current;
  const scrollTop = useRef(0);
  const closing = useRef(false);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(y, { toValue: height, duration: 220, useNativeDriver: true }).start(() => router.back());
  };
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => scrollTop.current <= 0 && g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5,
      onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 120 || g.vy > 1.2) close();
        else Animated.spring(y, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
      },
      onPanResponderTerminate: () => Animated.spring(y, { toValue: 0, useNativeDriver: true }).start(),
    }),
  ).current;
  return (
    <Animated.View style={[styles.sheet, { transform: [{ translateY: y }] }]} {...pan.panHandlers}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <View style={styles.grabber} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer le menu et revenir à l'accueil"
          hitSlop={12}
          onPress={close}
          style={styles.closeArrow}
        >
          <Svg width={18} height={18} viewBox="0 0 24 24">
            <Path d="M5 9 L12 16 L19 9" stroke={colors.text} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>
      </View>
      {children((e) => {
        scrollTop.current = e.nativeEvent.contentOffset.y;
      })}
      </SafeAreaView>
    </Animated.View>
  );
}

function Item({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.item, pressed && { opacity: 0.7 }]}>
      <Text style={styles.itemText}>{label}</Text>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.white, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 16, shadowOffset: { width: 0, height: -4 }, elevation: 12 },
  root: { flex: 1 },
  content: { padding: 20, paddingTop: 4, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  name: { fontSize: 24, fontWeight: '800', color: colors.text },
  levelName: { fontSize: 15, color: colors.sageDark, marginTop: 4, fontWeight: '600' },
  pointsCard: { backgroundColor: colors.beige, borderRadius: radius.lg, padding: 16, marginBottom: 18 },
  points: { fontSize: 18, fontWeight: '800', color: colors.text },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.white, marginVertical: 10, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: colors.gold },
  next: { fontSize: 13, color: colors.textMuted },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.beige },
  itemText: { fontSize: 16, color: colors.text },
  chevron: { fontSize: 22, color: colors.gold },
  section: { fontSize: 13, fontWeight: '800', color: colors.gold, marginTop: 22, marginBottom: 4, letterSpacing: 1, textTransform: 'uppercase' },
  about: { fontSize: 14, lineHeight: 21, color: colors.textMuted },
  topBar: { height: 40, alignItems: 'center', justifyContent: 'center' },
  grabber: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.beigeDark },
  closeArrow: { position: 'absolute', right: 16, top: 4, width: 34, height: 34, borderRadius: 17, backgroundColor: colors.beige, alignItems: 'center', justifyContent: 'center' },
});
