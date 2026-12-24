import { ReactNode } from 'react';
import { Pressable, StyleProp, Text, ViewStyle } from 'react-native';
import { colors, size, type } from '../theme';

// primary   cream pill, the main action on a screen ("Continue", "Try a pitch")
// secondary raised pill beside a primary one ("Pause")
// dark      ink pill that sits on the amber card ("Answer")
// ghost     plain text ("Look around first", "I don't know yet")
type Variant = 'primary' | 'secondary' | 'dark' | 'ghost';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: ReactNode; // drawn before the label
  fill?: boolean; // stretch to the width of the parent (default) or hug the content
  disabled?: boolean;
  textColor?: string; // ghost buttons on cream need a darker text
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

const look: Record<Variant, { bg: string; fg: string; height: number; weight: '500' | '600' }> = {
  primary: { bg: colors.text, fg: colors.ink, height: size.button, weight: '600' },
  secondary: { bg: colors.raised, fg: colors.text, height: size.buttonSmall, weight: '600' },
  dark: { bg: colors.ink, fg: '#ffffff', height: 52, weight: '600' },
  ghost: { bg: 'transparent', fg: colors.muted, height: 52, weight: '500' },
};

export function Button({ label, onPress, variant = 'primary', icon, fill = true, disabled, textColor, accessibilityHint, style }: Props) {
  const v = look[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          height: v.height,
          borderRadius: v.height / 2,
          backgroundColor: v.bg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          columnGap: 10,
          paddingHorizontal: fill ? 0 : 22,
          alignSelf: fill ? 'stretch' : 'auto',
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1, // the design dims links to .85 on press
        },
        style,
      ]}
    >
      {icon}
      <Text maxFontSizeMultiplier={1.3} style={[type.button, { color: textColor ?? v.fg, fontWeight: v.weight }]}>
        {label}
      </Text>
    </Pressable>
  );
}

// Round icon button: back, close. 44 is the smallest touch target Apple allows.
export function RoundButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: size.round,
        height: size.round,
        borderRadius: size.round / 2,
        backgroundColor: colors.raised,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      {children}
    </Pressable>
  );
}
