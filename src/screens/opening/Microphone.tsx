import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Access, blockedMessage } from '../../access';
import { Button, RoundButton } from '../../components/Button';
import { Icon, IconName } from '../../components/icons';
import { Txt } from '../../components/Text';
import { checkAccess, requestAccess } from '../../permissions';
import { colors, space, type } from '../../theme';
import { useLatest } from '../../useLatest';

// Says plainly what the microphone is used for before the iPhone asks. These three promises must stay true:
// on-device speech recognition only, and no audio ever uploaded. If that changes, change this wording first.
const promises: { icon: IconName; title: string; body: string }[] = [
  { icon: 'mic', title: 'Only while you practise', body: 'The microphone is off the rest of the time.' },
  { icon: 'phone', title: 'Heard on your phone', body: 'Your speech becomes text here, not on a server.' },
  { icon: 'lines', title: 'Only the words are sent', body: 'AI reads your text to give feedback. It never gets the recording.' },
];

type Props = { onBack: () => void; onGranted: () => void; onDemo: () => void };

export function Microphone({ onBack, onGranted, onDemo }: Props) {
  const insets = useSafeAreaInsets();
  const [access, setAccess] = useState<Access>({ state: 'ask' });
  const [asking, setAsking] = useState(false);
  const granted = useLatest(onGranted);

  const apply = useCallback(
    (a: Access) => {
      setAccess(a);
      if (a.state === 'ready') granted.current();
    },
    [granted],
  );

  // Check on arrival, and again each time the app comes back to the front: the person may have
  // just switched the permissions on in Settings, and then there is nothing left to ask.
  useEffect(() => {
    let alive = true;
    const look = () => checkAccess().then((a) => alive && apply(a));
    look();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && look());
    return () => {
      alive = false;
      sub.remove();
    };
  }, [apply]);

  const blocked = access.state === 'blocked';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 5, paddingBottom: Math.max(32, insets.bottom), paddingHorizontal: space.openingMargin }}
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ marginLeft: -4 }}>
          <RoundButton label="Back" onPress={onBack}>
            <Icon name="back" size={22} color={colors.text} />
          </RoundButton>
        </View>

        <View style={{ marginTop: 54, rowGap: 40 }}>
          <Txt accessibilityRole="header" style={type.opening(34)}>
            {'Guftgu needs\nto hear you'}
          </Txt>
          <View style={{ rowGap: 28 }}>
            {promises.map((p) => (
              <View key={p.title} style={{ flexDirection: 'row', columnGap: 16, alignItems: 'flex-start' }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={p.icon} size={22} color={colors.amber} />
                </View>
                <View style={{ flex: 1, rowGap: 3, paddingTop: 1 }}>
                  <Txt style={type.bodyStrong}>{p.title}</Txt>
                  <Txt style={{ fontSize: 16, lineHeight: 22.4, color: colors.muted }}>{p.body}</Txt>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={{ flexGrow: 1, minHeight: 32 }} />

        {blocked ? (
          <View style={{ rowGap: 12 }}>
            <Txt accessibilityLiveRegion="polite" style={{ textAlign: 'center', fontSize: 16, lineHeight: 22, marginBottom: 6 }}>
              {blockedMessage(access.missing)}
            </Txt>
            <Button label="Open Settings" onPress={() => Linking.openSettings().catch(() => {})} />
            <Button variant="ghost" label="Try the demo" onPress={onDemo} />
          </View>
        ) : (
          <View style={{ rowGap: 18 }}>
            <Txt style={{ textAlign: 'center', fontSize: 15, color: colors.muted }}>Your iPhone will ask you twice.</Txt>
            <Button
              label="Continue"
              disabled={asking}
              onPress={async () => {
                setAsking(true);
                apply(await requestAccess());
                setAsking(false);
              }}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}
