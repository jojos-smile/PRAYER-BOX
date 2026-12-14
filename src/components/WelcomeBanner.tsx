import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeOutUp, ZoomIn } from 'react-native-reanimated';
import { AvatarConfig } from '../domain/avatar';
import { colors, radius } from '../theme';
import { Avatar } from './Avatar';

/** « Ravi de te revoir, [PRÉNOM] ! » avec l'avatar qui apparaît, puis disparaît seul. */
export function WelcomeBanner({ firstName, avatar, top, pointGained }: { firstName: string; avatar: AvatarConfig; top: number; pointGained: boolean }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 3500);
    return () => clearTimeout(t);
  }, []);
  if (!visible) return null;
  return (
    <Animated.View pointerEvents="none" exiting={FadeOutUp.duration(400)} style={[styles.wrap, { top }]}>
      <Animated.View entering={ZoomIn.springify().damping(12)}>
        <Avatar config={avatar} size={56} />
      </Animated.View>
      <View style={{ marginLeft: 10, flexShrink: 1 }}>
        <Text style={styles.text}>Ravi de te revoir, {firstName} !</Text>
        {pointGained && <Text style={styles.sub}>+1 point pour ta première visite du jour</Text>}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.beige,
    borderRadius: radius.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.goldLight,
    zIndex: 10,
  },
  text: { fontSize: 18, fontWeight: '800', color: colors.text },
  sub: { fontSize: 13, color: colors.sageDark, marginTop: 2 },
});
