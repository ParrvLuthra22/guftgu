import { ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, motion, radius } from '../theme';
import { useReduceMotion } from '../useReduceMotion';

// The interruption sheet. It covers the screen it is placed in: the backdrop darkens
// and a cream sheet rises from the bottom in 340 ms. With Reduce Motion it only fades.
// The two heavy haptics are the screen's job, so they stay in step with the words.
type Props = { visible: boolean; children: ReactNode };

export function Sheet({ visible, children }: Props) {
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const [sheetHeight, setSheetHeight] = useState(0);
  const [t] = useState(() => new Animated.Value(visible ? 1 : 0));

  // Showing: mount now, so there is something to animate. Hiding: stay mounted until the exit finishes.
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    const run = Animated.timing(t, {
      toValue: visible ? 1 : 0,
      duration: visible ? motion.sheet : 220,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
      useNativeDriver: true,
    });
    run.start(({ finished }) => finished && !visible && setMounted(false));
    return () => run.stop();
  }, [visible, t]);

  if (!mounted) return null;

  const travel = (sheetHeight || screen * 0.5) + 8 + insets.bottom;
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents={visible ? 'auto' : 'none'}>
      <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.scrim, opacity: t }} />
      <Animated.View
        accessibilityViewIsModal
        onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}
        style={{
          position: 'absolute',
          left: 8,
          right: 8,
          bottom: Math.max(8, insets.bottom),
          paddingTop: 26,
          paddingHorizontal: 24,
          paddingBottom: 24,
          borderRadius: radius.sheet,
          backgroundColor: colors.cream,
          rowGap: 24,
          // Hidden until it has been measured, so it never flashes in at the wrong place.
          opacity: sheetHeight ? (reduce ? t : 1) : 0,
          transform: reduce ? [] : [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [travel, 0] }) }],
        }}
      >
        {children}
      </Animated.View>
    </View>
  );
}
