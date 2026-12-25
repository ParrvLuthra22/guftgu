// Decides when a pitch has gone vague, and when to cut in. Pure functions: no screens, no timers,
// no speech library. The caller feeds in the latest transcript and the clock, and gets back
// "fire now" or "not yet". That makes every rule here testable with plain text.
//
// The text is whatever the recogniser heard. It has no punctuation, so "sentences" do not exist
// here. Rules look at words before and after a phrase instead.

export type Phrase = {
  id: string;
  question: string; // what the investor asks
  demand: string; // what the investor wants back
  // true: this is a brand new claim, so a number said earlier does not excuse it
  //       ("We have 400 paying users, people love it" is still vague).
  // false: it describes the thing just said, so a number just before it does excuse it
  //       ("400 paying users, great traction" is fine).
  startsClaim: boolean;
  patterns: RegExp[]; // matched against the words, lower case, no punctuation, one space between
};

// Patterns use the key words only. iOS hears "seeing" as "saying", so nothing here depends on the
// words around the phrase.
const QUALITY = 'great|good|strong|amazing|huge|massive|incredible|solid|tremendous|awesome|insane|crazy|serious|real|big|lots of|a lot of|tons of|loads of';

export const phrases: Phrase[] = [
  {
    id: 'traction',
    question: 'How much traction?',
    demand: 'Give me a number, even a small one.',
    startsClaim: false,
    patterns: [new RegExp(`\\b(?:${QUALITY})(?: [a-z]+)? traction\\b`)],
  },
  {
    id: 'growth',
    question: 'How fast?',
    demand: 'Give me a percent and a time.',
    startsClaim: false,
    patterns: [
      /\b(?:growing|grew|grow)(?: [a-z]+)? (?:fast|quickly|rapidly|exponentially)\b/,
      /\b(?:exponential|exponentially|hockey stick|going viral|gone viral|viral growth)\b/,
    ],
  },
  {
    id: 'market',
    question: 'How big, exactly?',
    demand: 'How many buyers, and what does each pay?',
    startsClaim: false,
    patterns: [/\b(?:huge|massive|big|giant|enormous|large|gigantic)(?: [a-z]+)? market\b/],
  },
  {
    id: 'love',
    question: 'Who, exactly?',
    demand: 'Give me a number, or a name and what they said.',
    startsClaim: true,
    patterns: [/\b(?:people|everyone|everybody|users|customers|they|folks)(?: [a-z]+)? (?:love|loves|loved|adore|adores) (?:it|us|this|our [a-z]+|the [a-z]+)\b/],
  },
  {
    id: 'competition',
    question: 'Who do people use today?',
    demand: 'Name two.',
    startsClaim: true,
    patterns: [
      /\b(?:no|zero)(?: direct| real)? (?:competition|competitors|competitor)\b/,
      /\b(?:nobody|no one) else (?:is )?(?:doing|does|building|solving)\b/,
    ],
  },
  {
    id: 'passion',
    question: 'Why you?',
    demand: 'Name one thing you have done that proves it.',
    startsClaim: true,
    patterns: [/\b(?:passion|passionate|passionately)\b/],
  },
  {
    id: 'disrupt',
    question: 'What changes, exactly?',
    demand: 'Say what people do today, and what they do with you.',
    startsClaim: true,
    patterns: [/\b(?:disrupt|disrupts|disrupting|disruptive|revolutionary|revolutionise|revolutionize|game[ -]?chang(?:er|ing))\b/],
  },
];

// ---- Words and numbers ---------------------------------------------------------------------------

type Word = { raw: string; norm: string };

