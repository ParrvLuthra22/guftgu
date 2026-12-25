import assert from 'node:assert/strict';
import { test } from 'node:test';
import { noticeFor } from './speechCopy.ts';
import type { SpeechErrorKind } from './speechErrors.ts';

const kinds: SpeechErrorKind[] = ['permission', 'on-device-unavailable', 'language', 'service', 'interrupted', 'audio', 'restart-limit', 'unknown'];

test('every problem has a title, a short plain message and a way out', () => {
  for (const kind of kinds) {
    for (const hasWords of [false, true]) {
      const n = noticeFor(kind, hasWords);
      assert.ok(n.title.length > 0 && n.title.length <= 40, `${kind} title`);
      assert.ok(n.body.length > 0 && n.body.length <= 150, `${kind} body is ${n.body.length} characters`);
      assert.ok(n.actions.includes('back'), `${kind} can always go back`);
      assert.ok(!/error|code|exception|\d{3,}/i.test(n.title + n.body), `${kind} shows no jargon`);
    }
  }
});

test('refused permission offers Settings and the demo', () => {
  const n = noticeFor('permission', false);
  assert.ok(n.actions.includes('settings') && n.actions.includes('demo'));
});

test('missing speech files offer the demo, not Settings', () => {
  const n = noticeFor('on-device-unavailable', false);
  assert.ok(n.actions.includes('demo') && !n.actions.includes('settings'));
});

test('problems mid-pitch offer to carry on, and to see what was heard only if something was', () => {
  for (const kind of ['interrupted', 'audio', 'restart-limit'] as const) {
    assert.ok(noticeFor(kind, true).actions.includes('resume'));
    assert.ok(noticeFor(kind, true).actions.includes('transcript'));
    assert.ok(!noticeFor(kind, false).actions.includes('transcript'));
  }
});

test('the privacy promise is kept in the wording: the voice never leaves the phone', () => {
  assert.match(noticeFor('on-device-unavailable', false).body, /never sends your voice away/);
});
