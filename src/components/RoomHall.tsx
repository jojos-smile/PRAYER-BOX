import { memo, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeOut, SharedValue, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, ZoomIn, ZoomOut,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { arrowTarget, REVEAL_MS, ROOM_MAX_MEMBERS, RoomMember, RoomMessage, RoomState, seatAngle } from '../domain/room';
import { colors } from '../theme';
import { Avatar } from './Avatar';
import { Bowl } from './Bowl';
import { HAT_WIDTH, HostHat } from './HostHat';

const SEATS = Array.from({ length: ROOM_MAX_MEMBERS }, (_, i) => i);
const CUSHIONS = ['#C9A227', '#E3A3B8', '#97BFE4', '#8BAF6A', '#B9A2DE', '#E58A33', '#4DB5AC'];
const SEAT_W = 76;
const SEAT_H = 96;
const AVATAR = 46;
const BUBBLE_MS = 5000;

const rad = (deg: number) => (deg * Math.PI) / 180;

interface Props {
  room: RoomState;
  me: string;
  width: number;
  /** Heure du serveur moins heure du téléphone, en millisecondes. */
  offset: number;
  /** La fléchette s'est arrêtée (ou le bol s'est avancé) : on peut montrer qui prie. */
  revealed: boolean;
  pulse: number;
  onMember: (m: RoomMember) => void;
  /** Appui sur une chaise vide, tant qu'on peut encore inviter. */
  onEmpty?: () => void;
}

/** La grande salle : 7 chaises en cercle autour du bol. Chacun apparaît sur sa chaise en se connectant. */
export function RoomHall({ room, me, width, offset, revealed, pulse, onMember, onEmpty }: Props) {
  const height = width * 1.16;
  const common = room.mode === 'commun';
  const rx = (width - SEAT_W) / 2 - 6;
  const ry = (height - SEAT_H) / 2 - 22;
  const cx = width / 2;
  const cy = height / 2 + 14;
  const at = (seat: number) => {
    const a = rad(seatAngle(seat, ROOM_MAX_MEMBERS));
    return { x: rx * Math.sin(a), y: -ry * Math.cos(a) };
  };
  const chosen = room.members.find((m) => m.id === room.prayer_id);
  const showArrow = common && !!room.current && !!chosen;
  const bowlW = width * 0.4;
  const last = room.messages[room.messages.length - 1];

  return (
    <View style={[styles.hall, { width, height }]}>
      <HallBackground width={width} height={height} />
      <LightBeams width={width} height={height} />
      <Dust width={width} height={height} />

      <View pointerEvents="none" style={[styles.center, { left: cx - bowlW / 2, top: cy - bowlW * 0.34, width: bowlW, height: bowlW * 0.68 }]}>
        {common && (
          <View style={{ opacity: showArrow ? 0.3 : 1 }}>
            <Bowl count={room.remaining} label="SUJETS DU SALON" width={bowlW} pulse={pulse} shaking={!!room.current && !chosen} variant={room.container} color={room.color} />
          </View>
        )}
        {!common && !room.current && (
          <Text style={styles.centerText}>
            {room.remaining} sujet{room.remaining > 1 ? 's' : ''}
            {'\n'}
            {room.phase === 'preparation' ? 'dans les bols' : 'à prier'}
          </Text>
        )}
        {!common && room.current && chosen && <FrontBowl key={room.current.id} room={room} width={bowlW} count={chosen.subjects} from={at(chosen.seat)} />}
      </View>

      {SEATS.map((seat) => {
        const p = at(seat);
        const m = room.members.find((x) => x.seat === seat);
        return (
          <View key={seat} style={[styles.seat, { left: cx + p.x - SEAT_W / 2, top: cy + p.y - SEAT_H / 2 }]}>
            <Chair color={CUSHIONS[seat]} empty={!m} />
            {m ? (
              <Sitter
                key={m.id}
                member={m}
                self={m.id === me}
                host={m.id === room.host_id}
                lit={(revealed && m.id === room.prayer_id) || m.id === room.closer_id}
                bowl={common ? null : room}
                showReady={!common && room.phase === 'preparation'}
                message={last?.user_id === m.id ? last : undefined}
                onPress={() => onMember(m)}
              />
            ) : (
              onEmpty && (
                <Pressable accessibilityRole="button" accessibilityLabel={`Chaise libre ${seat + 1} : inviter quelqu’un`} onPress={onEmpty} style={styles.empty}>
                  <Text style={styles.emptyPlus}>+</Text>
                </Pressable>
              )
            )}
          </View>
        );
      })}

      {showArrow && <Arrow key={room.spun_at} size={width * 0.46} x={cx} y={cy} seat={chosen.seat} since={room.spun_at} offset={offset} />}
    </View>
  );
}

/** Murs, vitraux, parquet et tapis. Dessinés une seule fois. */
const HallBackground = memo(function HallBackground({ width, height }: { width: number; height: number }) {
  const horizon = 116;
  return (
    <Svg width={width} height={height} viewBox="0 0 360 418" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="mur" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F3E4C4" />
          <Stop offset="1" stopColor="#FBF4E4" />
        </LinearGradient>
        <LinearGradient id="sol" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#D9B88C" />
          <Stop offset="1" stopColor="#EBD3AE" />
        </LinearGradient>
        <LinearGradient id="ciel" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#BFE0F5" />
          <Stop offset="1" stopColor="#FFF3C4" />
        </LinearGradient>
        <ClipPath id="parquet">
          <Rect x={0} y={horizon} width={360} height={302} />
        </ClipPath>
      </Defs>
      <Rect width={360} height={horizon} fill="url(#mur)" />
      {[52, 308].map((x) => (
        <G key={x}>
          <Path d={`M${x - 24} 96 V40 A24 24 0 0 1 ${x + 24} 40 V96 Z`} fill="url(#ciel)" stroke="#B08D57" strokeWidth={3} />
          <Path d={`M${x} 16 V96 M${x - 24} 56 H${x + 24}`} stroke="#B08D57" strokeWidth={2} />
          <Path d={`M${x - 22} 40 A22 22 0 0 1 ${x} 18 V54 H${x - 22} Z`} fill="#E3A3B8" opacity={0.45} />
          <Path d={`M${x} 58 H${x + 22} V94 H${x} Z`} fill="#8BAF6A" opacity={0.35} />
        </G>
      ))}
      {/* colonnes */}
      {[104, 256].map((x) => (
        <G key={x}>
          <Rect x={x - 6} y={14} width={12} height={102} fill="#FFFDF7" stroke="#DCC79B" />
          <Rect x={x - 10} y={8} width={20} height={8} rx={2} fill="#E8D5AC" />
          <Rect x={x - 10} y={108} width={20} height={8} rx={2} fill="#E8D5AC" />
        </G>
      ))}
      <Rect y={horizon} width={360} height={302} fill="url(#sol)" />
      <G clipPath="url(#parquet)" stroke="#C49F70" strokeWidth={1} opacity={0.55}>
        {Array.from({ length: 15 }, (_, i) => (
          <Path key={i} d={`M${180 + (i - 7) * 26} ${horizon} L${180 + (i - 7) * 62} 418`} />
        ))}
        {[132, 156, 190, 236, 296, 366].map((y) => (
          <Path key={y} d={`M0 ${y} H360`} />
        ))}
      </G>
      <Rect y={horizon - 5} width={360} height={6} fill="#B08D57" />
      <Ellipse cx={180} cy={228} rx={112} ry={92} fill="#8E3B46" opacity={0.88} />
      <Ellipse cx={180} cy={228} rx={103} ry={84} fill="none" stroke="#E9C46A" strokeWidth={2.5} />
      <Ellipse cx={180} cy={228} rx={94} ry={76} fill="#FBF1DC" />
    </Svg>
  );
});

/** Lumière qui respire doucement depuis les vitraux. */
function LightBeams({ width, height }: { width: number; height: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [t]);
  const style = useAnimatedStyle(() => ({ opacity: 0.18 + t.value * 0.3 }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width={width} height={height} viewBox="0 0 360 418" preserveAspectRatio="none">
        <Path d="M30 40 L76 40 L210 400 L90 400 Z" fill="#FFF3B0" />
        <Path d="M284 40 L330 40 L270 400 L150 400 Z" fill="#FFF3B0" />
      </Svg>
    </Animated.View>
  );
}

function Dust({ width, height }: { width: number; height: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.linear }), -1, false);
  }, [t]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: 9 }, (_, i) => (
        <Speck key={i} t={t} index={i} width={width} height={height} />
      ))}
    </View>
  );
}

