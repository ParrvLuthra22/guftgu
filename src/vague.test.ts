import assert from 'node:assert/strict';
import { test } from 'node:test';
import { patience } from './session.ts';
import { findVague, GRACE_MS, hasNumber, newWatch, phrases, tick } from './vague.ts';

// ---- Numbers ------------------------------------------------------------------------------------

test('real numbers are numbers', () => {
  for (const t of ['400', 'four hundred', '2 lakh', '1.5 crore', '2,00,000', '400k', '40%', '₹400', 'ten users', 'a hundred', 'zero revenue']) {
    assert.equal(hasNumber(t), true, t);
  }
});

test('"one of the best" is not a number, and neither is a vague amount', () => {
  for (const t of ['one of the best', 'we are one of the best teams', 'hundreds of users', 'lakhs of people', 'millions of people', 'a lot', 'many', 'a couple', 'first', '2nd']) {
    assert.equal(hasNumber(t), false, t);
  }
});

test('"one" counts when it is in front of a scale', () => {
  assert.equal(hasNumber('one hundred users'), true);
  assert.equal(hasNumber('one lakh rupees'), true);
});

// ---- Phrases and their own questions ------------------------------------------------------------

test('every phrase has its own question and demand', () => {
  const questions = phrases.map((p) => p.question);
  assert.equal(new Set(questions).size, questions.length);
  for (const p of phrases) assert.ok(p.question && p.demand, p.id);
});

const idOf = (t: string) => findVague(t)?.id ?? null;

test('each phrase is recognised and gets its own question', () => {
  assert.equal(idOf('we are seeing great traction'), 'traction');
  assert.equal(findVague('we are seeing great traction')?.question, 'How much traction?');
  assert.equal(idOf('we are growing really fast'), 'growth');
  assert.equal(idOf('it is a huge market'), 'market');
  assert.equal(idOf('people love it'), 'love');
  assert.equal(idOf('we have no competition'), 'competition');
  assert.equal(idOf('we are very passionate'), 'passion');
  assert.equal(idOf('this is a game-changer'), 'disrupt');
});

test('passion never triggers the traction question', () => {
  const hit = findVague('we have real passion for this');
  assert.equal(hit?.id, 'passion');
  assert.notEqual(hit?.question, 'How much traction?');
});

test('which phrases start a new claim', () => {
  const claim = Object.fromEntries(phrases.map((p) => [p.id, p.startsClaim]));
  assert.deepEqual(claim, { traction: false, growth: false, market: false, love: true, competition: true, passion: true, disrupt: true });
});

test('iOS hearing "seeing" as "saying" changes nothing, because only the key words are matched', () => {
  assert.equal(idOf("we're saying great traction"), 'traction');
  assert.equal(idOf("we're seeing great traction"), 'traction');
});

test('no punctuation is needed, and punctuation does not get in the way', () => {
  assert.equal(idOf('so people love it and then more'), 'love');
  assert.equal(idOf('So, people love it. And more.'), 'love');
});

test('the earliest phrase wins', () => {
  assert.equal(idOf("people love it and we're seeing great traction"), 'love');
});

test('the words you said come back as spoken', () => {
  assert.equal(findVague("and we're seeing Great Traction right now")?.said, 'Great Traction');
});

// ---- Numbers excuse a phrase, or not --------------------------------------------------------------

test('a phrase that starts a new claim is not excused by an earlier number', () => {
  assert.equal(idOf('we have 400 paying users people love it'), 'love');
  assert.equal(idOf('we have four hundred paying users and we have no competition'), 'competition');
});

test('a phrase that does not start a claim is excused by a number up to 4 words before it', () => {
  assert.equal(idOf('we have 400 paying users great traction'), null);
  assert.equal(idOf('400 users great traction'), null);
  assert.equal(idOf('we have four hundred paying great traction'), null);
});

test('a number more than 4 words before does not excuse it', () => {
  assert.equal(idOf('we have 400 paying users every single week great traction'), 'traction');
});

test('"one of the best" does not excuse anything', () => {
  assert.equal(idOf('we are one of the best great traction'), 'traction');
});

test('a number after the phrase excuses it, for both kinds', () => {
  assert.equal(idOf('great traction 400 users'), null);
  assert.equal(idOf('people love it 400 of them wrote back'), null);
  assert.equal(idOf('great traction two lakh signups'), null);
  assert.equal(idOf('people love it 1.5 crore views'), null);
});

test('a vague amount after the phrase does not excuse it', () => {
  assert.equal(idOf('great traction hundreds of users'), 'traction');
});

// ---- When to cut in -----------------------------------------------------------------------------------

test('the patience times are the agreed ones', () => {
  assert.deepEqual(patience, { gentle: 1600, direct: 450, relentless: 0 });
});

// Plays [time, text] events and ticks whenever the text changes and whenever tick() asks to be called.
// Returns the first time it fired (and which phrase), or null if it never did.
function runUntilFire(first: [number, string], later: [number, string][], patienceMs: number) {
  let w = newWatch();
  const events = [first, ...later];
  const log: { t: number; fire?: string }[] = [];
  let i = 0;
  let clock = first[0];
  let text = first[1];
  let next: number | undefined;
  while (clock < 60000) {
    while (i < events.length && events[i][0] <= clock) text = events[i++][1];
    const r = tick(w, clock, text, patienceMs);
    w = r.watch;
    next = r.nextAt;
    if (r.fire) {
      log.push({ t: clock, fire: r.fire.id });
      break;
    }
    const upcoming = events[i]?.[0];
    if (next === undefined && upcoming === undefined) break;
    clock = Math.min(next ?? Infinity, upcoming ?? Infinity);
  }
  return log[0] ?? null;
}

