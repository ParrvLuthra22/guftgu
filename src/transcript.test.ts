import assert from 'node:assert/strict';
import { test } from 'node:test';
import { empty, fullText, onEnd, onResult, type ResultEvent, type Transcript } from './transcript.ts';

// Plays a list of events and returns the transcript. `at` is when each event arrived, in ms.
type Ev = (Partial<ResultEvent> & { text: string }) | { end: number };
function play(events: Ev[]): Transcript {
  let t = empty;
  let clock = 0;
  for (const e of events) {
    clock += 1000;
    if ('end' in e) t = onEnd(t, e.end).state;
    else t = onResult(t, { run: 1, isFinal: false, at: clock, ...e }).state;
  }
  return t;
}
const say = (events: Ev[]) => fullText(play(events));

// ---- Path 1: live text and final text on screen together ----------------------------------------

test('a final replaces the interim text it finishes', () => {
  assert.equal(say([{ text: 'hello wor' }, { text: 'hello world', isFinal: true }]), 'hello world');
});

test('a final that corrects the interim text replaces it, it does not sit beside it', () => {
  assert.equal(say([{ text: 'we built a nap' }, { text: 'we built an app', isFinal: true }]), 'we built an app');
});

test('case and punctuation do not make a final look like new words', () => {
  assert.equal(say([{ text: 'hello world' }, { text: 'Hello, world.', isFinal: true }]), 'Hello, world.');
});

test('words spoken after the final was cut are kept, once', () => {
  const t = play([{ text: 'hello world how' }, { text: 'hello world', isFinal: true }]);
  assert.equal(fullText(t), 'hello world how');
  assert.equal(t.live, 'how');
});

// ---- Path 2: words kept when the task ends, then sent again as a final --------------------------

test('words kept at the end are replaced by the final that follows, not repeated', () => {
  assert.equal(say([{ text: 'so we sell' }, { end: 1 }, { text: 'so we sell', isFinal: true }]), 'so we sell');
});

test('a final after the end that differs from what was kept replaces it', () => {
  assert.equal(say([{ text: 'so we sell' }, { end: 1 }, { text: 'so we sold', isFinal: true }]), 'so we sold');
});

test('words kept at the end are not lost when no final ever comes', () => {
  assert.equal(say([{ text: 'so we sell' }, { end: 1 }]), 'so we sell');
});

test('an interim result arriving after its task ended is ignored', () => {
  assert.equal(say([{ text: 'so we sell' }, { end: 1 }, { text: 'so we sell more' }]), 'so we sell');
});

// ---- Path 3: the same final sent twice ----------------------------------------------------------

test('the same final twice, with the same start time, counts once', () => {
  assert.equal(say([{ text: 'hello', isFinal: true, startMs: 500 }, { text: 'hello', isFinal: true, startMs: 500 }]), 'hello');
});

test('the same final twice in a few milliseconds, with no start time, counts once', () => {
  const t = play([{ text: 'hello', isFinal: true, at: 5000 }, { text: ' hello', isFinal: true, at: 5010 }]);
  assert.equal(fullText(t), 'hello');
});

test('an empty final changes nothing and does not erase what is on screen', () => {
  const t = play([{ text: 'we grew' }, { text: '', isFinal: true }]);
  assert.equal(fullText(t), 'we grew');
  assert.equal(fullText(onEnd(t, 1).state), 'we grew');
});

test('an empty interim result does not wipe the words already heard', () => {
  assert.equal(say([{ text: 'we grew' }, { text: '' }]), 'we grew');
});

// ---- Words you really said twice stay twice -----------------------------------------------------

test('"very very" inside one result is untouched', () => {
  assert.equal(say([{ text: 'it is very very good', isFinal: true }]), 'it is very very good');
});

test('"no, no" inside one result is untouched', () => {
  assert.equal(say([{ text: 'no, no', isFinal: true }]), 'no, no');
});

test('two separate finals that say the same word, at different times, both stay', () => {
  assert.equal(say([{ text: 'no', isFinal: true, startMs: 800 }, { text: 'no', isFinal: true, startMs: 2800 }]), 'no no');
});

test('two separate finals that say the same word, seconds apart, both stay even with no start time', () => {
  const t = play([{ text: 'no', isFinal: true, at: 1000 }, { text: ' no', isFinal: true, at: 3000 }]);
  assert.equal(fullText(t), 'no no');
});

test('an interim "no no" that becomes a final "no no" is two words, not four, not one', () => {
  assert.equal(say([{ text: 'no no' }, { text: 'no no', isFinal: true }]), 'no no');
});

// ---- Several recognition tasks in a row ---------------------------------------------------------

test('text from the next task is added after the last, never mixed into it', () => {
  const t = play([{ text: 'we have users', isFinal: true }, { end: 1 }, { text: 'and revenue', run: 2 }, { text: 'and revenue', run: 2, isFinal: true }]);
  assert.equal(fullText(t), 'we have users and revenue');
});
