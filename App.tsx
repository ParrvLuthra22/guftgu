import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Enter } from './src/components/Enter';
import { Txt } from './src/components/Text';
import { markOpeningDone, readOpeningDone } from './src/opening';
import { checkAccess } from './src/permissions';
import { Home } from './src/screens/Home';
import { Ask } from './src/screens/opening/Ask';
import { Launch } from './src/screens/opening/Launch';
import { Microphone } from './src/screens/opening/Microphone';
import { Moment } from './src/screens/opening/Moment';
import { History, Transcript, Verdict } from './src/screens/Review';
import { Setup } from './src/screens/Setup';
import { SpeechCheck } from './src/screens/SpeechCheck';
import { Talk } from './src/screens/Talk';
import { daily, Mode, pitch, Result, Script } from './src/session';
import { colors } from './src/theme';

// Keep the system launch screen up until we know whether this is the first run.
SplashScreen.preventAutoHideAsync().catch(() => {});

type Opening = 'launch' | 'moment' | 'ask' | 'microphone';
type Screen = Opening | 'speechcheck' | 'home' | 'setup' | 'talk' | 'verdict' | 'transcript' | 'history';
const isOpening = (s: Screen): s is Opening => s === 'launch' || s === 'moment' || s === 'ask' || s === 'microphone';

export default function App() {
  return (
    <SafeAreaProvider style={{ backgroundColor: colors.bg }}>
      <Root />
    </SafeAreaProvider>
  );
}

function Root() {
  const insets = useSafeAreaInsets();
  const [screen, setScreen] = useState<Screen>('launch');
  const [firstRun, setFirstRun] = useState<boolean | null>(null); // null until storage answers
  const [launchUnder, setLaunchUnder] = useState(false); // keeps the launch picture behind the next screen while it fades in
  const [script, setScript] = useState<Script>(daily);
  const [mode, setMode] = useState<Mode>('direct');
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    readOpeningDone().then((done) => setFirstRun(!done));
  }, []);

  const go = (next: Screen) => {
    if (screen === 'launch') setLaunchUnder(true);
    setScreen(next);
  };

  const start = (s: Script) => {
    setScript(s);
    go('talk');
  };

  // The practising screen is not built yet, so for now finishing the opening lands on Home.
  const finishOpening = (next: Screen = 'home') => {
    markOpeningDone();
    go(next);
  };

  const tapAndTalk = async () => {
    const access = await checkAccess();
    if (access.state === 'ready') finishOpening();
    else go('microphone'); // either ask for permission, or explain why it was refused
  };

  const showLaunch = firstRun !== null && (screen === 'launch' || launchUnder);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={screen === 'launch' ? 'dark' : 'light'} />

      {showLaunch && (
        <Launch
          grow={firstRun === true}
          onShown={() => SplashScreen.hideAsync().catch(() => {})}
          onDone={() => go(firstRun ? 'moment' : 'home')}
        />
      )}

      {screen !== 'launch' && (
        // Opening screens each fade in. The rest of the app fades in once, when you arrive from the opening.
        <Enter key={isOpening(screen) ? screen : 'app'} onEntered={() => setLaunchUnder(false)}>
          {screen === 'moment' && <Moment onNext={() => go('ask')} />}
          {screen === 'ask' && <Ask onTalk={tapAndTalk} onLook={() => finishOpening()} />}
          {screen === 'microphone' && (
            <Microphone
              onBack={() => go('ask')}
              onGranted={() => finishOpening()}
              onDemo={() => {
                markOpeningDone();
                start(daily);
              }}
            />
          )}

          {!isOpening(screen) && (
            <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, paddingHorizontal: 24, paddingBottom: 8 }}>
              {screen === 'home' && <Home onStart={() => start(daily)} onSetup={() => setScreen('setup')} onHistory={() => setScreen('history')} onSpeechCheck={() => setScreen('speechcheck')} />}
              {screen === 'speechcheck' && <SpeechCheck onBack={() => setScreen('home')} />}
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
          )}
        </Enter>
      )}

      {/* Everything the Talk screen plays today is scripted, so it says so. */}
      {screen === 'talk' && (
        <Txt
          accessibilityLabel="Demo mode"
          style={{ position: 'absolute', top: insets.top + 17, left: 0, right: 0, textAlign: 'center', fontSize: 13, fontWeight: '600', color: colors.muted }}
          pointerEvents="none"
        >
          Demo
        </Txt>
      )}
    </View>
  );
}
