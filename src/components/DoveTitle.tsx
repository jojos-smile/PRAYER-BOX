import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

/** « Nouvelle Naissance » avec une petite colombe qui tourne autour du titre. */
export function DoveTitle({ text }: { text: string }) {
  const a = useSharedValue(0);
  useEffect(() => {
    a.value = withRepeat(withTiming(Math.PI * 2, { duration: 6000, easing: Easing.linear }), -1, false);
  }, [a]);
  const dove = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.cos(a.value) * 105 },
      { translateY: Math.sin(a.value) * 26 },
      // la colombe regarde dans le sens de son vol
      { scaleX: Math.sin(a.value) > 0 ? -1 : 1 },
      { translateY: Math.sin(a.value * 6) * 2 },
    ],
    zIndex: Math.sin(a.value) > 0 ? 2 : 0,
  }));
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{text}</Text>
      <Animated.Text style={[styles.dove, dove]} accessibilityElementsHidden importantForAccessibility="no">
        🕊️
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 70, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  title: { fontSize: 18, fontWeight: '900', color: '#2B2B2B', letterSpacing: 1, zIndex: 1 },
  dove: { position: 'absolute', fontSize: 22 },
});
