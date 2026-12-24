// Decides what the microphone screen should say. No native code in here, so it can be tested on the Mac.

export type Grant = {
  granted: boolean;
  denied: boolean; // the person said no (or the device forbids it). "Not asked yet" is not denied.
};

export type Missing = 'microphone' | 'speech recognition';

export type Access =
  | { state: 'ready' } // both allowed: skip the microphone screen
  | { state: 'ask' } // nothing refused yet: explain, then let the iPhone ask
  | { state: 'blocked'; missing: Missing[] }; // something was refused: only Settings can fix it

export function judgeAccess(mic: Grant, speech: Grant): Access {
  if (mic.granted && speech.granted) return { state: 'ready' };
  const missing: Missing[] = [];
  if (mic.denied) missing.push('microphone');
  if (speech.denied) missing.push('speech recognition');
  return missing.length ? { state: 'blocked', missing } : { state: 'ask' };
}

// Says which permission is off, in plain words, and what to do about it.
export function blockedMessage(missing: Missing[]): string {
  const what = missing.join(' and ');
  const verb = missing.length > 1 ? 'are' : 'is';
  const first = what.charAt(0).toUpperCase() + what.slice(1);
  return `${first} ${verb} off for Guftgu, so it can't hear you. Turn ${missing.length > 1 ? 'them' : 'it'} on in Settings, or try the demo.`;
}
