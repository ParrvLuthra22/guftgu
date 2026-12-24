import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { Txt } from '../../components/Text';
import { shapes, Waveform } from '../../components/Waveform';
import { colors } from '../../theme';
import { useLatest } from '../../useLatest';

// The amber picture the system launch screen hands over to. On the first run the bars grow in,
// the last one stops and the dots appear (about 1.1 s in all). On later runs it just shows the
// finished picture for as long as the app needs to load, then moves on.
const HOLD = 480; // how long the finished picture stays after the dots appear

type Props = { grow: boolean; onShown: () => void; onDone: () => void };

export function Launch({ grow, onShown, onDone }: Props) {
  const done = useLatest(onDone);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const wave = { height: 340, barWidth: 20, gap: 12.3, color: colors.ink };
  return (
    <View
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.amber, overflow: 'hidden' }}
      onLayout={() => {
        onShown();
        if (!grow) done.current();
      }}
    >
      {/* Wider than the screen on purpose: the bars bleed off the left and the dots off the right. */}
      <View style={{ position: 'absolute', left: -7.8, top: '50%', marginTop: -190, width: 420 }}>
        {grow ? (
          <Waveform
            mode="cutoff"
            {...wave}
            heights={shapes.launch}
            dots={5}
            dotColor={colors.ink}
            cut
            grow
            onGrown={() => {
              timer.current = setTimeout(() => done.current(), HOLD);
            }}
          />
        ) : (
          <Waveform mode="static" {...wave} heights={shapes.launch} dots={5} dotColor={colors.ink} />
        )}
      </View>
      <Txt
        style={{ position: 'absolute', left: 0, right: 0, bottom: 64, textAlign: 'center', fontSize: 30, fontWeight: '700', letterSpacing: -1.2, color: colors.ink }}
      >
        Guftgu
      </Txt>
    </View>
  );
}
