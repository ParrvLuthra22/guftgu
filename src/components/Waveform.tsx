import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleProp, View, ViewStyle } from 'react-native';
import { motion } from '../theme';
import { useLatest } from '../useLatest';
import { useReduceMotion } from '../useReduceMotion';

// One waveform for the whole app, in three modes:
//   static  draws the bars you give it and never moves.
//   live    follows a volume number (0 to 1) and scrolls like a voice memo. Used while you talk.
//   cutoff  loud bars that stop dead, then dots. It is the logo, the launch screen and the interruption.
// Bars are plain Views so the movement runs on the native thread and does not need the JS thread.

type Common = {
  height: number; // height of the whole waveform, which is the height of the tallest bar
  barWidth: number; // dots are the same width as the bars
  color: string;
  style?: StyleProp<ViewStyle>;
};

export type WaveformProps =
  | (Common & { mode: 'static'; heights: number[]; gap: number; dots?: number; dotColor?: string })
  | (Common & {
      mode: 'live';
      level: number; // 0 to 1, how loud you are right now
      active?: boolean; // false draws a flat line instead of listening
      bars?: number;
    })
  | (Common & {
      mode: 'cutoff';
      heights: number[];
      gap: number;
      dots: number;
      dotColor: string;
      cut: boolean; // true freezes the bars where they are
      grow?: boolean; // bars grow in one after another, then the dots appear
      growMs?: number;
      onGrown?: () => void;
    });

// Heights are fractions (0 to 1) of `height`. Taken from the bars in guftgu-design/screens.
const frac = (px: number[], of: number) => px.map((v) => v / of);
export const shapes = {
  launch: frac([187.2, 190.2, 157.8, 164.8, 113.4, 187.2, 289.1, 272.4], 340),
  moment: frac(
    [51.9, 67.2, 80.2, 52.7, 42.9, 93.9, 112.1, 104.6, 85.8, 52.4, 81.2, 98.5, 76.4, 68.7, 26.9, 57.1, 75.1, 84.6, 88.8, 47.5, 91.6, 102.6],
    124,
  ),
  ask: frac(
    [67.6, 83.7, 76.6, 41.8, 29.9, 48.9, 54.0, 60.9, 41.9, 32.4, 65.7, 85.0, 80.7, 50.5, 37.6, 68.6, 61.7, 65.9, 42.6, 22.3, 45.4, 56.9, 57.3, 55.7, 36.0, 54.4, 85.1, 70.8, 71.0, 49.5, 52.8, 47.8],
    96,
  ),
};

const MIN_BAR = 0.14; // the quietest bar in the design is 14% tall

export function Waveform(props: WaveformProps) {
  return (
    <View
      style={props.style}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      {props.mode === 'static' && <StaticWave {...props} />}
      {props.mode === 'live' && <LiveWave {...props} />}
      {props.mode === 'cutoff' && <CutoffWave {...props} />}
    </View>
  );
}

const bar = (barWidth: number, h: number, color: string) => ({
  width: barWidth,
  height: Math.max(barWidth, h),
  borderRadius: barWidth / 2,
  backgroundColor: color,
});

function Dots({ count, barWidth, color }: { count: number; barWidth: number; color: string }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: barWidth, height: barWidth, borderRadius: barWidth / 2, backgroundColor: color }} />
      ))}
    </>
  );
}

function StaticWave(p: Extract<WaveformProps, { mode: 'static' }>) {
  return (
    <View style={{ height: p.height, flexDirection: 'row', alignItems: 'center', columnGap: p.gap }}>
      {p.heights.map((h, i) => (
        <View key={i} style={bar(p.barWidth, h * p.height, p.color)} />
      ))}
      {!!p.dots && <Dots count={p.dots} barWidth={p.barWidth} color={p.dotColor ?? p.color} />}
    </View>
  );
}

