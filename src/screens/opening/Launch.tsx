import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { Txt } from '../../components/Text';
import { shapes, Waveform } from '../../components/Waveform';
import { colors } from '../../theme';
import { useLatest } from '../../useLatest';
import { useReduceMotion } from '../../useReduceMotion';

// The system launch screen is amber with a small mark: assets/splash-mark.png, 200 pt wide, centred
// (see the expo-splash-screen entry in app.json). The first frame of this screen draws that very
// same image at the same size in the same place, so the hand-over is invisible.
//
// First run, about 1.1 s in all:
//   0 to 100 ms    the mark sits still (the system screen is lifted in this window)
//   100 to 360 ms  the mark swells and fades while the wide waveform's bars grow in (500 ms)
//   then           the last bar stops, the dots appear (120 ms), the picture holds, then we move on
// Later runs: the mark is all there is. It stays up only as long as storage takes to answer.
const MARK = 200; // must match imageWidth in app.json
const START = 100;
const HOLD = 380;

type Props = { grow: boolean; onShown: () => void; onDone: () => void };

export function Launch({ grow, onShown, onDone }: Props) {
  const reduce = useReduceMotion();
  const done = useLatest(onDone);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [wide, setWide] = useState(false); // the wide waveform is mounted only once the mark has had its frame
  const [markFade] = useState(() => new Animated.Value(0));
  const [word] = useState(() => new Animated.Value(0));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  const begin = () => {
    onShown();
    if (!grow) {
      done.current();
      return;
    }
    later(() => {
      setWide(true);
      Animated.parallel([
        Animated.timing(markFade, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(word, { toValue: 1, duration: 360, useNativeDriver: true }),
      ]).start();
    }, START);
  };

  const wave = { height: 340, barWidth: 20, gap: 12.3, color: colors.ink };
  return (
    <View
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.amber, overflow: 'hidden' }}
      onLayout={begin}
    >
      {wide && (
        // Wider than the screen on purpose: the bars bleed off the left and the dots off the right.
        <View style={{ position: 'absolute', left: -7.8, top: '50%', marginTop: -190, width: 420 }}>
          <Waveform
            mode="cutoff"
            {...wave}
            heights={shapes.launch}
            dots={5}
            dotColor={colors.ink}
            cut
            grow
            onGrown={() => later(() => done.current(), HOLD)}
          />
        </View>
      )}
      {/* Same image, size and spot as the system screen. */}
      <Animated.Image
        source={require('../../../assets/splash-mark.png')}
        resizeMode="contain"
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: MARK,
          height: MARK,
          marginLeft: -MARK / 2,
          marginTop: -MARK / 2,
          opacity: markFade.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [{ scale: reduce ? 1 : markFade.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }],
        }}
      />
      {grow && (
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: 64, opacity: word }}>
          <Txt style={{ textAlign: 'center', fontSize: 30, fontWeight: '700', letterSpacing: -1.2, color: colors.ink }}>Guftgu</Txt>
        </Animated.View>
      )}
    </View>
  );
}
