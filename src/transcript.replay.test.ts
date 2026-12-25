import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replayLog } from './replayLog.ts';

// These two logs are NOT from your phone. They are made up in the shape you described for 00:15.256
// (a final with one "Hello" fewer than the live text) to show what the merging does after it, under
// each way iOS might behave. A copied log from the phone replays the same way with replayLog().

const header = 'Guftgu speech log, started 2026-12-26T00:00:00.000Z';

test('SYNTHETIC, fresh text after a final: the kept tail is replaced by the next live result', () => {
  const rows = replayLog(
    [
      header,
      '00:15.100  run 1  LIVE     "Hello Hello"',
      '00:15.256  run 1  LIVE     "Hello Hello Hello"',
      '00:15.300  run 1  FINAL    "Hello Hello"  [starts 14000 ms into the audio]',
      '00:15.900  run 1  LIVE     "Hello we are"',
      '00:17.000  run 1  FINAL    "Hello we are Guftgu"  [starts 15600 ms into the audio]',
    ].join('\n'),
  );
  assert.equal(rows[2].merged, 'Hello Hello Hello'); // the tail "Hello" is kept for now
  assert.equal(rows[2].live, 'Hello');
  assert.equal(rows[3].merged, 'Hello Hello Hello we are'); // the next live result replaces the tail
  assert.equal(rows.at(-1)?.merged, 'Hello Hello Hello we are Guftgu');
});

test('SYNTHETIC, cumulative text after a final: the earlier words come back, and the log says so', () => {
  const rows = replayLog(
    [
      header,
      '00:15.256  run 1  LIVE     "Hello Hello Hello"',
      '00:15.300  run 1  FINAL    "Hello Hello"  [starts 14000 ms into the audio]',
      '00:15.900  run 1  LIVE     "Hello Hello Hello we are"',
    ].join('\n'),
  );
  // Known open case (see transcript.ts): text alone cannot tell this from you saying it again.
  assert.equal(rows[2].merged, 'Hello Hello Hello Hello Hello we are');
  assert.equal(rows[2].decided, "live text starts with this run's finals");
});
