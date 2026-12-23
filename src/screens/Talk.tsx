import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import { clock, Mode, patience, Script } from '../session';
import { colors, fonts } from '../theme';
import { Button, Heading, T, TopBar, useReduceMotion } from '../ui';

type Phase = 'talking' | 'cut' | 'answering';
type Props = { script: Script; mode: Mode; onEnd: (r: { replied: boolean; interrupted: boolean }) => void };

const wait = (word: string) => 210 + word.length * 16 + (/[.,]$/.test(word) ? 320 : 0);

export function Talk({ script, mode, onEnd }: Props) {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const reduce = useReduceMotion();
  const earlier = script.earlier.split(' ');
  const vague = script.vague.split(' ');
  const reply = script.reply.split(' ');
  const words = [...earlier, ...vague];

  const [phase, setPhase] = useState<Phase>('talking');
  const [spoken, setSpoken] = useState(0);
  const [replied, setReplied] = useState(0);
  const [left, setLeft] = useState(script.seconds);
  const level = useRef(new Animated.Value(0.2)).current;
  const hit = useRef(new Animated.Value(0)).current;
  const end = useRef(onEnd);
  end.current = onEnd;

  // The clock stops while its question is on screen.
  useEffect(() => {
    if (phase !== 'talking') return;
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [phase]);

  // Your words arrive one at a time, then it cuts in.
  useEffect(() => {
    if (phase !== 'talking') return;
    const done = spoken === words.length;
    const delay = done ? patience[mode] : spoken === 0 ? 900 : wait(words[spoken - 1]);
    const id = setTimeout(() => (done ? setPhase('cut') : setSpoken(spoken + 1)), delay);
    return () => clearTimeout(id);
  }, [phase, spoken, mode]);

  // The line follows the voice.
  useEffect(() => {
    if (reduce || phase === 'cut') return;
    const target = 0.35 + ((spoken * 37 + replied * 53) % 60) / 100;
    Animated.sequence([
      Animated.timing(level, { toValue: target, duration: 130, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(level, { toValue: 0.2, duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]).start();
  }, [spoken, replied, phase, reduce]);

  // The interruption: two hard knocks as the question lands.
  useEffect(() => {
    if (phase !== 'cut') return;
    const knock = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    knock();
    const second = setTimeout(knock, 110);
    AccessibilityInfo.announceForAccessibility(`${script.question} ${script.demand}`);
    if (reduce) hit.setValue(1);
    else Animated.timing(hit, { toValue: 1, duration: 170, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const answer = setTimeout(() => setPhase('answering'), 3400);
    return () => {
      clearTimeout(second);
      clearTimeout(answer);
    };
  }, [phase]);

  // Your scripted reply, then the verdict.
  useEffect(() => {
    if (phase !== 'answering') return;
    const done = replied === reply.length;
    const delay = done ? 1500 : replied === 0 ? 300 : wait(reply[replied - 1]);
    const id = setTimeout(() => (done ? end.current({ replied: true, interrupted: true }) : setReplied(replied + 1)), delay);
    return () => clearTimeout(id);
  }, [phase, replied]);

  const stop = () => end.current({ replied: replied > 0, interrupted: phase !== 'talking' });

  if (phase === 'talking') {
    return (
      <>
        <TopBar timer left={clock(left)} right="End" onRight={stop} />
        <View style={{ flex: 1, justifyContent: 'flex-end', gap: 44 }}>
          <T style={{ fontFamily: fonts.medium, fontSize: 34, lineHeight: 42, letterSpacing: -0.85 }}>
            <T style={{ color: spoken > earlier.length ? colors.spoken : colors.text, fontFamily: fonts.medium, fontSize: 34 }}>
              {earlier.slice(0, spoken).join(' ')}{' '}
            </T>
            {vague.slice(0, Math.max(0, spoken - earlier.length)).join(' ')}
          </T>
          <View style={{ gap: 24, paddingBottom: 14 }}>
            <VoiceLine level={level} />
            <T style={{ color: colors.muted }}>Listening</T>
          </View>
        </View>
      </>
    );
  }

  return (
    <>
      <TopBar timer left={clock(left)} right="End" onRight={stop} />
      <View style={{ flex: 1, justifyContent: 'flex-end', gap: 36 }}>
        <View style={{ gap: 26 }}>
          <T style={{ fontSize: 21, lineHeight: 29, color: colors.spoken }}>{script.vague}</T>
          <Animated.View style={{ opacity: hit, transform: [{ translateY: hit.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
            <Heading size={58} style={{ color: colors.amber, lineHeight: 60, letterSpacing: -2.5 }}>{script.question}</Heading>
          </Animated.View>
          <T style={{ fontSize: 21, lineHeight: 29 }}>{script.demand}</T>
        </View>
        <View style={{ minHeight: 100, gap: 20 }}>
          <VoiceLine level={level} />
          {/* The full reply is laid out from the start so nothing jumps as words arrive. */}
          <T style={{ fontSize: 24, lineHeight: 32, fontFamily: fonts.medium, letterSpacing: -0.5 }}>
            {reply.slice(0, replied).join(' ')}
            <T style={{ color: 'transparent', fontSize: 24, fontFamily: fonts.medium }} accessibilityElementsHidden>
              {' ' + reply.slice(replied).join(' ')}
            </T>
          </T>
        </View>
        <Button dark label="I don't have one" onPress={() => end.current({ replied: false, interrupted: true })} />
      </View>
    </>
  );
}

function VoiceLine({ level }: { level: Animated.Value }) {
  return (
    <Animated.View
      accessibilityElementsHidden
      style={{ height: 3, borderRadius: 2, backgroundColor: colors.amber, transformOrigin: 'left', transform: [{ scaleX: level }] }}
    />
  );
}
