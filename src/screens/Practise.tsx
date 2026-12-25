import { useKeepAwake } from 'expo-keep-awake';
import { useRef, useState } from 'react';
import { Alert, Linking, ScrollView, type ScrollViewInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, RoundButton } from '../components/Button';
import { Icon, InvestorGlyph } from '../components/icons';
import { Sheet } from '../components/Sheet';
import { Txt } from '../components/Text';
import { Waveform } from '../components/Waveform';
import { Mode } from '../session';
import { NoticeAction } from '../speechCopy';
import { colors, radius, space, type } from '../theme';
import { PracticeResult, usePractice } from '../usePractice';

// The practising screen, and the interruption that lands on top of it. Everything on it is real:
// the words are what the phone heard, the line is the microphone volume, the clock is time spoken.
// The design's pitch sections (Problem, Product...) are left out: nothing can detect them yet.

type Props = { mode: Mode; onClose: () => void; onFinish: (r: PracticeResult) => void; onDemo: () => void };

const mmss = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const spoken = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)} minutes ${s % 60} seconds`;
};

export function Practise({ mode, onClose, onFinish, onDemo }: Props) {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const insets = useSafeAreaInsets();
  const p = usePractice(mode);
  const scroll = useRef<ScrollViewInstance>(null);
  const [finishing, setFinishing] = useState(false);

  const hasWords = p.text.trim().length > 0;

  const leave = () => {
    if (!hasWords) return onClose();
    Alert.alert('Leave without saving?', 'What you have said so far will be lost.', [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: onClose },
    ]);
  };

  const finish = () => {
    if (finishing) return;
    setFinishing(true);
    p.finish().then(onFinish);
  };

  const act = (a: NoticeAction) => {
    if (a === 'settings') Linking.openSettings().catch(() => {});
    else if (a === 'demo') onDemo();
    else if (a === 'resume') p.resume();
    else if (a === 'transcript') finish();
    else leave();
  };
  const label: Record<NoticeAction, string> = {
    settings: 'Open Settings',
    demo: 'Try the demo',
    resume: 'Listen again',
    transcript: 'See what I heard',
    back: 'Back',
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, paddingTop: insets.top + 8, paddingHorizontal: space.margin, rowGap: 22 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <RoundButton label="Close" onPress={leave}>
            <Icon name="close" size={22} color={colors.text} />
          </RoundButton>
          <Txt style={{ fontSize: 17, fontWeight: '600' }}>Practising</Txt>
          <Txt
            accessibilityLabel={`Elapsed ${spoken(p.elapsedMs)}`}
            style={{ minWidth: 44, textAlign: 'right', fontSize: 16, fontWeight: '500', color: colors.muted, ...type.tabular }}
          >
            {mmss(p.elapsedMs)}
          </Txt>
        </View>

        <ScrollView
          ref={scroll}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          contentContainerStyle={{ rowGap: 18, paddingTop: 10, paddingBottom: 16, flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
        >
          {!hasWords && (
            <Txt style={{ color: colors.muted, fontSize: 17 }}>
              {p.state === 'starting' ? 'Opening the microphone…' : p.running ? "Go on. I'm listening." : ''}
            </Txt>
          )}
          {p.finals.map((t, i) => (
            <Txt key={i} style={{ ...type.transcript, color: colors.faded }}>
              {t.trim()}
            </Txt>
          ))}
          {!!p.live.trim() && <Txt style={type.transcript}>{p.live.trim()}</Txt>}
        </ScrollView>

        {p.quiet && p.running && <Txt style={{ color: colors.muted, fontSize: 15, textAlign: 'center' }}>Still listening. Take your time.</Txt>}
      </View>

      <View
        style={{
          marginHorizontal: 12,
          marginBottom: Math.max(insets.bottom, 12),
          padding: 22,
          borderRadius: radius.panel,
          backgroundColor: colors.card,
          rowGap: 22,
        }}
      >
        {p.notice ? (
          <>
            <View style={{ rowGap: 8 }}>
              <Txt accessibilityRole="header" style={type.section}>
                {p.notice.title}
              </Txt>
              <Txt style={{ color: colors.muted, fontSize: 16, lineHeight: 22 }}>{p.notice.body}</Txt>
            </View>
            <View style={{ rowGap: 4 }}>
              {p.notice.actions.map((a, i) => (
                <Button key={a} label={label[a]} variant={i === 0 ? 'primary' : 'ghost'} onPress={() => act(a)} />
              ))}
            </View>
          </>
        ) : (
          <>
            {p.paused ? (
              <Txt style={{ color: colors.muted, fontSize: 16, height: 52, textAlignVertical: 'center', lineHeight: 52 }}>
                {p.pausedBy === 'away' ? 'Paused because you left the app. The microphone is off.' : 'Paused. The microphone is off.'}
              </Txt>
            ) : (
              <Waveform mode="live" level={p.volume} active={p.state === 'listening'} height={52} barWidth={4} color={colors.amber} />
            )}
            <View style={{ flexDirection: 'row', columnGap: 10 }}>
              <View style={{ flex: 1 }}>
                {p.paused ? (
                  <Button label="Resume" variant="secondary" onPress={p.resume} />
                ) : (
                  <Button
                    label="Pause"
                    variant="secondary"
                    disabled={finishing}
                    onPress={p.pause}
                    icon={<Icon name="pause" size={18} color={colors.text} />}
                  />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Button label={finishing ? 'Finishing…' : 'Finish'} variant="primary" disabled={finishing} onPress={finish} />
              </View>
            </View>
          </>
        )}
      </View>

      <Sheet visible={p.sheetOpen}>
        {p.interruption && (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' }}>
                <InvestorGlyph color={colors.ink} size={24} variant="sheet" />
              </View>
              <View style={{ flex: 1, rowGap: 1 }}>
                <Txt style={{ fontSize: 16, fontWeight: '600', color: colors.ink }}>Investor</Txt>
                <Txt style={{ fontSize: 14, color: colors.creamMuted }}>You said “{p.interruption.said}”</Txt>
              </View>
            </View>
            <View style={{ rowGap: 8 }}>
              <Txt accessibilityRole="header" style={{ ...type.opening(34), color: colors.ink }}>
                {p.interruption.question}
              </Txt>
              <Txt style={{ fontSize: 18, lineHeight: 25, color: colors.creamBody }}>{p.interruption.demand}</Txt>
            </View>
            <View
              style={{ height: 64, flexDirection: 'row', alignItems: 'center', columnGap: 16, paddingHorizontal: 20, borderRadius: 32, backgroundColor: colors.creamInset }}
            >
              <Icon name="mic" size={22} color={colors.ink} />
              <Waveform mode="live" level={p.volume} active={p.state === 'listening'} height={30} barWidth={3} color={colors.ink} style={{ flex: 1 }} />
              <Txt style={{ fontSize: 16, fontWeight: '600', color: colors.ink, ...type.tabular }}>
                {mmss(Math.max(0, p.elapsedMs - p.interruption.atMs))}
              </Txt>
            </View>
            <Button variant="ghost" label={p.answered ? 'Carry on' : "I don't know yet"} textColor={colors.ink} onPress={p.dismiss} />
          </>
        )}
      </Sheet>
    </View>
  );
}
