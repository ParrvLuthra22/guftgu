import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replayLog } from './replayLog.ts';

// Real lines from a phone (Speech check, development build, one run). Not made up.
const log = [
  'Guftgu speech log, started 2026-12-26T00:00:00.000Z',
  '00:13.458  run 1  LIVE     "Hello hello hello hello hello"  [starts 0 ms into the audio]',
  '00:15.256  run 1  FINAL    "Hello hello hello hello"  [starts 6360 ms into the audio]',
  '00:15.256  run 1  MERGE    [final was shorter than the live text, tail kept]',
  '00:15.870  run 1  LIVE     " Hello"  [starts 0 ms into the audio]',
  '00:17.662  run 1  FINAL    " Hello"  [starts 14880 ms into the audio]',
  '00:19.167  run 1  LIVE     " We"  [starts 0 ms into the audio]',
].join('\n');

const FIVE = 'Hello hello hello hello Hello';

test('real log: five "Hello"s at every step, never four, never six', () => {
  const rows = replayLog(log);
  assert.equal(rows.length, 5); // the MERGE line is output, not input
  const merged = rows.map((r) => r.merged);
  assert.deepEqual(merged, [
    'Hello hello hello hello hello', // live: five
    'Hello hello hello hello hello', // final of four, the fifth kept as the tail
    FIVE, // the next live " Hello" replaces the tail
    FIVE, // its final replaces that live text
    `${FIVE} We`,
  ]);
});

test('real log: the first final keeps the tail, the second final changes nothing else', () => {
  const rows = replayLog(log);
  assert.equal(rows[1].decided, 'final was shorter than the live text, tail kept');
  assert.equal(rows[1].live, 'hello');
  assert.equal(rows[2].decided, undefined);
  assert.equal(rows[3].decided, undefined); // no merge note on the second final
  assert.equal(rows[3].live, '');
});