function LiveWave({ level, active = true, bars = 40, height, barWidth, color }: Extract<WaveformProps, { mode: 'live' }>) {
  const reduce = useReduceMotion();
  const idle = useMemo(() => Array.from({ length: bars }, () => 0), [bars]);
  const [values, setValues] = useState<number[]>(idle);

  // Keep the newest level in a ref and sample it on a steady beat. If we pushed a bar only
  // when the number changed, silence would freeze the picture instead of scrolling.
  const latest = useLatest(level);

  useEffect(() => {
    if (!active || reduce) return;
    const id = setInterval(() => {
      const v = Math.min(1, Math.max(0, latest.current));
      setValues((old) => [...old.slice(1), v]);
    }, 80);
    return () => {
      clearInterval(id);
      setValues(idle); // start from a flat line next time
    };
  }, [active, reduce, idle, latest]);

  const shown = active && !reduce ? values : idle;

  return (
    <View style={{ height, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      {shown.map((v, i) => (
        <View key={i} style={bar(barWidth, (MIN_BAR + (1 - MIN_BAR) * v) * height, color)} />
      ))}
    </View>
  );
}

// scaleY from .62 to 1 and back, like the CSS in the design. `phase` offsets each bar so they don't move together.
const breath = (t: Animated.Value, phase: number) => {
  const steps = 8;
  const inputRange: number[] = [];
  const outputRange: number[] = [];
  for (let k = 0; k <= steps; k++) {
    const x = k / steps;
    inputRange.push(x);
    outputRange.push(0.81 - 0.19 * Math.cos(2 * Math.PI * (x + phase)));
  }
  return t.interpolate({ inputRange, outputRange });
};

function CutoffWave(p: Extract<WaveformProps, { mode: 'cutoff' }>) {
  const { heights, gap, dots, dotColor, cut, grow = false, growMs = 500, barWidth, height, color } = p;
  const reduce = useReduceMotion();
  const n = heights.length;
  const animateIn = grow && !reduce;

  const [pulse] = useState(() => new Animated.Value(0));
  const [progress] = useState(() => new Animated.Value(animateIn ? 0 : 1));
  const [dotFade] = useState(() => new Animated.Value(animateIn ? 0 : 1));
  const onGrown = useLatest(p.onGrown);

  // Entrance: bars grow in one after another, then the dots appear.
  useEffect(() => {
    if (!grow) return;
    if (reduce) {
      progress.setValue(1);
      dotFade.setValue(1);
      onGrown.current?.();
      return;
    }
    const entrance = Animated.sequence([
      Animated.timing(progress, { toValue: 1, duration: growMs, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(dotFade, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]);
    entrance.start(({ finished }) => finished && onGrown.current?.());
    return () => entrance.stop();
  }, [grow, reduce, growMs, progress, dotFade, onGrown]);

  // Idle movement. Stopping the loop leaves every bar exactly where it was: that is "stops dead".
  useEffect(() => {
    if (grow || cut || reduce) return;
    pulse.setValue(0);
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: motion.barPulse, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [grow, cut, reduce, pulse]);

  const scales = useMemo(() => {
    const window = 0.5; // each bar takes half of the entrance, so they overlap and ripple
    return heights.map((_, i) => {
      if (grow) {
        const start = n > 1 ? (i / (n - 1)) * (1 - window) : 0;
        return progress.interpolate({ inputRange: [start, start + window], outputRange: [0, 1], extrapolate: 'clamp' });
      }
      if (reduce) return 1;
      return breath(pulse, ((i * 37) % 100) / 100);
    });
  }, [heights, n, grow, reduce, progress, pulse]);

  return (
    <View style={{ height, flexDirection: 'row', alignItems: 'center', columnGap: gap }}>
      {heights.map((h, i) => (
        <Animated.View key={i} style={[bar(barWidth, h * height, color), { transform: [{ scaleY: scales[i] }] }]} />
      ))}
      <Animated.View style={{ flexDirection: 'row', alignItems: 'center', columnGap: gap, opacity: dotFade }}>
        <Dots count={dots} barWidth={barWidth} color={dotColor} />
      </Animated.View>
    </View>
  );
}
