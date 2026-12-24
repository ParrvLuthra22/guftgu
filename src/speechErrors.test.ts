import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classifyError, MAX_QUICK_RESTARTS, MAX_RESTARTS, nextRestart, noRestarts, normaliseVolume } from './speechErrors.ts';

test('silence and our own stop are not errors', () => {
  assert.equal(classifyError('no-speech', 'No speech was detected.'), null);
  assert.equal(classifyError('aborted', ''), null);
});

test('not-allowed is split by its message: missing model vs missing permission', () => {
  assert.equal(classifyError('not-allowed', 'On-device recognition is unavailable for this locale')?.kind, 'on-device-unavailable');
  assert.equal(classifyError('not-allowed', 'Request is not authorized.')?.kind, 'permission');
  assert.equal(classifyError('not-allowed', 'Not permitted to record audio')?.kind, 'permission');
  assert.equal(classifyError('not-allowed', 'Not authorized to recognize speech')?.fatal, true);
});

test('fatal and recoverable errors', () => {
  for (const code of ['language-not-supported', 'service-not-allowed', 'interrupted', 'audio-capture']) {
    assert.equal(classifyError(code, 'x')?.fatal, true, code);
  }
  assert.equal(classifyError('busy', 'x')?.fatal, false);
  assert.equal(classifyError('network', 'x')?.fatal, false);
  assert.equal(classifyError('something-new', 'x')?.fatal, false);
});

test('a normal restart is immediate and counted', () => {
  const r = nextRestart(noRestarts, 55_000);
  assert.deepEqual(r, { delayMs: 0, history: { restarts: 1, quick: 0 } });
});

test('restarts are capped per session', () => {
  let h = noRestarts;
  for (let i = 0; i < MAX_RESTARTS; i++) {
    const r = nextRestart(h, 50_000);
    assert.ok(r, `restart ${i + 1} allowed`);
    h = r.history;
  }
  assert.equal(nextRestart(h, 50_000), null);
});

test('runs that keep ending within 2 seconds back off, then give up', () => {
  let h = noRestarts;
  const delays: number[] = [];
  for (let i = 0; i < MAX_QUICK_RESTARTS; i++) {
    const r = nextRestart(h, 300);
    assert.ok(r);
    delays.push(r.delayMs);
    h = r.history;
  }
  assert.deepEqual(delays, [250, 500, 750]);
  assert.equal(nextRestart(h, 300), null);
});

test('one healthy run resets the quick-restart streak', () => {
  const a = nextRestart(noRestarts, 300)!;
  const b = nextRestart(a.history, 40_000)!;
  assert.equal(b.history.quick, 0);
  assert.equal(b.delayMs, 0);
});

test('volume maps -2..10 to 0..1', () => {
  assert.equal(normaliseVolume(-2), 0);
  assert.equal(normaliseVolume(0), 0);
  assert.equal(normaliseVolume(5), 0.5);
  assert.equal(normaliseVolume(10), 1);
  assert.equal(normaliseVolume(14), 1);
  assert.equal(normaliseVolume(NaN), 0);
});
