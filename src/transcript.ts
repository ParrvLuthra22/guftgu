// Turns the recogniser's results into one transcript, without losing a word or saying one twice.
//
// What the recogniser sends us, in this order, for each recognition task ("run"):
//   interim results   the words so far, changing as it hears more. Each one replaces the last.
//   final results     words it is sure of. A final replaces the interim text it finishes.
//   end               the task is over. Words that never got a final are kept, marked provisional.
// A restart begins a new run, whose text starts again from nothing.
//
// Two rules decide what counts as "the same words sent again":
//   1. a final that arrives after the end replaces the provisional words kept at the end;
//   2. a final identical to the previous final of the same run is dropped only if it is provably
//      the same utterance: same start time in the audio, or (when the recogniser gives no time)
//      it arrived within DUP_WINDOW_MS. Two utterances cannot finish that close together.
// We never compare words inside one result, so "very very" and "no, no" are never touched.

export type Piece = {
  run: number;
  text: string;
  provisional: boolean; // kept because the task ended without a final
  at: number; // when it arrived, in ms
  startMs?: number; // where the utterance starts in the audio, when the recogniser says
};
export type Transcript = {
  pieces: Piece[]; // finished text, in order
  live: string; // words still changing, after the last piece
  liveRun: number;
  endedRun: number; // the highest run that has ended
};
export type ResultEvent = { run: number; text: string; isFinal: boolean; at: number; startMs?: number };
export type Step = { state: Transcript; note?: string }; // `note` says what was decided, for the log

export const empty: Transcript = { pieces: [], live: '', liveRun: 0, endedRun: 0 };

export const DUP_WINDOW_MS = 400;

const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const words = (s: string) => s.split(/\s+/).filter(Boolean);
const tokens = (s: string) => words(s).map(norm).filter(Boolean);
const same = (a: string, b: string) => {
  const x = tokens(a);
  const y = tokens(b);
  return x.length === y.length && x.every((w, i) => w === y[i]);
};

// How many of `live`'s words are covered by `final`'s words, if `final` is the start of `live`. -1 if not.
function coveredBy(live: string, final: string): number {
  const want = tokens(final);
  if (!want.length) return -1;
  const ws = words(live);
  let j = 0;
  for (let i = 0; i < ws.length; i++) {
    const n = norm(ws[i]);
    if (!n) continue; // a lone comma or dash belongs to the word before it
    if (n !== want[j]) return -1;
    j++;
    if (j === want.length) return i + 1;
  }
  return -1;
}

export function onResult(t: Transcript, r: ResultEvent): Step {
  if (!r.text.trim()) {
    // An empty result is "nothing to add", never "erase what we have".
    return { state: t, note: r.isFinal ? 'empty final ignored' : 'empty interim ignored' };
  }

  if (!r.isFinal) {
    if (r.run <= t.endedRun) return { state: t, note: 'interim after its run ended, ignored' };
    // Diagnostic only: this run's finals are repeated at the start of the live text. Normal if the
    // recogniser sends cumulative text, and worth knowing about. We do not change anything for it.
    const done = t.pieces.filter((p) => p.run === r.run && !p.provisional).map((p) => p.text).join(' ');
    const overlap = !!done && coveredBy(r.text, done) > 0;
    return { state: { ...t, live: r.text, liveRun: r.run }, note: overlap ? 'live text starts with this run\'s finals' : undefined };
  }

  // 1. The task already ended and we kept its words: the final is the real version of them.
  const kept = t.pieces.map((p, i) => ({ p, i })).filter(({ p }) => p.provisional && p.run === r.run).pop();
  if (kept) {
    const pieces = t.pieces.slice();
    pieces[kept.i] = { run: r.run, text: r.text, provisional: false, at: r.at, startMs: r.startMs };
    return { state: { ...t, pieces }, note: 'final replaced the words kept at the end' };
  }

  // 2. The same utterance sent twice.
  const last = [...t.pieces].reverse().find((p) => p.run === r.run);
  if (last && same(last.text, r.text)) {
    const bothTimed = last.startMs !== undefined && r.startMs !== undefined;
    const sameUtterance = bothTimed ? last.startMs === r.startMs : Math.abs(r.at - last.at) <= DUP_WINDOW_MS;
    if (sameUtterance) return { state: t, note: 'duplicate final ignored' };
  }

  // 3. A normal final. It replaces the interim text it finishes. Anything heard after it stays live.
  let live = '';
  let note: string | undefined;
  if (t.liveRun === r.run && t.live) {
    const cut = coveredBy(t.live, r.text);
    if (cut >= 0) {
      live = words(t.live).slice(cut).join(' ');
      if (live) note = 'final was shorter than the live text, tail kept';
    }
  }
  const piece: Piece = { run: r.run, text: r.text, provisional: false, at: r.at, startMs: r.startMs };
  return { state: { ...t, pieces: [...t.pieces, piece], live, liveRun: r.run }, note };
}

export function onEnd(t: Transcript, run: number): Step {
  const endedRun = Math.max(t.endedRun, run);
  if (!t.live.trim()) return { state: { ...t, live: '', endedRun } };
  const kept: Piece = { run: t.liveRun || run, text: t.live, provisional: true, at: 0 };
  return { state: { ...t, pieces: [...t.pieces, kept], live: '', endedRun }, note: 'kept words that never got a final' };
}

export const fullText = (t: Transcript) =>
  [...t.pieces.map((p) => p.text), t.live]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' ');
