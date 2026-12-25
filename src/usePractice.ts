import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';
import { Mode, patience } from './session';
import { noticeFor } from './speechCopy';
import { useLatest } from './useLatest';
import { useSpeech } from './useSpeech';
import { Hit, newWatch, tick, Watch } from './vague';

// One live practice session. This is the chain from your voice to the interruption:
//
//   useSpeech   your voice becomes text, on the phone
//   transcript  interim, final and end-of-task text become one transcript
//   vague.ts    reads the latest transcript and says whether to cut in, and when
//   this file   keeps the session clock, calls vague.ts on every change and on its timer, and
//               when it says "fire" raises the sheet, taps the haptics and announces it
//
// A session lives as long as the screen that uses this hook. A new session is a new screen, so
// nothing carries over: the transcript, the clock and the "already interrupted" flag all start empty.

export type Interruption = {
  said: string; // the words you actually said
  question: string;
  demand: string;
  atMs: number; // session time when it fired
  wordsBefore: number; // how many words you had said by then
};

export type PracticeResult = {
  text: string;
  elapsedMs: number;
  interruption: Interruption | null;
  log: string; // development builds only, empty otherwise
};

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const ANSWER_WORDS = 3; // this many new words after the question count as an answer

export function usePractice(mode: Mode) {
  const speech = useSpeech();
  const running = speech.state === 'starting' || speech.state === 'listening' || speech.state === 'restarting';
  const runningRef = useLatest(running);
  const modeRef = useLatest(mode);

  // ---- The session clock: counts only while the microphone is open, so a pause does not use up
  // ---- the grace period or the patience delay.
  const [elapsedMs, setElapsedMs] = useState(0);
  const banked = useRef(0);
  const since = useRef<number | null>(null);
  const clockNow = useCallback(() => banked.current + (since.current === null ? 0 : Date.now() - since.current), []);
  useEffect(() => {
    if (!running) return;
    since.current = Date.now();
    const id = setInterval(() => setElapsedMs(clockNow()), 250);
    return () => {
      clearInterval(id);
      banked.current = clockNow();
      since.current = null;
      setElapsedMs(banked.current);
    };
  }, [running, clockNow]);

  // ---- The interruption -----------------------------------------------------------------------
  const watch = useRef<Watch>(newWatch());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const evaluateAgain = useRef<() => void>(() => {}); // lets the timer call the newest evaluate
  const [interruption, setInterruption] = useState<Interruption | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { mark, getText } = speech;

  const fire = useCallback(
    (hit: Hit, at: number) => {
      setInterruption({ said: hit.said, question: hit.question, demand: hit.demand, atMs: at, wordsBefore: words(getText()) });
      setSheetOpen(true);
      mark('FIRED', `"${hit.said}" (${hit.id}) at ${at} ms of the session`);
      // Two heavy knocks, 110 ms apart, as the sheet starts to rise.
      const knock = (n: number) => {
        mark('HAPTIC', `heavy tap ${n} requested`);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch((e) => mark('HAPTIC', `tap ${n} failed: ${e instanceof Error ? e.message : String(e)}`));
      };
      knock(1);
      setTimeout(() => knock(2), 110);
      AccessibilityInfo.announceForAccessibility(`${hit.question} ${hit.demand}`);
    },
    [mark, getText],
  );

  // Asks vague.ts what to do, using the newest text, and sets a timer for when it wants to be asked again.
  const evaluate = useCallback(() => {
    clearTimeout(timer.current);
    if (!runningRef.current) return;
    const t = clockNow();
    const r = tick(watch.current, t, getText(), patience[modeRef.current]);
    watch.current = r.watch;
    if (r.heard) mark('HEARD', `"${r.heard.said}" (${r.heard.id}) at ${t} ms of the session`);
    if (r.fire) return fire(r.fire, t);
    if (r.nextAt !== undefined) timer.current = setTimeout(() => evaluateAgain.current(), Math.max(0, r.nextAt - clockNow()) + 5);
  }, [runningRef, modeRef, clockNow, getText, mark, fire]);

  // Every time the words change, and whenever the mic opens or closes.
  useEffect(() => {
    evaluateAgain.current = evaluate;
    evaluate();
    return () => clearTimeout(timer.current);
  }, [speech.text, running, evaluate]);

  // ---- Controls -----------------------------------------------------------------------------
  const [pausedBy, setPausedBy] = useState<'you' | 'away' | null>(null);
  const { start, stop, resume: resumeSpeech, stopAndWait } = speech;

  useEffect(() => {
    start(); // you pressed "Tap and talk" to get here, so this is the moment to open the microphone
  }, [start]);

  // The microphone closes when the app goes to the background. You come back to a paused screen.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active' && runningRef.current) {
        stop();
        setPausedBy('away');
      }
    });
    return () => sub.remove();
  }, [stop, runningRef]);

  const pause = useCallback(() => {
    setPausedBy('you');
    stop();
  }, [stop]);
  const resume = useCallback(() => {
    setPausedBy(null);
    resumeSpeech();
  }, [resumeSpeech]);

  const interruptionRef = useLatest(interruption);
  const finish = useCallback(async (): Promise<PracticeResult> => {
    clearTimeout(timer.current);
    await stopAndWait();
    return { text: getText(), elapsedMs: clockNow(), interruption: interruptionRef.current, log: speech.getLog() };
  }, [stopAndWait, getText, clockNow, interruptionRef, speech]);

  const dismiss = useCallback(() => setSheetOpen(false), []);
  const answered = interruption ? words(speech.text) - interruption.wordsBefore >= ANSWER_WORDS : false;

  return {
    // What is happening
    state: speech.state,
    running,
    paused: !running && speech.state === 'stopped' && !speech.error,
    pausedBy,
    elapsedMs,
    // What is being said
    text: speech.text,
    live: speech.live,
    finals: speech.finals,
    volume: speech.volume,
    quiet: speech.quiet,
    // The interruption
    interruption,
    sheetOpen,
    answered,
    dismiss,
    // When speech cannot carry on
    notice: speech.error ? noticeFor(speech.error.kind, words(speech.text) > 0) : null,
    // Controls
    pause,
    resume,
    finish,
  };
}
