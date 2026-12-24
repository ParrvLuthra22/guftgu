import { ReactNode } from 'react';
import { Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { colors, radius } from '../theme';

// card   a step lighter than the screen. Lists, scores, quick-start tiles.
// amber  today's question. The one card that is allowed to shout.
// cream  the investor. Only the investor, and the interruption sheet, are cream.
type Tone = 'card' | 'amber' | 'cream';

type Props = {
  tone?: Tone;
  small?: boolean; // 22 radius instead of 28
  padding?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

const fill: Record<Tone, string> = { card: colors.card, amber: colors.amber, cream: colors.cream };

export function Card({ tone = 'card', small, padding = 20, onPress, accessibilityLabel, style, children }: Props) {
  const base: ViewStyle = {
    backgroundColor: fill[tone],
    borderRadius: small ? radius.cardSmall : radius.card,
    padding,
    // The investor card floats above the waveform: 0 18px 44px at 50% in the design.
    ...(tone === 'cream' && { shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 22, shadowOffset: { width: 0, height: 18 } }),
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1 }, style]}
    >
      {children}
    </Pressable>
  );
}
