import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Txt } from '../components/Text';
import { colors, space, type } from '../theme';
import { PracticeResult } from '../usePractice';

// After a live session: only what was measured. The words the phone heard, and how long you spoke.
// No score, no verdict, no "better answer": nothing here can judge yet, and nothing is made up.

const mmss = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

type Props = { result: PracticeResult; onAgain: () => void; onDone: () => void };

export function LiveResult({ result, onAgain, onDone }: Props) {
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState(false);
  const text = result.text.trim();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 16, paddingHorizontal: space.margin, paddingBottom: Math.max(insets.bottom, 16) }}>
      <View style={{ rowGap: 6 }}>
        <Txt accessibilityRole="header" style={type.screenTitle}>
          Your pitch
        </Txt>
        <Txt style={{ color: colors.muted, fontSize: 16, ...type.tabular }}>{mmss(result.elapsedMs)} spoken</Txt>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingVertical: 24 }} showsVerticalScrollIndicator={false}>
        {text ? (
          <Txt selectable style={{ fontSize: 20, lineHeight: 29 }}>
            {text}
          </Txt>
        ) : (
          <Txt style={{ color: colors.muted, fontSize: 17, lineHeight: 24 }}>Nothing was heard. Check the microphone and try again.</Txt>
        )}
      </ScrollView>

      <View style={{ rowGap: 6 }}>
        {__DEV__ && !!result.log && (
          <Button
            label={copied ? 'Log copied' : 'Copy log (development)'}
            variant="secondary"
            onPress={async () => {
              await Clipboard.setStringAsync(result.log);
              setCopied(true);
            }}
          />
        )}
        <Button label="Practise again" onPress={onAgain} />
        <Button label="Done" variant="ghost" onPress={onDone} />
      </View>
    </View>
  );
}
