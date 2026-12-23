import * as Haptics from 'expo-haptics';
import { ReactNode, useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, TextProps, View } from 'react-native';
import { colors, fonts } from './theme';

export function T({ style, ...props }: TextProps) {
  return <Text maxFontSizeMultiplier={1.3} {...props} style={[styles.text, style]} />;
}

export function Heading({ size = 40, style, ...props }: TextProps & { size?: number }) {
  return (
    <T
      accessibilityRole="header"
      {...props}
      style={[{ fontFamily: fonts.medium, fontSize: size, lineHeight: size * 1.1, letterSpacing: -size * 0.03 }, style]}
    />
  );
}

export function TopBar({ left, right, onRight, timer }: { left: string; right: string; onRight: () => void; timer?: boolean }) {
  return (
    <View style={styles.top}>
      <T style={timer ? styles.timer : styles.title}>{left}</T>
      <Pressable accessibilityRole="button" onPress={onRight} hitSlop={12} style={styles.topRight}>
        <T style={{ fontSize: 16 }}>{right}</T>
      </Pressable>
    </View>
  );
}

export function Button({ label, onPress, dark }: { label: string; onPress: () => void; dark?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [styles.button, dark && { backgroundColor: colors.raised }, pressed && { opacity: 0.75 }]}
    >
      <T style={{ fontFamily: fonts.medium, fontSize: 17, color: dark ? colors.text : colors.bg }}>{label}</T>
    </Pressable>
  );
}

export function LinkButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      <T style={{ fontSize: 17 }}>{label}</T>
    </Pressable>
  );
}

export const Rule = ({ children }: { children?: ReactNode }) => <View style={styles.rule}>{children}</View>;

export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

const styles = StyleSheet.create({
  text: { color: colors.text, fontFamily: fonts.regular, fontSize: 17 },
  top: { height: 52, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  topRight: { height: 44, justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 19, letterSpacing: -0.4 },
  timer: { color: colors.muted, fontVariant: ['tabular-nums'] },
  button: { minHeight: 58, borderRadius: 29, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  rule: { borderTopWidth: 1, borderTopColor: colors.line },
});
