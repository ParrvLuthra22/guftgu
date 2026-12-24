import { ScrollView, View } from 'react-native';
import { todaysQuestion } from '../session';
import { colors } from '../theme';
import { Button, Heading, LinkButton, T, TopBar } from '../ui';

type Props = { onStart: () => void; onSetup: () => void; onHistory: () => void; onSpeechCheck?: () => void };

export function Home({ onStart, onSetup, onHistory, onSpeechCheck }: Props) {
  return (
    <>
      <TopBar left="Guftgu" right="History" onRight={onHistory} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', gap: 36 }} alwaysBounceVertical={false}>
        <View style={{ gap: 18 }}>
          <T style={{ color: colors.amber }}>Today's question</T>
          <Heading size={42}>{todaysQuestion}</Heading>
          <T style={{ color: colors.muted }}>You have 60 seconds to answer.</T>
        </View>
        <View style={{ gap: 6 }}>
          <Button label="Start" onPress={onStart} />
          <LinkButton label="Practise a full pitch" onPress={onSetup} />
          {__DEV__ && onSpeechCheck && <LinkButton label="Speech check (development)" onPress={onSpeechCheck} />}
        </View>
      </ScrollView>
    </>
  );
}