function Speck({ t, index, width, height }: { t: SharedValue<number>; index: number; width: number; height: number }) {
  const style = useAnimatedStyle(() => {
    const p = (t.value + index / 9) % 1;
    return { opacity: Math.sin(p * Math.PI) * 0.9, transform: [{ translateY: -p * height * 0.6 }, { translateX: Math.sin(p * 6 + index) * 12 }] };
  });
  return <Animated.View style={[styles.speck, { left: ((index * 0.37 + 0.08) % 1) * width, top: height * 0.92 }, style]} />;
}

const Chair = memo(function Chair({ color, empty }: { color: string; empty: boolean }) {
  return (
    <Svg width={SEAT_W} height={SEAT_H} viewBox="0 0 76 96" style={[StyleSheet.absoluteFill, empty && { opacity: 0.75 }]}>
      <Ellipse cx={38} cy={82} rx={27} ry={4} fill="#000000" opacity={0.15} />
      <Path d="M16 58 V82 M60 58 V82" stroke="#7A5230" strokeWidth={5} strokeLinecap="round" />
      <Path d="M14 64 V22 C14 6 62 6 62 22 V64 Z" fill="#9A6F43" stroke="#7A5230" strokeWidth={2} />
      <Path d="M20 60 V25 C20 13 56 13 56 25 V60 Z" fill={color} />
      <Rect x={10} y={57} width={56} height={13} rx={6} fill={color} stroke="#7A5230" strokeWidth={2} />
    </Svg>
  );
});

