import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { arrowTarget, REVEAL_MS, RoomMember, RoomState, seatAngle } from '../domain/room';
import { colors } from '../theme';
import { Avatar } from './Avatar';
import { Bowl } from './Bowl';

interface Props {
  room: RoomState;
  size: number;
  /** Heure du serveur moins heure du téléphone, en millisecondes. */
  offset: number;
  /** La fléchette s'est arrêtée (ou le bol s'est avancé) : on peut montrer qui prie. */
  revealed: boolean;
  pulse: number;
  onMember: (m: RoomMember) => void;
}

/** Les membres du salon en cercle autour du bol, avec la fléchette au centre. */
export function RoomStage({ room, size, offset, revealed, pulse, onMember }: Props) {
  const common = room.mode === 'commun';
  const avatar = 52;
  const seatW = 78;
  const seatH = common ? 82 : 106;
  const height = common ? size * 0.84 : size;
  const rx = (size - seatW) / 2;
  const ry = (height - seatH) / 2;
  const n = room.members.length;
  const chosen = room.members.findIndex((m) => m.id === room.prayer_id);
  const center = size / 2;
  const middle = height / 2;
  const showArrow = common && !!room.current && chosen >= 0;

  return (
    <View style={{ width: size, height }}>
      <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
        {common && (
          <View style={{ opacity: showArrow ? 0.25 : 1 }}>
            <Bowl count={room.remaining} label="SUJETS DU SALON" width={size * 0.44} pulse={pulse} shaking={!!room.current && chosen < 0} variant={room.container} color={room.color} />
          </View>
        )}
        {!common && !room.current && (
          <Text style={styles.centerText}>
            {room.remaining} sujet{room.remaining > 1 ? 's' : ''}
            {'\n'}
            {room.phase === 'preparation' ? 'dans les bols' : 'à prier'}
          </Text>
        )}
        {!common && room.current && chosen >= 0 && (
          <FrontBowl key={room.current.id} room={room} size={size} from={{ x: rx * Math.sin(rad(seatAngle(chosen, n))), y: -ry * Math.cos(rad(seatAngle(chosen, n))) }} />
        )}
      </View>
      {showArrow && <Arrow key={room.spun_at} size={size * 0.5} center={{ x: center, y: middle }} index={chosen} count={n} since={room.spun_at} offset={offset} />}

      {room.members.map((m, i) => {
        const a = rad(seatAngle(i, n));
        const lit = (revealed && m.id === room.prayer_id) || m.id === room.closer_id;
        return (
          <Animated.View key={m.id} entering={ZoomIn} style={[styles.seat, { width: seatW, height: seatH, left: center + rx * Math.sin(a) - seatW / 2, top: middle - ry * Math.cos(a) - seatH / 2 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${m.name}${m.id === room.host_id ? ', hôte' : ''}${m.ready ? ', prêt' : ''}${m.present ? '' : ', absent'}`} onPress={() => onMember(m)} style={{ alignItems: 'center' }}>
              <View style={[styles.avatar, { width: avatar, height: avatar }, m.id === room.host_id && styles.host, lit && styles.lit, !m.present && { opacity: 0.4 }]}>
                <Avatar config={m.avatar} size={avatar - 8} />
              </View>
              {m.id === room.host_id && <Text style={styles.badge}>👑</Text>}
              {!common && m.ready && room.phase === 'preparation' && <Text style={[styles.badge, { left: undefined, right: 6 }]}>✅</Text>}
              <Text numberOfLines={1} style={[styles.name, lit && { color: colors.gold }]}>
                {m.name}
              </Text>
              {!common && (
                <View style={styles.miniBowl}>
                  <Bowl count={m.subjects} label="" width={34} variant={room.container} color={room.color} />
                  <Text style={styles.miniCount}>{m.subjects}</Text>
                </View>
              )}
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Fléchette : tourne puis s'arrête sur la personne désignée, au même moment sur tous les téléphones. */
function Arrow({ size, center, index, count, since, offset }: { size: number; center: { x: number; y: number }; index: number; count: number; since: string | null; offset: number }) {
  const r = useSharedValue(0);
  const target = arrowTarget(index, count);
  useEffect(() => {
    const left = since ? REVEAL_MS - 300 - (Date.now() + offset - Date.parse(since)) : 0;
    r.value = left > 200 ? withTiming(target, { duration: Math.min(left, REVEAL_MS), easing: Easing.out(Easing.cubic) }) : target;
    // L'heure du serveur ne sert qu'au départ de l'animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, since, r]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: center.x - size / 2, top: center.y - size / 2, width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path d="M50 4 L62 30 L54 27 V84 L60 94 L50 89 L40 94 L46 84 V27 L38 30 Z" fill={colors.gold} stroke={colors.white} strokeWidth={1.5} strokeLinejoin="round" />
        <Circle cx={50} cy={50} r={6} fill={colors.white} stroke={colors.gold} strokeWidth={3} />
      </Svg>
    </Animated.View>
  );
}

/** Le bol choisi quitte sa place et vient au premier plan. */
function FrontBowl({ room, size, from }: { room: RoomState; size: number; from: { x: number; y: number } }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.cubic) });
  }, [t]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: from.x * (1 - t.value) }, { translateY: from.y * (1 - t.value) }, { scale: 0.2 + 0.8 * t.value }],
  }));
  const count = room.members.find((m) => m.id === room.prayer_id)?.subjects ?? 1;
  return (
    <Animated.View entering={FadeIn} style={style}>
      <Bowl count={count} label={(room.current?.author_name ?? '').toUpperCase()} width={size * 0.42} variant={room.container} color={room.color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  centerText: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: colors.textMuted, textAlign: 'center' },
  seat: { position: 'absolute', alignItems: 'center' },
  avatar: { borderRadius: 26, backgroundColor: colors.beige, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.beigeDark },
  host: { borderColor: colors.sage },
  lit: { borderColor: colors.gold, borderWidth: 4 },
  badge: { position: 'absolute', top: -6, left: 6, fontSize: 15 },
  miniBowl: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.beige, borderRadius: 10, paddingHorizontal: 5, paddingVertical: 2, marginTop: 2 },
  miniCount: { fontSize: 12, fontWeight: '800', color: colors.text, marginLeft: 3 },
  name: { fontSize: 12, fontWeight: '700', color: colors.text, marginTop: 2, maxWidth: 78 },
});
