import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatLog, parseLog, type LogEntry } from './speechLog.ts';

test('log lines have a time since start, the run, the kind, the text and the note', () => {
  const entries: LogEntry[] = [
    { at: 1000, kind: 'START', run: 0, note: 'en-IN' },
    { at: 3250, kind: 'FINAL', run: 1, text: 'hello world', note: 'start 500ms' },
    { at: 63_007, kind: 'RESTART', run: 1, note: '#1' },
  ];
  assert.equal(
    formatLog(entries, 1000, 'Guftgu speech log'),
    [
      'Guftgu speech log',
      '00:00.000  run 0  START    [en-IN]',
      '00:02.250  run 1  FINAL    "hello world"  [start 500ms]',
      '01:02.007  run 1  RESTART  [#1]',
    ].join('\n'),
  );
});

test('a formatted log reads back the same', () => {
  const entries: LogEntry[] = [
    { at: 0, kind: 'START', run: 0, note: 'en-IN, on-device only' },
    { at: 15_256, kind: 'LIVE', run: 1, text: 'Hello Hello world' },
    { at: 15_300, kind: 'FINAL', run: 1, text: 'Hello Hello', note: 'starts 500 ms into the audio' },
    { at: 15_301, kind: 'MERGE', run: 1, note: 'final was shorter than the live text, tail kept' },
    { at: 61_000, kind: 'END', run: 1 },
  ];
  const back = parseLog(formatLog(entries, 0, 'Guftgu speech log'));
  assert.deepEqual(
    back.map((e) => [e.ms, e.run, e.kind, e.text, e.note]),
    entries.map((e) => [e.at, e.run, e.kind, e.text, e.note]),
  );
});