// One entry per spoken word. `norm` is what we match on: lower case, no punctuation, no apostrophes,
// Digits keep their "." and ",".
export function toWords(text: string): Word[] {
  const out: Word[] = [];
  for (const raw of text.split(/\s+/)) {
    const trimmed = raw.replace(/^[^\p{L}\p{N}₹$]+|[^\p{L}\p{N}%]+$/gu, '');
    const norm = trimmed.toLowerCase().replace(/['’]/g, '');
    if (norm) out.push({ raw: trimmed, norm });
  }
  return out;
}

const SMALL = 'zero two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety';
const SCALE = 'hundred thousand lakh lac crore million billion';
const smallWords = new Set(SMALL.split(' '));
const scaleWords = new Set(SCALE.split(' '));

// "400", "1.5", "2,00,000", "400k", "40%", "₹400", "four", "hundred", "lakh", "crore".
// "one" is a number only in front of a scale ("one hundred"): "one of the best" is not a count.
// Plurals ("hundreds", "lakhs", "millions") are the vague version, so they are not numbers.
export function isNumberAt(words: Word[], i: number): boolean {
  const w = words[i]?.norm;
  if (!w) return false;
  if (/^[₹$]?\d[\d,]*(?:\.\d+)?(?:%|k|m|x|cr|l)?$/.test(w)) return true;
  if (smallWords.has(w) || scaleWords.has(w)) return true;
  return w === 'one' && scaleWords.has(words[i + 1]?.norm ?? '');
}

export const hasNumber = (text: string) => {
  const ws = toWords(text);
  return ws.some((_, i) => isNumberAt(ws, i));
};

// ---- Finding vague phrases -----------------------------------------------------------------------

export type Hit = {
  id: string;
  key: string; // the phrase and which time it was said ("traction#0", "traction#1"), to tell repeats apart
  question: string;
  demand: string;
  startsClaim: boolean;
  said: string; // the words as spoken, for "You said ..."
  start: number; // index of the first word
  end: number; // index of the last word
};

export const NUMBER_LOOKBACK = 4; // a number this many words before (or fewer) excuses a phrase that does not start a claim

function allHits(words: Word[]): Hit[] {
  const joined = words.map((w) => w.norm).join(' ');
  const hits: Hit[] = [];
  for (const p of phrases) {
    for (const re of p.patterns) {
      for (const m of joined.matchAll(new RegExp(re.source, 'g'))) {
        // Matches start on a word boundary, so the words before it are the spaces before it.
        const start = m.index === 0 ? 0 : joined.slice(0, m.index).trimEnd().split(' ').length;
        const count = m[0].split(' ').length;
        hits.push({
          id: p.id,
          key: '',
          question: p.question,
          demand: p.demand,
          startsClaim: p.startsClaim,
          said: words.slice(start, start + count).map((w) => w.raw).join(' '),
          start,
          end: start + count - 1,
        });
      }
    }
  }
  hits.sort((a, b) => a.start - b.start);
  const seen: Record<string, number> = {};
  for (const h of hits) {
    const n = (seen[h.id] = (seen[h.id] ?? -1) + 1);
    h.key = `${h.id}#${n}`;
  }
  return hits;
}

// A phrase is excused by a number: just before it (unless it starts a new claim), or anywhere after
// it (the speaker went on to give the number).
function excused(words: Word[], h: Hit): boolean {
  for (let i = h.end + 1; i < words.length; i++) if (isNumberAt(words, i)) return true;
  if (h.startsClaim) return false;
  for (let i = Math.max(0, h.start - NUMBER_LOOKBACK); i < h.start; i++) if (isNumberAt(words, i)) return true;
  return false;
}

// The first vague phrase in the text that no number excuses and that is not in `ignore`, or null.
export function findVague(text: string, ignore: readonly string[] = []): Hit | null {
  const words = toWords(text);
  return allHits(words).find((h) => !excused(words, h) && !ignore.includes(h.key)) ?? null;
}

// ---- When to cut in ------------------------------------------------------------------------------

export const GRACE_MS = 6000; // no interruption until this long after your first recognised words
export const LATE_GRACE_MS = 2000; // a phrase heard in the last part of the grace period waits for it to end; an earlier one is dropped

export type Watch = {
  firstWordsAt: number | null; // when the first words were recognised, not when you pressed Start
  armed: { key: string; since: number } | null; // a phrase we are waiting on
  dropped: string[]; // phrases heard too early in the grace period. They never fire, even once it is over.
  fired: boolean; // one interruption per session
};
export const newWatch = (): Watch => ({ firstWordsAt: null, armed: null, dropped: [], fired: false });

export type Tick = {
  watch: Watch;
  heard?: Hit; // a vague phrase was just noticed and the delay has started (for the development log)
  fire?: Hit; // cut in now
  nextAt?: number; // call tick again at this time if nothing else happens first
};

// Call it whenever the text changes and when `nextAt` arrives. It is safe to call as often as you like.
// Everything is judged on the text you pass in, so words the recogniser rewrote, or a number said
// during the delay, are taken into account at the moment of firing.
export function tick(w: Watch, now: number, text: string, patienceMs: number): Tick {
  if (w.fired) return { watch: w };
  const firstWordsAt = w.firstWordsAt ?? (toWords(text).length ? now : null);
  if (firstWordsAt === null) return { watch: { ...w, firstWordsAt } };

  // Heard in the first 4 seconds of the grace period: too early to be fair, so it is dropped for good.
  // Heard in the last 2 seconds: it waits, and can fire when the grace period ends.
  const early = now < firstWordsAt + GRACE_MS - LATE_GRACE_MS;
  let dropped = w.dropped;
  let hit = findVague(text, dropped);
  while (hit && early) {
    dropped = [...dropped, hit.key];
    hit = findVague(text, dropped);
  }
  if (!hit) return { watch: { ...w, firstWordsAt, armed: null, dropped } };

  const isNew = w.armed?.key !== hit.key;
  const armed = isNew ? { key: hit.key, since: now } : w.armed!;
  const at = Math.max(armed.since + patienceMs, firstWordsAt + GRACE_MS);
  if (now >= at) return { watch: { firstWordsAt, armed: null, dropped, fired: true }, heard: isNew ? hit : undefined, fire: hit };
  return { watch: { ...w, firstWordsAt, armed, dropped }, heard: isNew ? hit : undefined, nextAt: at };
}
