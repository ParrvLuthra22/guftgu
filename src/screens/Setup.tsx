import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Mode, modes } from '../session';
import { colors, fonts } from '../theme';
import { Button, Heading, LinkButton, Rule, T, TopBar } from '../ui';

type Props = { mode: Mode; setMode: (m: Mode) => void; onStart: () => void; onDemo: () => void; onClose: () => void };

export function Setup({ mode, setMode, onStart, onDemo, onClose }: Props) {
  const [text, setText] = useState('An app for booking small events near you.');
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <TopBar left="Full pitch" right="Close" onRight={onClose} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', gap: 32, paddingTop: 28 }}
      >
        <View style={{ gap: 32 }}>
          <Heading size={38}>How tough should it be?</Heading>
          <View accessibilityRole="radiogroup">
            {modes.map((m) => {
              const on = m.id === mode;
              return (
                <Rule key={m.id}>
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setMode(m.id);
                    }}
                    style={{ minHeight: 76, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                  >
                    <View style={{ gap: 4 }}>
                      <T style={{ fontFamily: fonts.medium, fontSize: 20, color: on ? colors.text : colors.muted }}>{m.name}</T>
                      <T style={{ fontSize: 16, color: colors.muted }}>{m.note}</T>
                    </View>
                    <View style={{ width: 10, height: 10, borderRadius: 5, marginRight: 6, backgroundColor: on ? colors.amber : 'transparent' }} />
                  </Pressable>
                </Rule>
              );
            })}
          </View>
          <View style={{ gap: 12 }}>
            <T style={{ color: colors.muted }}>What are you pitching?</T>
            <TextInput
              accessibilityLabel="What are you pitching?"
              value={text}
              onChangeText={setText}
              multiline
              maxFontSizeMultiplier={1.3}
              selectionColor={colors.amber}
              keyboardAppearance="dark"
              style={{
                minHeight: 92, padding: 18, paddingTop: 16, borderRadius: 20, backgroundColor: colors.surface,
                color: colors.text, fontFamily: fonts.regular, fontSize: 17, lineHeight: 24, textAlignVertical: 'top',
              }}
            />
          </View>
        </View>
        <View style={{ gap: 6 }}>
          <Button label="Start" onPress={onStart} />
          <LinkButton label="Try the demo" onPress={onDemo} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