test('nothing fires in the first 6 seconds after the first recognised words', () => {
  // Heard 4.5 seconds in (inside the last 2 seconds of the grace period): it waits until 6 seconds.
  const r = runUntilFire([1000, 'hello there'], [[5500, 'hello there great traction']], patience.relentless);
  assert.equal(r?.t, 1000 + GRACE_MS);
});

test('a phrase heard earlier than the last 2 seconds of the grace period is dropped for good', () => {
  // Heard 2 seconds in. It must never fire, not at 6 seconds, not later with the same text.
  const r = runUntilFire([1000, 'hello there'], [[3000, 'hello there great traction'], [20000, 'hello there great traction and then some']], patience.relentless);
  assert.equal(r, null);
});

test('a dropped phrase does not stop the same phrase, said again, from firing', () => {
  const r = runUntilFire(
    [1000, 'hello there'],
    [
      [3000, 'hello there great traction'],
      [12000, 'hello there great traction and again great traction'],
    ],
    patience.relentless,
  );
  assert.equal(r?.t, 12000);
});

test('the late window starts exactly 4 seconds in', () => {
  const justEarly = runUntilFire([1000, 'hello'], [[4999, 'hello great traction']], patience.relentless);
  assert.equal(justEarly, null);
  const justLate = runUntilFire([1000, 'hello'], [[5000, 'hello great traction']], patience.relentless);
  assert.equal(justLate?.t, 7000);
});

test('the 6 seconds start at the first words, not at Start', () => {
  // Start was at 0. The first words are at 20000. A phrase at 21000 is early and is dropped.
  const early = runUntilFire([20000, 'hello there'], [[21000, 'hello there great traction']], patience.relentless);
  assert.equal(early, null);
  // A phrase at 25000 is in the last 2 seconds, so it waits for 26000.
  const late = runUntilFire([20000, 'hello there'], [[25000, 'hello there great traction']], patience.relentless);
  assert.equal(late?.t, 26000);
});

test('a phrase heard in the late window still waits out the patience delay if that is longer', () => {
  const r = runUntilFire([1000, 'hello there'], [[6500, 'hello there great traction']], patience.gentle);
  assert.equal(r?.t, 6500 + 1600);
});

test('after the grace period the phrase waits out the patience delay', () => {
  const steps: [number, string][] = [[1000, 'hello there']];
  const phrase: [number, string] = [10000, 'hello there great traction'];
  assert.equal(runUntilFire(steps[0], [phrase], patience.gentle)?.t, 10000 + 1600);
  assert.equal(runUntilFire(steps[0], [phrase], patience.direct)?.t, 10000 + 450);
  assert.equal(runUntilFire(steps[0], [phrase], patience.relentless)?.t, 10000);
});

test('a number said during the delay cancels it', () => {
  const r = runUntilFire(
    [1000, 'hello there'],
    [
      [10000, 'hello there great traction'],
      [10600, 'hello there great traction we have 400 users'],
    ],
    patience.gentle,
  );
  assert.equal(r, null);
});

test('a number said during the delay cancels a new claim too', () => {
  const r = runUntilFire([1000, 'hello there'], [[10000, 'hello there people love it'], [10700, 'hello there people love it 400 of them']], patience.gentle);
  assert.equal(r, null);
});

test('words the recogniser rewrote are rechecked before firing: "four" became "400"', () => {
  const r = runUntilFire(
    [1000, 'hello there'],
    [
      [10000, 'we have four paying users great traction'],
      [10500, 'we have 400 paying users great traction'],
    ],
    patience.gentle,
  );
  assert.equal(r, null);
});

test('a phrase that goes away and comes back starts its delay again', () => {
  const r = runUntilFire(
    [1000, 'hello there'],
    [
      [10000, 'we have great traction'],
      [10500, 'we have a great tractor'],
      [11000, 'we have great traction'],
    ],
    patience.gentle,
  );
  assert.equal(r?.t, 11000 + 1600);
});

test('it fires only once, even if more vague phrases follow', () => {
  let w = newWatch();
  const first = tick(w, 1000, 'hello there', 0);
  w = first.watch;
  const a = tick(w, 8000, 'hello there great traction', 0);
  assert.equal(a.fire?.id, 'traction');
  const b = tick(a.watch, 9000, 'hello there great traction and we have no competition', 0);
  assert.equal(b.fire, undefined);
  const c = tick(b.watch, 20000, 'hello there great traction and we have no competition and real passion', 0);
  assert.equal(c.fire, undefined);
});

test('no words yet means no clock yet', () => {
  const r = tick(newWatch(), 5000, '', 0);
  assert.equal(r.watch.firstWordsAt, null);
  assert.equal(r.fire, undefined);
});

test('the sample sentence from the design fires on its earliest phrase after the grace period', () => {
  const text = "people love it and we're saying great traction";
  const r = runUntilFire([1000, 'hello'], [[5500, `hello ${text}`]], patience.direct);
  assert.equal(r?.fire, 'love');
  assert.equal(r?.t, 7000);
});
