import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, type } from '../theme';

// The half-circle clarity gauge. The arc is 112 in radius, so its length is pi * 112.
const ARC = Math.PI * 112; // 351.86
const PATH = 'M53 128A112 112 0 0 1 277 128';

type Props = {
  score: number; // 0 to 100. Only pass a score that was really measured.
  caption?: string; // "Up 5 from yesterday"
  label?: string;
};

export function ScoreRing({ score, caption, label }: Props) {
  const s = Math.min(100, Math.max(0, Math.round(score)));
  return (
    <View
      style={{ height: 150, alignItems: 'center' }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label ?? `Clarity score ${s} out of 100`}
    >
      <Svg width={330} height={140} viewBox="0 0 330 140" fill="none">
        <Path d={PATH} stroke={colors.raised} strokeWidth={13} strokeLinecap="round" />
        <Path d={PATH} stroke={colors.amber} strokeWidth={13} strokeLinecap="round" strokeDasharray={`${(s / 100) * ARC} ${ARC}`} />
      </Svg>
      <View style={{ position: 'absolute', top: 46, alignItems: 'center' }}>
        <Text
          maxFontSizeMultiplier={1.2}
          style={[type.tabular, { fontSize: 60, fontWeight: '700', lineHeight: 60, letterSpacing: -2.4, color: colors.text }]}
        >
          {s}
        </Text>
        {!!caption && (
          <Text maxFontSizeMultiplier={1.2} style={{ marginTop: 6, fontSize: 15, color: colors.muted }}>
            {caption}
          </Text>
        )}
      </View>
    </View>
  );
}
