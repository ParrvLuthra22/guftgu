import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatLog, type LogEntry } from './speechLog.ts';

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
