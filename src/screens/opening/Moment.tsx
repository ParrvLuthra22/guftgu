import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { InvestorGlyph, Mark } from '../../components/icons';
import { Txt } from '../../components/Text';
import { shapes, Waveform } from '../../components/Waveform';
import { colors, motion, popEasing, space, type } from '../../theme';
import { useReduceMotion } from '../../useReduceMotion';

// The moment: you are mid-sentence, the waveform runs, then it stops dead and the investor cuts in.
const RUN = 900; // how long the waveform moves before it is cut off

export function Moment({ onNext }: { onNext: () => void }) {
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const [cut, setCut] = useState(false);
  const [pop] = useState(() => new Animated.Value(0));

  // The waveform moves, stops dead, and only then does the card appear with one light tap.
  useEffect(() => {
    const id = setTimeout(() => setCut(true), reduce ? 300 : RUN);
    return () => clearTimeout(id);
  }, [reduce]);

  useEffect(() => {
    if (!cut) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    AccessibilityInfo.announceForAccessibility('Investor: Sorry, how much traction?');
    const run = Animated.timing(pop, { toValue: 1, duration: motion.pop, easing: Easing.bezier(...popEasing), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [cut, pop]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 11, paddingBottom: Math.max(32, insets.bottom) }}
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ marginHorizontal: space.openingMargin, flexDirection: 'row', alignItems: 'center', columnGap: 9 }}>
          <Mark color={colors.amber} />
          <Txt style={{ fontSize: 20, fontWeight: '700', letterSpacing: -0.6 }}>Guftgu</Txt>
        </View>

        <Txt
          style={{ marginTop: 46, marginLeft: space.openingMargin, marginRight: 40, fontSize: 21, fontWeight: '600', lineHeight: 27.7, letterSpacing: -0.42, color: colors.quote }}
        >
          {'“People love it, and we\'re seeing '}
          <Txt style={{ color: colors.text }}>great trac</Txt>
        </Txt>

        <Waveform
          mode="cutoff"
          style={{ marginTop: 23, alignSelf: 'center' }}
          heights={shapes.moment}
          dots={12}
          dotColor={colors.dim}
          height={124}
          barWidth={6}
          gap={5.47}
          color={colors.amber}
          cut={cut}
        />

        {/* Sits over the bottom edge of the waveform, as in the design. Space is reserved from the start so nothing jumps. */}
        <Animated.View
          style={{
            marginTop: -18,
            marginLeft: 78,
            marginRight: 16,
            opacity: pop,
            transform: reduce
              ? []
              : [
                  { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [motion.popRise, 0] }) },
                  { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
                ],
          }}
          // Invisible until the cut, so VoiceOver must not read it early either.
          accessibilityElementsHidden={!cut}
          importantForAccessibility={cut ? 'auto' : 'no-hide-descendants'}
        >
          <Card tone="cream" padding={22} style={{ paddingTop: 20, rowGap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 10 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' }}>
                <InvestorGlyph color={colors.ink} size={18} />
              </View>
              <Txt style={{ fontSize: 15, fontWeight: '600', color: colors.ink }}>Investor</Txt>
            </View>
            <Txt style={{ fontSize: 27, fontWeight: '700', lineHeight: 29.7, letterSpacing: -0.81, color: colors.ink }}>
              Sorry, how much traction?
            </Txt>
          </Card>
        </Animated.View>

        <View style={{ flexGrow: 1, minHeight: 24 }} />

        <View style={{ marginHorizontal: space.openingMargin, rowGap: 26 }}>
          <View style={{ rowGap: 12 }}>
            <Txt accessibilityRole="header" style={type.opening(34)}>
              {'Practise with\nan investor\nwho interrupts'}
            </Txt>
            <Txt style={[type.body, { lineHeight: 24, color: colors.muted }]}>
              {"Pitch out loud. Get stopped when you're vague. Fix it before the real meeting."}
            </Txt>
          </View>
          <Button label="Try a pitch" onPress={onNext} />
        </View>
      </ScrollView>
    </View>
  );
}
