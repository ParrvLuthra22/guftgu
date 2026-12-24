// The rules around speech recognition that do not need a phone to check:
// what an error from the speech library means, when to restart, and how loud "loud" is.
// Kept apart from useSpeech.ts so they can be tested with plain `node --test`.

export type SpeechErrorKind =
  | 'permission' // microphone or speech recognition is switched off for the app
  | 'on-device-unavailable' // the phone has no offline model for this language
  | 'language' // the language is not supported at all
  | 'service' // Dictation or Siri is off, or the offline model is not installed
  | 'interrupted' // a call, Siri or an alarm took the microphone
  | 'audio' // the microphone itself failed (busy, unplugged, route changed)
  | 'restart-limit' // it kept stopping, so we stopped trying
  | 'unknown';

export type SpeechError = {
  kind: SpeechErrorKind;
  message: string; // the library's own text, for the log. Show people our copy, not this.
  fatal: boolean; // true: stop listening. false: carry on, the normal restart will handle it.
};

// What the library sends us: { error: code, message }. Codes are its own, not Apple's.
export function classifyError(code: string, message: string): SpeechError | null {
  const fatal = (kind: SpeechErrorKind): SpeechError => ({ kind, message, fatal: true });
  const soft = (kind: SpeechErrorKind): SpeechError => ({ kind, message, fatal: false });
  switch (code) {
    case 'aborted': // we asked it to stop
    case 'no-speech': // silence is normal, not a failure
      return null;
    case 'not-allowed':
      // Same code for two different problems. The message tells them apart.
      return /on-device recognition is unavailable/i.test(message) ? fatal('on-device-unavailable') : fatal('permission');
    case 'language-not-supported':
      return fatal('language');
    case 'service-not-allowed':
      return fatal('service');
    case 'interrupted':
      return fatal('interrupted');
    case 'audio-capture':
      return fatal('audio');
    case 'busy': // an earlier recognition had not finished closing. A short wait fixes it.
    case 'network': // the speech process dropped its connection. Restarting reconnects.
      return soft('audio');
    default:
      return soft('unknown');
  }
}

// iOS ends a recognition task about once a minute, or when it hears a long silence. We start a new
// one straight away. These limits stop a broken situation from restarting forever.
export const MAX_RESTARTS = 8; // per session: a 3 minute pitch needs about 3
export const MAX_QUICK_RESTARTS = 3; // in a row, each after a run shorter than QUICK_RUN_MS
export const QUICK_RUN_MS = 2000;

export type RestartHistory = { restarts: number; quick: number };
export const noRestarts: RestartHistory = { restarts: 0, quick: 0 };

// The task just ended after `ranMs`. Returns what to do next, or null to give up.
export function nextRestart(h: RestartHistory, ranMs: number): { delayMs: number; history: RestartHistory } | null {
  if (h.restarts >= MAX_RESTARTS) return null;
  const quick = ranMs < QUICK_RUN_MS ? h.quick + 1 : 0;
  if (quick > MAX_QUICK_RESTARTS) return null;
  // The first restart is as fast as it can be, because every millisecond is a gap in the transcript.
  const delayMs = quick === 0 ? 0 : 250 * quick;
  return { delayMs, history: { restarts: h.restarts + 1, quick } };
}

// The library reports -2 to 10, where anything below 0 is inaudible. We want 0 to 1.
export function normaliseVolume(v: number): number {
  if (!Number.isFinite(v) || v <= 0) return 0;
  return Math.min(1, v / 10);
}
