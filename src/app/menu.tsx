import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../components/Avatar';
import { useAppState } from '../state/AppState';
import { colors, radius } from '../theme';

const LATER: { label: string; module: number }[] = [
  { label: 'Modifier mon fond d’écran', module: 5 },
  { label: 'Choisir une mélodie', module: 5 },
  { label: 'Activer ou désactiver la musique', module: 5 },
  { label: 'Régler le volume', module: 5 },
  { label: 'Gérer mes données personnelles', module: 5 },
];

/** Menu personnel ouvert en touchant l'avatar. */
export default function Menu() {
  const { profile, points, level, signOut, session } = useAppState();
  if (!profile) return null;
  const pct = Math.round(level.ratio * 100);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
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

        <Item label="Modifier mon avatar et mon prénom" onPress={() => router.push('/profil')} />
        <Item label="Consulter mes statistiques" onPress={() => router.push('/statistiques')} />
        <Item label="Revoir le message d’attention" onPress={() => router.push({ pathname: '/attention', params: { from: 'menu' } })} />
        <Item label="Revoir l’animation d’ouverture" onPress={() => router.push('/intro')} />

        <Item
          label="Se déconnecter"
          onPress={async () => {
            await signOut();
            router.dismissAll();
            router.replace('/');
          }}
        />

        <Text style={styles.section}>Bientôt</Text>
        {LATER.map((l) => (
          <View key={l.label} style={[styles.item, styles.itemDisabled]}>
            <Text style={styles.itemTextDisabled}>{l.label}</Text>
            <Text style={styles.soon}>Module {l.module}</Text>
          </View>
        ))}

        <Text style={styles.section}>À propos</Text>
        <Text style={styles.about}>Connecté avec {session?.user.email}{'\n'}PRAYER BOX par JYV · version 1.0.0{'\n'}« Cherchez premièrement le royaume et la justice de Dieu. » Matthieu 6:33</Text>

        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.close}>
          <Text style={styles.closeText}>Fermer</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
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
  root: { flex: 1, backgroundColor: colors.white },
  content: { padding: 20, paddingBottom: 40 },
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
  itemDisabled: { opacity: 0.55 },
  itemTextDisabled: { fontSize: 16, color: colors.textMuted },
  soon: { fontSize: 12, color: colors.sageDark },
  section: { fontSize: 13, fontWeight: '800', color: colors.gold, marginTop: 22, marginBottom: 4, letterSpacing: 1, textTransform: 'uppercase' },
  about: { fontSize: 14, lineHeight: 21, color: colors.textMuted },
  close: { marginTop: 28, alignSelf: 'center', padding: 12 },
  closeText: { fontSize: 16, color: colors.text, fontWeight: '700' },
});
