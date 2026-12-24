import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blockedMessage, judgeAccess } from './access.ts';

const yes = { granted: true, denied: false };
const no = { granted: false, denied: true };
const unasked = { granted: false, denied: false };

test('both granted skips the microphone screen', () => {
  assert.deepEqual(judgeAccess(yes, yes), { state: 'ready' });
});

test('nothing asked yet means explain first, then ask', () => {
  assert.deepEqual(judgeAccess(unasked, unasked), { state: 'ask' });
});

test('one granted and one not asked yet still asks', () => {
  assert.deepEqual(judgeAccess(yes, unasked), { state: 'ask' });
});

test('either refused is blocked and names what is missing', () => {
  assert.deepEqual(judgeAccess(no, yes), { state: 'blocked', missing: ['microphone'] });
  assert.deepEqual(judgeAccess(yes, no), { state: 'blocked', missing: ['speech recognition'] });
  assert.deepEqual(judgeAccess(no, no), { state: 'blocked', missing: ['microphone', 'speech recognition'] });
});

test('a refusal beats a not-asked-yet', () => {
  assert.deepEqual(judgeAccess(no, unasked), { state: 'blocked', missing: ['microphone'] });
});

test('the message names exactly what is off', () => {
  assert.match(blockedMessage(['microphone']), /^Microphone is off for Guftgu/);
  assert.match(blockedMessage(['speech recognition']), /^Speech recognition is off for Guftgu/);
  assert.match(blockedMessage(['microphone', 'speech recognition']), /^Microphone and speech recognition are off for Guftgu/);
  assert.match(blockedMessage(['microphone']), /Settings, or try the demo\.$/);
});
