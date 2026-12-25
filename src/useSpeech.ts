import { ExpoSpeechRecognitionModule as Speech, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useCallback, useEffect, useRef, useState } from 'react';
import { allowHapticsDuringRecording } from '../modules/guftgu-audio';
import { classifyError, nextRestart, noRestarts, normaliseVolume, RestartHistory, SpeechError } from './speechErrors';
import { useLatest } from './useLatest';

// Live speech to text, on the phone only. This hook is the one place that talks to the speech library.
// It gives screens plain values (text, volume, state, errors) and hides the awkward parts:
//   - iOS ends a recognition task about every minute, so we start a new one straight away
//   - errors arrive as strings, so we turn them into typed ones
//   - each restart leaves a gap in the audio, so we measure every gap
// It never asks for permission (the microphone screen does that) and never sends audio anywhere:
// requiresOnDeviceRecognition is always on, and iOS answers "not-allowed" instead of using the network.

export type SpeechState =
  | 'idle' // nothing started yet
  | 'starting' // start() called, microphone not open yet
  | 'listening'
  | 'restarting' // between two recognition tasks
  | 'stopped' // you stopped it
  | 'failed'; // see `error`

// One piece of text from the recogniser. `run` says which recognition task it came from: text is
// cumulative inside a run and starts again from nothing in the next one.
export type SpeechResult = { text: string; isFinal: boolean; run: number };

const FIRST_LANG = 'en-IN'; // an Indian speaker's accent, if the phone has that offline model
const FALLBACK_LANG = 'en-US'; // used once if it does not. Never a network fallback.
const QUIET_MS = 8000; // this long with no words and no loud sound counts as quiet
const LOUD = 0.3; // volume (0 to 1) that counts as "someone is talking"

