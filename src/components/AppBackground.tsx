import { memo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { BackgroundId } from '../domain/settings';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';
import { StarryBackground } from './StarryBackground';

/** Fonds dont le haut est sombre : le titre passe alors en blanc. */
export function isDarkTop(bg: BackgroundId): boolean {
  return bg === 'ciel-nuit' || bg === 'coucher-soleil';
}

function Sky({ top, mid, stop = 0.5 }: { top: string; mid?: string; stop?: number }) {
  return (
    <Svg style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={top} />
          <Stop offset={String(stop * 0.6)} stopColor={mid ?? top} stopOpacity={mid ? 1 : 0.6} />
          <Stop offset={String(stop)} stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#FFFFFF" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#sky)" />
    </Svg>
  );
}

/**
 * Fond d'écran choisi par l'utilisateur (8 thèmes). Le bas reste toujours clair
 * pour garder les textes lisibles ; les animations restent légères.
 */
export const AppBackground = memo(function AppBackground({ size }: { size?: { width: number; height: number } }) {
  const { settings } = useAppState();
  const win = useWindowDimensions();
  const { width, height } = size ?? win;
  const bg = settings.background;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {bg === 'blanc-etoile' && <StarryBackground />}
      {bg === 'ciel-nuit' && (
        <>
          <Sky top="#1D2B4F" mid="#41557F" stop={0.42} />
          <Svg style={StyleSheet.absoluteFill}>
            {Array.from({ length: 40 }, (_, i) => {
              const x = ((i * 97) % 100) / 100;
              const y = ((i * 53) % 100) / 100;
              return <Circle key={i} cx={x * width} cy={y * height * 0.3} r={i % 5 === 0 ? 1.8 : 1} fill="#FFFFFF" opacity={0.5 + (i % 3) * 0.2} />;
            })}
            <Circle cx={width * 0.82} cy={height * 0.07} r={16} fill="#F6F1DC" opacity={0.9} />
          </Svg>
        </>
      )}
      {bg === 'etoiles-filantes' && (
        <>
          <Sky top="#CFDDF3" stop={0.5} />
          <StarryBackground />
        </>
      )}
      {bg === 'lever-soleil' && (
        <>
          <Sky top="#F4A97A" mid="#F9D3B0" stop={0.45} />
          <Svg style={StyleSheet.absoluteFill}>
            <Circle cx={width * 0.5} cy={height * 0.3} r={width * 0.16} fill="#FFE2A8" opacity={0.7} />
          </Svg>
        </>
      )}
      {bg === 'ciel-dore' && (
        <>
          <Sky top="#EBC766" mid="#F6E2A8" stop={0.48} />
          <StarryBackground shooting={false} />
        </>
      )}
      {bg === 'nature' && (
        <>
          <Sky top="#BFDDF0" stop={0.4} />
          <Svg style={StyleSheet.absoluteFill}>
            <Path d={`M0 ${height * 0.3} C${width * 0.25} ${height * 0.24} ${width * 0.45} ${height * 0.33} ${width * 0.7} ${height * 0.27} S${width} ${height * 0.29} ${width} ${height * 0.29} V${height * 0.42} H0 Z`} fill={colors.sage} opacity={0.35} />
            <Path d={`M0 ${height * 0.34} C${width * 0.3} ${height * 0.3} ${width * 0.6} ${height * 0.37} ${width} ${height * 0.32} V${height * 0.45} H0 Z`} fill={colors.sageDark} opacity={0.22} />
            <Circle cx={width * 0.15} cy={height * 0.08} r={20} fill="#FFF3C4" opacity={0.8} />
          </Svg>
        </>
      )}
      {bg === 'livre' && (
        <Svg style={StyleSheet.absoluteFill} opacity={0.09}>
          <Path
            d={`M${width * 0.5} ${height * 0.3} C${width * 0.38} ${height * 0.24} ${width * 0.18} ${height * 0.24} ${width * 0.08} ${height * 0.28} V${height * 0.62} C${width * 0.18} ${height * 0.58} ${width * 0.38} ${height * 0.58} ${width * 0.5} ${height * 0.64} C${width * 0.62} ${height * 0.58} ${width * 0.82} ${height * 0.58} ${width * 0.92} ${height * 0.62} V${height * 0.28} C${width * 0.82} ${height * 0.24} ${width * 0.62} ${height * 0.24} ${width * 0.5} ${height * 0.3} Z`}
            fill={colors.gold}
          />
          <Path d={`M${width * 0.5} ${height * 0.3} V${height * 0.64}`} stroke="#8A6A10" strokeWidth={2} />
          <Ellipse cx={width * 0.5} cy={height * 0.44} rx={width * 0.42} ry={height * 0.22} fill={colors.goldLight} opacity={0.4} />
        </Svg>
      )}
      {bg === 'arbre-fruite' && (
        <>
          <Sky top="#CDE7F5" stop={0.42} />
          <Svg style={StyleSheet.absoluteFill}>
            <Path d={`M0 ${height * 0.4} C${width * 0.3} ${height * 0.37} ${width * 0.7} ${height * 0.39} ${width} ${height * 0.37} V${height * 0.46} H0 Z`} fill={colors.sage} opacity={0.35} />
            <Path d={`M${width * 0.8} ${height * 0.4} L${width * 0.83} ${height * 0.25} L${width * 0.86} ${height * 0.4} Z`} fill="#8B5E3C" opacity={0.75} />
            <Circle cx={width * 0.83} cy={height * 0.19} r={width * 0.13} fill="#6FA36A" opacity={0.75} />
            <Circle cx={width * 0.74} cy={height * 0.23} r={width * 0.08} fill="#7DB377" opacity={0.75} />
            <Circle cx={width * 0.92} cy={height * 0.23} r={width * 0.08} fill="#7DB377" opacity={0.75} />
            {[[0.78, 0.17], [0.86, 0.14], [0.9, 0.22], [0.76, 0.24], [0.84, 0.24], [0.8, 0.12]].map(([x, y], i) => (
              <Circle key={i} cx={width * x} cy={height * y} r={5} fill={i % 2 ? '#E85D4A' : '#F2B33D'} opacity={0.9} />
            ))}
          </Svg>
        </>
      )}
      {bg === 'vague' && (
        <>
          <Sky top="#BFE3F2" stop={0.4} />
          <Svg style={StyleSheet.absoluteFill}>
            <Path d={`M0 ${height * 0.3} C${width * 0.2} ${height * 0.22} ${width * 0.35} ${height * 0.2} ${width * 0.5} ${height * 0.26} C${width * 0.62} ${height * 0.31} ${width * 0.55} ${height * 0.21} ${width * 0.68} ${height * 0.2} C${width * 0.85} ${height * 0.2} ${width * 0.9} ${height * 0.3} ${width} ${height * 0.28} V${height * 0.45} H0 Z`} fill="#4F9BC4" opacity={0.45} />
            <Path d={`M0 ${height * 0.36} C${width * 0.3} ${height * 0.31} ${width * 0.6} ${height * 0.39} ${width} ${height * 0.34} V${height * 0.47} H0 Z`} fill="#2F7FAE" opacity={0.3} />
            <Path d={`M${width * 0.6} ${height * 0.215} C${width * 0.64} ${height * 0.2} ${width * 0.67} ${height * 0.205} ${width * 0.68} ${height * 0.2}`} stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.8} />
          </Svg>
        </>
      )}
      {bg === 'coucher-soleil' && (
        <>
          <Sky top="#7A4E8C" mid="#F08A5D" stop={0.45} />
          <Svg style={StyleSheet.absoluteFill}>
            <Circle cx={width * 0.5} cy={height * 0.33} r={width * 0.17} fill="#FFC56B" opacity={0.85} />
            <Path d={`M0 ${height * 0.34} H${width} V${height * 0.46} H0 Z`} fill="#5B3A6B" opacity={0.25} />
          </Svg>
        </>
      )}
      {bg === 'plage' && (
        <>
          <Sky top="#9ED4EE" stop={0.4} />
          <Svg style={StyleSheet.absoluteFill}>
            <Circle cx={width * 0.18} cy={height * 0.08} r={22} fill="#FFF1B8" opacity={0.9} />
            <Path d={`M0 ${height * 0.27} H${width} V${height * 0.34} H0 Z`} fill="#3FA3C9" opacity={0.45} />
            <Path d={`M0 ${height * 0.33} C${width * 0.3} ${height * 0.31} ${width * 0.6} ${height * 0.35} ${width} ${height * 0.32} V${height * 0.46} H0 Z`} fill="#F1DDAE" opacity={0.85} />
            <Path d={`M${width * 0.82} ${height * 0.36} Q${width * 0.8} ${height * 0.26} ${width * 0.77} ${height * 0.2}`} stroke="#8B5E3C" strokeWidth={5} fill="none" />
            <Path d={`M${width * 0.77} ${height * 0.2} q-40 -6 -60 14 M${width * 0.77} ${height * 0.2} q40 -10 58 10 M${width * 0.77} ${height * 0.2} q-10 -30 -36 -36 M${width * 0.77} ${height * 0.2} q16 -28 44 -28`} stroke="#4E8F4A" strokeWidth={7} fill="none" strokeLinecap="round" />
          </Svg>
        </>
      )}
    </View>
  );
});