function Sitter({ member: m, self, host, lit, bowl, showReady, message, onPress }: {
  member: RoomMember;
  self: boolean;
  host: boolean;
  lit: boolean;
  /** Salon « un bol par personne » : affiche son petit bol. */
  bowl: RoomState | null;
  showReady: boolean;
  message?: RoomMessage;
  onPress: () => void;
}) {
  const drop = useSharedValue(0);
  const halo = useSharedValue(0);
  const idle = useSharedValue(0);
  const hop = useSharedValue(0);
  useEffect(() => {
    // Arrivée : la personne tombe sur sa chaise dans un halo de lumière, puis respire doucement.
    drop.value = withSpring(1, { damping: 9, stiffness: 110 });
    halo.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) });
    idle.value = withDelay(m.seat * 230, withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [drop, halo, idle, m.seat]);
  const jump = () => {
    hop.value = withSequence(withTiming(1, { duration: 180 }), withSpring(0, { damping: 6 }));
  };
  // La personne désignée saute de joie.
  useEffect(() => {
    if (lit) hop.value = withSequence(withTiming(1, { duration: 180 }), withSpring(0, { damping: 6 }));
  }, [lit, hop]);

  const body = useAnimatedStyle(() => ({
    opacity: Math.min(1, drop.value * 3),
    transform: [{ translateY: (1 - drop.value) * -70 - idle.value * 2.5 - hop.value * 20 }, { rotate: `${(idle.value - 0.5) * 5}deg` }],
  }));
  const ring = useAnimatedStyle(() => ({ opacity: 0.8 * (1 - halo.value), transform: [{ scale: 0.5 + halo.value * 1.6 }] }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${m.name}${host ? ', hôte' : ''}${m.ready ? ', prêt' : ''}${m.present ? '' : ', absent'}`}
      onPress={() => {
        jump();
        if (!self) onPress();
      }}
      style={styles.sitter}
    >
      <Animated.View pointerEvents="none" style={[styles.halo, ring]} />
      <Animated.View style={body}>
        <View style={[styles.avatar, lit && styles.lit, !m.present && { opacity: 0.45 }]}>
          <Avatar config={m.avatar} size={AVATAR - 6} />
        </View>
        {host && <HostHat style={styles.hat} />}
        {showReady && m.ready && <Text style={styles.check}>✅</Text>}
      </Animated.View>
      <View style={[styles.namePill, lit && { backgroundColor: colors.gold }]}>
        {bowl && (
          <>
            <Bowl count={m.subjects} label="" width={18} variant={bowl.container} color={bowl.color} />
            <Text style={[styles.count, lit && { color: colors.white }]}>{m.subjects}</Text>
          </>
        )}
        <Text numberOfLines={1} style={[styles.name, lit && { color: colors.white }]}>
          {m.name}
        </Text>
      </View>
      {message && <Bubble key={message.id} text={message.text} />}
    </Pressable>
  );
}

/** Le dernier message apparaît quelques secondes au-dessus de son auteur. */
function Bubble({ text }: { text: string }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setOn(false), BUBBLE_MS);
    return () => clearTimeout(t);
  }, []);
  if (!on) return null;
  return (
    <Animated.View pointerEvents="none" entering={ZoomIn.springify()} exiting={FadeOut} style={styles.bubble}>
      <Text numberOfLines={2} style={styles.bubbleText}>
        {text}
      </Text>
    </Animated.View>
  );
}

/** Fléchette : tourne puis s'arrête sur la personne désignée, au même moment sur tous les téléphones. */
function Arrow({ size, x, y, seat, since, offset }: { size: number; x: number; y: number; seat: number; since: string | null; offset: number }) {
  const r = useSharedValue(0);
  const target = arrowTarget(seat, ROOM_MAX_MEMBERS);
  useEffect(() => {
    const left = since ? REVEAL_MS - 300 - (Date.now() + offset - Date.parse(since)) : 0;
    r.value = left > 200 ? withTiming(target, { duration: Math.min(left, REVEAL_MS), easing: Easing.out(Easing.cubic) }) : target;
    // L'heure du serveur ne sert qu'au départ de l'animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, since, r]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path d="M50 4 L62 30 L54 27 V84 L60 94 L50 89 L40 94 L46 84 V27 L38 30 Z" fill={colors.gold} stroke={colors.white} strokeWidth={1.5} strokeLinejoin="round" />
        <Circle cx={50} cy={50} r={6} fill={colors.white} stroke={colors.gold} strokeWidth={3} />
      </Svg>
    </Animated.View>
  );
}

/** Le bol choisi quitte sa place et vient au premier plan. */
function FrontBowl({ room, width, count, from }: { room: RoomState; width: number; count: number; from: { x: number; y: number } }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.cubic) });
  }, [t]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: from.x * (1 - t.value) }, { translateY: from.y * (1 - t.value) }, { scale: 0.2 + 0.8 * t.value }],
  }));
  return (
    <Animated.View entering={FadeIn} exiting={ZoomOut} style={style}>
      <Bowl count={count} label={(room.current?.author_name ?? '').toUpperCase()} width={width} variant={room.container} color={room.color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hall: { borderRadius: 24, overflow: 'hidden', borderWidth: 2, borderColor: '#B08D57', backgroundColor: '#EBD3AE' },
  center: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  centerText: { fontSize: 16, lineHeight: 22, fontWeight: '800', color: '#7A5230', textAlign: 'center' },
  speck: { position: 'absolute', width: 4, height: 4, borderRadius: 2, backgroundColor: '#FFFBE0' },
  seat: { position: 'absolute', width: SEAT_W, height: SEAT_H },
  empty: { position: 'absolute', left: 18, top: 20, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  emptyPlus: { fontSize: 26, fontWeight: '800', color: '#FFFFFF' },
  sitter: { width: SEAT_W, height: SEAT_H, alignItems: 'center', paddingTop: 12 },
  halo: { position: 'absolute', top: 8, width: 56, height: 56, borderRadius: 28, backgroundColor: '#FFF3B0' },
  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, backgroundColor: colors.beige, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  lit: { borderColor: colors.gold, borderWidth: 4 },
  hat: { position: 'absolute', top: -21, left: (AVATAR - HAT_WIDTH) / 2 },
  check: { position: 'absolute', top: -6, right: -8, fontSize: 14 },
  namePill: { position: 'absolute', bottom: 2, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 9, paddingHorizontal: 6, paddingVertical: 1, maxWidth: SEAT_W + 6 },
  name: { fontSize: 11, fontWeight: '800', color: colors.text, flexShrink: 1 },
  count: { fontSize: 11, fontWeight: '800', color: colors.gold, marginHorizontal: 3 },
  bubble: { position: 'absolute', top: -26, width: 100, backgroundColor: colors.white, borderRadius: 10, borderWidth: 1, borderColor: colors.beigeDark, paddingHorizontal: 6, paddingVertical: 4 },
  bubbleText: { fontSize: 11, lineHeight: 14, color: colors.text, textAlign: 'center' },
});