export function useSpeech(options: { onResult?: (r: SpeechResult) => void } = {}) {
  const [state, setState] = useState<SpeechState>('idle');
  const [lang, setLang] = useState(FIRST_LANG);
  const [live, setLive] = useState(''); // what the current task has heard so far, still changing
  const [finals, setFinals] = useState<string[]>([]); // text the recogniser has finished with
  const [volume, setVolume] = useState(0); // 0 to 1
  const [error, setError] = useState<SpeechError | null>(null);
  const [restarts, setRestarts] = useState(0);
  const [gaps, setGaps] = useState<number[]>([]); // ms with no microphone, one per restart
  const [quiet, setQuiet] = useState(false);

  const onResult = useLatest(options.onResult);

  // Everything below changes without needing a redraw, and handlers must always see the newest value.
  const wanted = useRef(false); // you want it listening
  const fatal = useRef(false);
  const history = useRef<RestartHistory>(noRestarts);
  const langRef = useRef(FIRST_LANG);
  const triedFallback = useRef(false);
  const fallbackPending = useRef(false);
  const run = useRef(0);
  const runStart = useRef(0);
  const liveText = useRef('');
  const lastEnd = useRef<number | null>(null);
  const beginTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const quietTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastVolume = useRef(0);

  const poke = useCallback(() => {
    clearTimeout(quietTimer.current);
    setQuiet(false);
    quietTimer.current = setTimeout(() => setQuiet(true), QUIET_MS);
  }, []);
  const stopQuiet = useCallback(() => {
    clearTimeout(quietTimer.current);
    setQuiet(false);
  }, []);

  const begin = useCallback(() => {
    Speech.start({
      lang: langRef.current,
      interimResults: true,
      continuous: true,
      requiresOnDeviceRecognition: true,
      addsPunctuation: false,
      volumeChangeEventOptions: { enabled: true, intervalMillis: 100 },
    });
  }, []);

  const scheduleBegin = useCallback(
    (delayMs: number) => {
      clearTimeout(beginTimer.current);
      beginTimer.current = setTimeout(() => {
        if (wanted.current && !fatal.current) begin();
      }, delayMs);
    },
    [begin],
  );

  const fail = useCallback(
    (e: SpeechError) => {
      fatal.current = true;
      wanted.current = false;
      clearTimeout(beginTimer.current);
      stopQuiet();
      setError(e);
      setState('failed');
    },
    [stopQuiet],
  );

  const commit = useCallback(
    (text: string) => {
      liveText.current = '';
      setLive('');
      if (text.trim()) setFinals((f) => [...f, text]);
    },
    [],
  );

  useSpeechRecognitionEvent('start', () => {
    if (fatal.current || !wanted.current) return; // you pressed stop before it finished opening
    setState('listening');
    poke();
  });

  useSpeechRecognitionEvent('audiostart', () => {
    // The microphone session is live (again). iOS mutes haptics while recording unless told not to,
    // and the setting can be lost whenever the session is rebuilt, so it is re-applied on every start.
    allowHapticsDuringRecording().then((r) => {
      if (!r.ok) console.warn('[speech] could not keep haptics on while recording:', r.reason);
    });
    runStart.current = Date.now();
    run.current += 1;
    if (lastEnd.current !== null) {
      const gap = Date.now() - lastEnd.current;
      lastEnd.current = null;
      setGaps((g) => [...g, gap]);
    }
  });

  useSpeechRecognitionEvent('audioend', () => {
    lastEnd.current = Date.now();
  });

  useSpeechRecognitionEvent('result', (e) => {
    const text = e.results[0]?.transcript ?? '';
    if (text !== liveText.current) poke();
    onResult.current?.({ text, isFinal: e.isFinal, run: run.current });
    if (e.isFinal) {
      commit(text);
    } else {
      liveText.current = text;
      setLive(text);
    }
  });

  useSpeechRecognitionEvent('volumechange', (e) => {
    const v = normaliseVolume(e.value);
    if (Math.abs(v - lastVolume.current) > 0.02) {
      lastVolume.current = v;
      setVolume(v);
    }
    if (v > LOUD) poke();
  });

  useSpeechRecognitionEvent('error', (e) => {
    const err = classifyError(e.error, e.message);
    if (!err) return;
    // No offline model for en-IN? Try en-US offline, once. Still never the network.
    if ((err.kind === 'on-device-unavailable' || err.kind === 'language') && !triedFallback.current && wanted.current) {
      triedFallback.current = true;
      fallbackPending.current = true;
      langRef.current = FALLBACK_LANG;
      setLang(FALLBACK_LANG);
      scheduleBegin(150);
      return;
    }
    if (err.fatal) fail(err);
  });

  useSpeechRecognitionEvent('end', () => {
    if (lastEnd.current === null) lastEnd.current = Date.now();
    // Words the recogniser never finalised are kept, not dropped.
    if (liveText.current.trim()) commit(liveText.current);
    if (fatal.current) return;
    if (fallbackPending.current) {
      fallbackPending.current = false; // the language retry is already scheduled
      return;
    }
    if (!wanted.current) {
      stopQuiet();
      setState('stopped');
      return;
    }
    const ranMs = runStart.current ? Date.now() - runStart.current : 0;
    const next = nextRestart(history.current, ranMs);
    if (!next) {
      fail({ kind: 'restart-limit', message: 'Speech recognition kept stopping.', fatal: true });
      return;
    }
    history.current = next.history;
    setRestarts(next.history.restarts);
    setState('restarting');
    scheduleBegin(next.delayMs);
  });

  const start = useCallback(() => {
    clearTimeout(beginTimer.current);
    wanted.current = true;
    fatal.current = false;
    history.current = noRestarts;
    triedFallback.current = false;
    fallbackPending.current = false;
    langRef.current = FIRST_LANG;
    run.current = 0;
    runStart.current = 0;
    liveText.current = '';
    lastEnd.current = null;
    lastVolume.current = 0;
    setLang(FIRST_LANG);
    setLive('');
    setFinals([]);
    setVolume(0);
    setError(null);
    setRestarts(0);
    setGaps([]);
    setState('starting');
    begin();
  }, [begin]);

  const stop = useCallback(() => {
    wanted.current = false;
    clearTimeout(beginTimer.current);
    stopQuiet();
    setVolume(0);
    // Mid-restart there is nothing running to stop, and no "end" will come.
    setState((s) => (s === 'restarting' || s === 'starting' ? 'stopped' : s));
    Speech.stop(); // the last words arrive as a final result, then "end"
  }, [stopQuiet]);

  useEffect(
    () => () => {
      wanted.current = false;
      clearTimeout(beginTimer.current);
      clearTimeout(quietTimer.current);
      Speech.abort();
    },
    [],
  );

  return { state, lang, live, finals, volume, error, restarts, gaps, quiet, start, stop };
}
