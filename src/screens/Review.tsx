import { ScrollView, View } from 'react-native';
import { dayName, Result, samplePast } from '../session';
import { colors, fonts } from '../theme';
import { Button, Heading, LinkButton, Rule, T, TopBar } from '../ui';

export const verdictFor = (r: Result) => (r.interrupted ? r.script.verdict : 'You stopped before it got difficult.');

export function Verdict({ result, onClose, onTranscript, onAgain }: { result: Result; onClose: () => void; onTranscript: () => void; onAgain: () => void }) {
  const rows = result.interrupted
    ? [['Questions answered', '0 of 1'], ['Times interrupted', '1'], ['Weakest point', result.script.weakest]]
    : [['Times interrupted', '0']];
  return (
    <>
      <TopBar left="Verdict" right="Close" onRight={onClose} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', gap: 36 }} alwaysBounceVertical={false}>
        <Heading>{verdictFor(result)}</Heading>
        <View>
          {rows.map(([a, b]) => (
            <Rule key={a}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 17 }}>
                <T style={{ color: colors.muted }}>{a}</T>
                <T>{b}</T>
              </View>
            </Rule>
          ))}
        </View>
        <View style={{ gap: 6 }}>
          {result.interrupted && <Button label="Read the transcript" onPress={onTranscript} />}
          {result.interrupted ? <LinkButton label="Try again" onPress={onAgain} /> : <Button label="Try again" onPress={onAgain} />}
        </View>
      </ScrollView>
    </>
  );
}

function Marked({ text, weak }: { text: string; weak: string }) {
  const at = text.lastIndexOf(weak);
  const size = { fontSize: 22, lineHeight: 30, letterSpacing: -0.3 };
  return (
    <T style={size}>
      {text.slice(0, at)}
      <T style={[size, { color: colors.amber }]}>{weak}</T>
      {text.slice(at + weak.length)}.
    </T>
  );
}

export function Transcript({ result, onBack, onAgain }: { result: Result; onBack: () => void; onAgain: () => void }) {
  const s = result.script;
  const note = { fontSize: 16, lineHeight: 23, color: colors.muted };
  return (
    <>
      <TopBar left="Transcript" right="Back" onRight={onBack} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 20 }}>
        <Rule>
          <View style={{ gap: 10, paddingVertical: 24 }}>
            <Marked text={`${s.earlier} ${s.vague}`} weak={s.weak} />
            <T style={note}>{s.note}</T>
          </View>
        </Rule>
        <Rule>
          <View style={{ gap: 10, paddingVertical: 24 }}>
            <T style={{ color: colors.muted }}>{`${s.question} ${s.demand}`}</T>
            {result.replied ? <Marked text={s.reply} weak={s.replyWeak} /> : <Marked text="I don't have one" weak="I don't have one" />}
            <T style={note}>{result.replied ? s.replyNote : 'Honest, and better than bluffing. Have an answer next time.'}</T>
          </View>
        </Rule>
        <View style={{ marginTop: 12, padding: 24, borderRadius: 28, backgroundColor: colors.surface, gap: 14 }}>
          <T style={{ color: colors.amber }}>Say this instead</T>
          <T style={{ fontFamily: fonts.medium, fontSize: 25, lineHeight: 32, letterSpacing: -0.6 }}>{s.better}</T>
          <View style={{ marginTop: 10 }}>
            <Button label="Answer it again" onPress={onAgain} />
          </View>
        </View>
      </ScrollView>
    </>
  );
}

export function History({ today, onClose, onOpen }: { today: Result | null; onClose: () => void; onOpen: () => void }) {
  return (
    <>
      <TopBar left="History" right="Close" onRight={onClose} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 20 }}>
        <Rule>
          <View style={{ gap: 8, paddingVertical: 22 }}>
            <T style={{ fontSize: 16, color: colors.amber }}>Today</T>
            <Heading size={30} onPress={today ? onOpen : undefined}>{today ? verdictFor(today) : 'Nothing yet.'}</Heading>
          </View>
        </Rule>
        {samplePast.map((line, i) => (
          <Rule key={line}>
            <View style={{ gap: 8, paddingVertical: 22 }}>
              <T style={{ fontSize: 16, color: colors.muted }}>{dayName(i + 1)}</T>
              <T style={{ fontFamily: fonts.medium, fontSize: 22, lineHeight: 27, letterSpacing: -0.5, color: colors.soft }}>{line}</T>
            </View>
          </Rule>
        ))}
        <Rule>
          <T style={{ fontSize: 15, color: colors.muted, paddingVertical: 20 }}>Earlier days are samples.</T>
        </Rule>
      </ScrollView>
    </>
  );
}
