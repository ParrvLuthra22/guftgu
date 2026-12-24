import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { Icon, InvestorGlyph, Mark } from '../../components/icons';
import { Txt } from '../../components/Text';
import { shapes, Waveform } from '../../components/Waveform';
import { colors, space, type } from '../../theme';

// The investor asks first. Tapping the mic starts a pitch. "Look around first" skips to Home.
export function Ask({ onTalk, onLook }: { onTalk: () => void; onLook: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 11, paddingBottom: Math.max(32, insets.bottom), paddingHorizontal: space.openingMargin }}
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', columnGap: 9 }}>
          <Mark color={colors.amber} />
          <Txt style={{ fontSize: 20, fontWeight: '700', letterSpacing: -0.6 }}>Guftgu</Txt>
        </View>

        {/* The gaps give a little on a small phone, and the whole screen scrolls if it still doesn't fit. */}
        <View style={{ flexGrow: 1, flexShrink: 1, minHeight: 32, maxHeight: 94 }} />

        <View style={{ alignItems: 'center', rowGap: 22 }}>
          <View
            style={{ height: 40, flexDirection: 'row', alignItems: 'center', columnGap: 10, paddingLeft: 6, paddingRight: 16, borderRadius: 20, backgroundColor: colors.card }}
          >
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' }}>
              <InvestorGlyph color={colors.ink} size={16} />
            </View>
            <Txt style={{ fontSize: 15, fontWeight: '600' }}>Your AI investor</Txt>
          </View>
          <Txt accessibilityRole="header" style={[type.opening(42), { textAlign: 'center' }]}>
            {'So, what are you\nbuilding?'}
          </Txt>
          <Txt style={[type.body, { lineHeight: 24, textAlign: 'center', color: colors.muted }]}>
            {"Answer out loud. I'll stop\nyou if you get vague."}
          </Txt>
        </View>

        {/* 86, not 104: the design's 104 is to the bars, and the 132 high button ring starts 18 above them. */}
        <View style={{ flexGrow: 1, flexShrink: 1, minHeight: 30, maxHeight: 86 }} />

        {/* A row of bars that breathe, with the mic button sitting in a gap cut out of the middle. */}
        <View style={{ height: 132, alignItems: 'center', justifyContent: 'center', marginHorizontal: -space.openingMargin }}>
          <Waveform
            mode="cutoff"
            heights={shapes.ask}
            dots={0}
            dotColor={colors.dim}
            height={96}
            barWidth={5}
            gap={7.2}
            color={colors.dim}
            cut={false}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Start talking"
            onPress={onTalk}
            style={({ pressed }) => ({
              position: 'absolute',
              width: 132,
              height: 132,
              borderRadius: 66,
              backgroundColor: colors.bg, // the 12 point ring that cuts the bars away from the button
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <View style={{ width: 108, height: 108, borderRadius: 54, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="mic" size={42} color={colors.ink} stroke={1.8} />
            </View>
          </Pressable>
        </View>
        <Txt style={{ marginTop: 18, textAlign: 'center', fontSize: 17, fontWeight: '600' }}>Tap and talk</Txt>

        <View style={{ flexGrow: 2, flexShrink: 1, minHeight: 24 }} />
        <Button variant="ghost" label="Look around first" onPress={onLook} />
      </ScrollView>
    </View>
  );
}
