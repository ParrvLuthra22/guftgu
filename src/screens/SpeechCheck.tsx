import * as Clipboard from 'expo-clipboard';
import { useKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button } from '../components/Button';
import { Txt } from '../components/Text';
import { Waveform } from '../components/Waveform';
import { colors } from '../theme';
import { useSpeech } from '../useSpeech';

// A plain test page for useSpeech, shown only in development builds. It is not part of the design.
// It has no pitch, no questions and no scoring: it just shows what the speech layer is doing.
export function SpeechCheck({ onBack }: { onBack: () => void }) {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const s = useSpeech();
  const [copied, setCopied] = useState('');
  const running = s.state === 'starting' || s.state === 'listening' || s.state === 'restarting';

  // Two heavy taps 110 ms apart, like the interruption. Every press goes in the log. iOS says "done"
  // even if it swallowed the tap, so the log records what we asked for, and you note what you felt.
  const knock = async () => {
    s.mark('KNOCK', `pressed while ${s.state}, volume ${s.volume.toFixed(2)}`);
    const tap = (n: number) =>
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)
        .then(() => s.mark('KNOCK', `tap ${n} requested`))
        .catch((e) => s.mark('KNOCK', `tap ${n} failed: ${e instanceof Error ? e.message : String(e)}`));
    await tap(1);
    setTimeout(() => tap(2), 110);
  };

  // Text only, to the clipboard, on this phone. Nothing is sent anywhere.
  const copyLog = async () => {
    const log = s.getLog();
    await Clipboard.setStringAsync(log);
    setCopied(`Copied ${log.split('\n').length - 1} log lines`);
  };

  const label = { color: colors.muted, fontSize: 13, fontWeight: '600' as const };
  return (
    <ScrollView contentContainerStyle={{ gap: 14, paddingTop: 12, paddingBottom: 32 }}>
      <Txt style={{ fontSize: 24, fontWeight: '700' }}>Speech check</Txt>
      <Txt style={{ color: colors.muted }}>Development only. Speak, and watch.</Txt>

      <Button label={running ? 'Stop' : 'Start listening'} variant={running ? 'secondary' : 'primary'} onPress={running ? s.stop : s.start} />
      {__DEV__ && <Button label="Force restart" variant="secondary" disabled={s.state !== 'listening'} onPress={s.forceRestart} />}

      <View style={{ gap: 4 }}>
        <Txt style={label}>State</Txt>
        <Txt>
          {s.state} · {s.lang} · restarts {s.restarts}
        </Txt>
        <Txt style={{ color: colors.muted }}>gaps (ms): {s.gaps.length ? s.gaps.join(', ') : 'none'}</Txt>
        <Txt style={{ color: colors.muted }}>volume {s.volume.toFixed(2)}</Txt>
      </View>

      <Waveform mode="live" level={s.volume} active={s.state === 'listening'} height={64} barWidth={4} color={colors.amber} />

      {s.quiet && s.state === 'listening' && <Txt style={{ color: colors.amber }}>Quiet for a while. Say something when you are ready.</Txt>}

      {s.error && (
        <View style={{ gap: 4 }}>
          <Txt style={{ ...label, color: colors.amber }}>Error: {s.error.kind}</Txt>
          <Txt style={{ color: colors.muted }}>{s.error.message}</Txt>
        </View>
      )}

      <View style={{ gap: 4 }}>
        <Txt style={label}>Everything said, merged</Txt>
        <Txt style={{ minHeight: 22 }}>{s.text}</Txt>
      </View>

      <View style={{ gap: 4 }}>
        <Txt style={label}>Hearing now</Txt>
        <Txt style={{ color: colors.amber, minHeight: 22 }}>{s.live}</Txt>
      </View>

      <View style={{ gap: 4 }}>
        <Txt style={label}>Finished text ({s.finals.length})</Txt>
        {s.finals.map((t, i) => (
          <Txt key={i}>
            {i + 1}. {t}
          </Txt>
        ))}
      </View>

      <View style={{ gap: 6 }}>
        <Txt style={label}>Log</Txt>
        <Button label="Copy log" variant="secondary" onPress={copyLog} />
        <Txt style={{ color: colors.muted, fontSize: 13 }}>{copied || 'Every event, as text. Paste it into a message to me.'}</Txt>
      </View>

      <View style={{ gap: 6 }}>
        <Txt style={label}>Haptics while the microphone is open</Txt>
        <Button label="Knock, knock" variant="secondary" onPress={knock} />
        <Txt style={{ color: colors.muted, fontSize: 13 }}>Press it while listening. Two heavy taps should be felt.</Txt>
      </View>

      <Button label="Back" variant="ghost" onPress={onBack} />
    </ScrollView>
  );
}
