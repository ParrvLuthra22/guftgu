import { InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, useFonts } from '@expo-google-fonts/instrument-sans';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Home } from './src/screens/Home';
import { History, Transcript, Verdict } from './src/screens/Review';
import { Setup } from './src/screens/Setup';
import { Talk } from './src/screens/Talk';
import { daily, Mode, pitch, Result, Script } from './src/session';
import { colors } from './src/theme';

type Screen = 'home' | 'setup' | 'talk' | 'verdict' | 'transcript' | 'history';

export default function App() {
  const [ready, failed] = useFonts({ InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold });
  const [screen, setScreen] = useState<Screen>('home');
  const [script, setScript] = useState<Script>(daily);
  const [mode, setMode] = useState<Mode>('direct');
  const [result, setResult] = useState<Result | null>(null);

  const start = (s: Script) => {
    setScript(s);
    setScreen('talk');
  };

  if (!ready && !failed) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <SafeAreaProvider style={{ backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, paddingHorizontal: 24, paddingBottom: 8 }}>
        {screen === 'home' && <Home onStart={() => start(daily)} onSetup={() => setScreen('setup')} onHistory={() => setScreen('history')} />}
        {screen === 'setup' && <Setup mode={mode} setMode={setMode} onStart={() => start(pitch)} onClose={() => setScreen('home')} />}
        {screen === 'talk' && (
          <Talk
            script={script}
            mode={script === daily ? 'direct' : mode}
            onEnd={(r) => {
              setResult({ script, ...r });
              setScreen('verdict');
            }}
          />
        )}
        {screen === 'verdict' && result && (
          <Verdict result={result} onClose={() => setScreen('home')} onTranscript={() => setScreen('transcript')} onAgain={() => start(result.script)} />
        )}
        {screen === 'transcript' && result && <Transcript result={result} onBack={() => setScreen('verdict')} onAgain={() => start(result.script)} />}
        {screen === 'history' && <History today={result} onClose={() => setScreen('home')} onOpen={() => setScreen('verdict')} />}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
