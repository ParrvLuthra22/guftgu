import { ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, StyleProp, ViewStyle } from 'react-native';
import { motion } from '../theme';
import { useLatest } from '../useLatest';
import { useReduceMotion } from '../useReduceMotion';

// How every opening screen arrives: a 260 ms fade with a 16 point move upward.
// Reduce Motion keeps the fade and drops the move.
export function Enter({ children, onEntered, style }: { children: ReactNode; onEntered?: () => void; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const [t] = useState(() => new Animated.Value(0));
  const entered = useLatest(onEntered);

  useEffect(() => {
    const run = Animated.timing(t, { toValue: 1, duration: motion.fade, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    run.start(({ finished }) => finished && entered.current?.());
    return () => run.stop();
  }, [t, entered]);

  return (
    <Animated.View
      style={[
        { flex: 1, opacity: t },
        !reduce && { transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [motion.rise, 0] }) }] },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}
