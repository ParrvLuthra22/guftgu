import { ExpoSpeechRecognitionModule as Speech, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useCallback, useEffect, useRef, useState } from 'react';
import { allowHapticsDuringRecording } from '../modules/guftgu-audio';
import { classifyError, nextRestart, noRestarts, normaliseVolume, RestartHistory, SpeechError } from './speechErrors';
import { formatLog, LogEntry, LogKind, MAX_LOG_ENTRIES } from './speechLog';
import { empty, fullText, onEnd, onResult as onResult_, Transcript } from './transcript';
import { useLatest } from './useLatest';

// Live speech to text, on the phone only. This hook is the one place that talks to the speech library.
// It gives screens plain values (text, volume, state, errors) and hides the awkward parts:
//   - iOS ends a recognition task about every minute, so we start a new one straight away
//   - errors arrive as strings, so we turn them into typed ones
//   - each restart leaves a gap in the audio, so we measure every gap
//   - interim, final and end-of-task text arrive separately, so transcript.ts merges them without
//     losing or doubling a word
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
  const [transcript, setTranscript] = useState<Transcript>(empty); // merged text, see transcript.ts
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
  const merged = useRef<Transcript>(empty); // the same transcript, readable inside event handlers
  const startedAt = useRef(0);
  const entries = useRef<LogEntry[]>([]);
  const lastEnd = useRef<number | null>(null);
  const beginTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const quietTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stopWaiters = useRef<(() => void)[]>([]);
  const lastVolume = useRef(0);

  // Development builds only: a text record of every event, for the "Copy log" button.
  const record = useCallback((kind: LogKind, text?: string, note?: string) => {
    if (!__DEV__) return;
    if (entries.current.length >= MAX_LOG_ENTRIES) entries.current.shift();
    entries.current.push({ at: Date.now(), kind, run: run.current, text, note });
  }, []);

  const apply = useCallback(
    (step: { state: Transcript; note?: string }) => {
      merged.current = step.state;
      setTranscript(step.state);
      if (step.note) record('MERGE', undefined, step.note);
    },
    [record],
  );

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

  useSpeechRecognitionEvent('start', () => {
    if (fatal.current || !wanted.current) return; // you pressed stop before it finished opening
    setState('listening');
    poke();
  });

  useSpeechRecognitionEvent('audiostart', () => {
    // The microphone session is live (again). iOS mutes haptics while recording unless told not to,
    // and the setting can be lost whenever the session is rebuilt, so it is re-applied on every start.
    allowHapticsDuringRecording().then((r) => {
      record('HAPTICS', undefined, r.ok ? 'kept on while recording' : `NOT kept on: ${r.reason}`);
      if (!r.ok) console.warn('[speech] could not keep haptics on while recording:', r.reason);
    });
    runStart.current = Date.now();
    run.current += 1;
    record('AUDIO', undefined, 'microphone open');
    if (lastEnd.current !== null) {
      const gap = Date.now() - lastEnd.current;
      lastEnd.current = null;
      setGaps((g) => [...g, gap]);
      record('GAP', undefined, `${gap} ms without a microphone`);
    }
  });

  useSpeechRecognitionEvent('audioend', () => {
    lastEnd.current = Date.now();
  });

  useSpeechRecognitionEvent('result', (e) => {
    const text = e.results[0]?.transcript ?? '';
    const startMs = e.results[0]?.segments?.[0]?.startTimeMillis;
    if (text !== merged.current.live) poke();
    record(e.isFinal ? 'FINAL' : 'LIVE', text, startMs === undefined ? undefined : `starts ${Math.round(startMs)} ms into the audio`);
    onResult.current?.({ text, isFinal: e.isFinal, run: run.current });
    apply(onResult_(merged.current, { run: run.current, text, isFinal: e.isFinal, at: Date.now(), startMs }));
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
    record('ERROR', undefined, `${e.error}: ${e.message}${err ? '' : ' (ignored)'}`);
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
    record('END');
    // Words the recogniser never finalised are kept, not dropped.
    apply(onEnd(merged.current, run.current));
    if (fatal.current) return;
    if (fallbackPending.current) {
      fallbackPending.current = false; // the language retry is already scheduled
      return;
    }
    if (!wanted.current) {
      stopQuiet();
      setState('stopped');
      stopWaiters.current.splice(0).forEach((done) => done());
      return;
    }
    const ranMs = runStart.current ? Date.now() - runStart.current : 0;
    const next = nextRestart(history.current, ranMs);
    if (!next) {
      fail({ kind: 'restart-limit', message: 'Speech recognition kept stopping.', fatal: true });
      return;
    }
    history.current = next.history;
    record('RESTART', undefined, `#${next.history.restarts} after a ${ranMs} ms run, waiting ${next.delayMs} ms`);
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
    merged.current = empty;
    lastEnd.current = null;
    lastVolume.current = 0;
    startedAt.current = Date.now();
    entries.current = [];
    record('START', undefined, `${FIRST_LANG}, on-device only`);
    setLang(FIRST_LANG);
    setTranscript(empty);
    setVolume(0);
    setError(null);
    setRestarts(0);
    setGaps([]);
    setState('starting');
    begin();
  }, [begin, record]);

  // Development tool. Ends the current recognition task the way iOS does when it finishes one (a
  // final result, then "end") while you stay "wanted", so the normal restart path takes over.
  const forceRestart = useCallback(() => {
    if (!wanted.current || fatal.current) return;
    record('FORCE', undefined, 'forced restart: stopping this task, you stay in listening mode');
    Speech.stop();
  }, [record]);

  // Starts listening again after a pause or a problem, keeping everything heard so far.
  const resume = useCallback(() => {
    clearTimeout(beginTimer.current);
    wanted.current = true;
    fatal.current = false;
    history.current = noRestarts; // a fresh allowance of restarts
    lastEnd.current = null; // a pause is not a restart gap
    record('START', undefined, 'resumed');
    setError(null);
    setRestarts(0);
    setState('starting');
    begin();
  }, [begin, record]);

  const getText = useCallback(() => fullText(merged.current), []);

  // Lets a screen write its own line in the log (for example a button press).
  const mark = useCallback((kind: LogKind, note: string) => record(kind, undefined, note), [record]);

  const stop = useCallback(() => {
    wanted.current = false;
    record('STOP', undefined, 'you pressed stop');
    clearTimeout(beginTimer.current);
    stopQuiet();
    setVolume(0);
    // Mid-restart there is nothing running to stop, and no "end" will come.
    setState((s) => (s === 'restarting' || s === 'starting' ? 'stopped' : s));
    Speech.stop(); // the last words arrive as a final result, then "end"
  }, [stopQuiet, record]);

  // Stops, and resolves once the last words have arrived (or after 1.5 s, whichever is first), so the
  // caller can read the finished transcript.
  const stopAndWait = useCallback(
    () =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 1500);
        stopWaiters.current.push(() => {
          clearTimeout(timer);
          resolve();
        });
        stop();
      }),
    [stop],
  );

  useEffect(
    () => () => {
      wanted.current = false;
      clearTimeout(beginTimer.current);
      clearTimeout(quietTimer.current);
      Speech.abort();
    },
    [],
  );

  // The whole log as text, for "Copy log". Empty outside development builds.
  const getLog = useCallback(
    () => (__DEV__ ? formatLog(entries.current, startedAt.current, `Guftgu speech log, started ${new Date(startedAt.current).toISOString()}`) : ''),
    [],
  );

  return {
    state,
    lang,
    text: fullText(transcript), // everything said, merged
    live: transcript.live, // the part still changing
    finals: transcript.pieces.map((p) => p.text), // the finished parts
    volume,
    error,
    restarts,
    gaps,
    quiet,
    start,
    stop,
    stopAndWait,
    resume,
    getText,
    forceRestart,
    mark,
    getLog,
  };
}
