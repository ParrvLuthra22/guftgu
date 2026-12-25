import type { SpeechErrorKind } from './speechErrors';

// What the screen says when speech recognition cannot carry on, and what the person can do about it.
// Plain words, no error codes. Every notice has a way out.

export type NoticeAction =
  | 'settings' // open the iPhone Settings for Guftgu
  | 'demo' // try the labelled demo instead
  | 'resume' // listen again, keeping what was heard
  | 'transcript' // see what was heard so far
  | 'back'; // leave

export type Notice = { title: string; body: string; actions: NoticeAction[] };

export function noticeFor(kind: SpeechErrorKind, hasWords: boolean): Notice {
  const keep: NoticeAction[] = hasWords ? ['transcript'] : [];
  switch (kind) {
    case 'permission':
      return {
        title: "Guftgu can't hear you",
        body: 'The microphone or speech recognition is switched off for Guftgu. Turn both on in Settings, then come back.',
        actions: ['settings', 'demo', 'back'],
      };
    case 'on-device-unavailable':
    case 'language':
      return {
        title: "Speech isn't ready on this iPhone",
        body: "This iPhone doesn't have the offline English speech files. Guftgu never sends your voice away, so it can't listen without them.",
        actions: ['demo', 'back'],
      };
    case 'service':
      return {
        title: 'Dictation is switched off',
        body: 'Turn on Dictation in Settings, under General and Keyboard. Guftgu uses it to turn your voice into text on the phone.',
        actions: ['settings', 'demo', 'back'],
      };
    case 'interrupted':
      return {
        title: 'Something took the microphone',
        body: hasWords ? 'A call, Siri or an alarm cut in. What you said so far is kept.' : 'A call, Siri or an alarm cut in.',
        actions: ['resume', ...keep, 'back'],
      };
    case 'audio':
      return {
        title: 'The microphone stopped',
        body: hasWords ? 'The iPhone could not keep it open. What you said so far is kept.' : 'The iPhone could not keep it open. Check that nothing else is using it.',
        actions: ['resume', ...keep, 'back'],
      };
    case 'restart-limit':
      return {
        title: 'Listening kept stopping',
        body: hasWords ? 'Guftgu stopped trying after too many stops in a row. What you said so far is kept.' : 'Guftgu stopped trying after too many stops in a row.',
        actions: ['resume', ...keep, 'back'],
      };
    default:
      return {
        title: 'Something went wrong',
        body: hasWords ? 'Listening stopped. What you said so far is kept.' : 'Listening stopped.',
        actions: ['resume', ...keep, 'back'],
      };
  }
}
