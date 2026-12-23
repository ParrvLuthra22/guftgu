export type Mode = 'gentle' | 'direct' | 'relentless';

export type Script = {
  seconds: number;
  earlier: string; // fades to grey once spoken
  vague: string; // the sentence that gets interrupted
  weak: string; // the exact phrase inside `vague` that triggers it
  question: string;
  demand: string;
  reply: string;
  replyWeak: string;
  verdict: string;
  weakest: string;
  note: string;
  replyNote: string;
  better: string;
};

export type Result = { script: Script; replied: boolean; interrupted: boolean };

export const todaysQuestion = 'What stops someone from copying you?';

// Scripted for now. The microphone and the AI replace these later.
export const daily: Script = {
  seconds: 60,
  earlier: "Honestly, a lot of people could try to build this.",
  vague: 'But we move fast, and we have real passion',
  weak: 'real passion',
  question: "What can't they copy?",
  demand: 'Name one thing.',
  reply: 'I think our community is really strong',
  replyWeak: 'really strong',
  verdict: 'Asked about copycats, you talked about passion.',
  weakest: 'Defensibility',
  note: 'Every founder says this. It protects nothing.',
  replyNote: 'Closer. Say what that community does that a rival could not buy.',
  better: 'A rival can copy the app. They cannot copy [WHAT ONLY YOU HAVE].',
};

export const pitch: Script = {
  seconds: 180,
  earlier: "We're building an app for booking small events near you.",
  vague: "People love it, and we're seeing great traction",
  weak: 'great traction',
  question: 'How much traction?',
  demand: 'Give me a number.',
  reply: "It's early, but it's growing really fast",
  replyWeak: 'really fast',
  verdict: "You said it's growing. You never said how fast.",
  weakest: 'Traction',
  note: 'Say how many people, and what they did.',
  replyNote: 'You had a second chance and still gave no number.',
  better: '[YOUR NUMBER] people booked last month, up from [YOUR NUMBER] the month before.',
};

// How long it lets you go on after the vague phrase, in milliseconds.
export const patience: Record<Mode, number> = { gentle: 1600, direct: 450, relentless: 0 };

export const modes: { id: Mode; name: string; note: string }[] = [
  { id: 'gentle', name: 'Gentle', note: 'Lets you finish, then asks' },
  { id: 'direct', name: 'Direct', note: 'Cuts in when you get vague' },
  { id: 'relentless', name: 'Relentless', note: 'Challenges every claim' },
];

export const samplePast = [
  '“Everyone” is not a market.',
  'Strong start, then you apologised for being early.',
  'Two minutes in, still no customer.',
];

export function dayName(daysAgo: number) {
  if (daysAgo === 0) return 'Today';
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()];
}

export function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
